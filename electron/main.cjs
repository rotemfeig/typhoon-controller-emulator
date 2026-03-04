const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const http = require('http');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  return;
}

const isDev = !app.isPackaged;
const VITE_URL = 'http://localhost:5173';
const ICON_PATH = isDev
  ? path.join(__dirname, '..', 'build', 'icon.png')
  : path.join(process.resourcesPath, 'icon.png');

const userDataName = isDev ? 'TyphoonController-dev' : 'TyphoonController';
app.setPath('userData', path.join(app.getPath('appData'), userDataName));

let win = null;
let taskbarWin = null;
let tray = null;
let embeddedKeyServer = null;
let isQuitting = false;

function loadIcon(size) {
  return nativeImage.createFromPath(ICON_PATH).resize({ width: size, height: size, quality: 'best' });
}

function startKeyServer() {
  if (isDev) return;
  setImmediate(() => {
    try {
      embeddedKeyServer = require(path.join(__dirname, '..', 'server', 'key-server-embedded.cjs'));
      embeddedKeyServer.start();
    } catch (err) {
      console.error('[key-server] failed to start:', err.message);
    }
  });
}

function stopKeyServer() {
  if (embeddedKeyServer) {
    embeddedKeyServer.stop();
    embeddedKeyServer = null;
  }
}

function waitForVite(url, timeout = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeout) {
          reject(new Error('Vite dev server did not start in time'));
        } else {
          setTimeout(check, 300);
        }
      });
      req.end();
    };
    check();
  });
}

function createTray() {
  tray = new Tray(loadIcon(16));
  tray.setToolTip('Typhoon Controller');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show / Hide',
      click: () => {
        if (!win) return;
        if (win.isVisible()) win.hide();
        else win.show();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => app.quit(),
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', () => {
    if (!win) return;
    if (win.isVisible()) win.hide();
    else win.show();
  });
}

function createTaskbarWindow() {
  taskbarWin = new BrowserWindow({
    width: 1,
    height: 1,
    x: -1000,
    y: -1000,
    show: false,
    frame: false,
    skipTaskbar: false,
    focusable: true,
    transparent: true,
    title: 'Typhoon Controller',
    icon: loadIcon(256),
  });

  taskbarWin.loadURL('about:blank');
  taskbarWin.showInactive();

  taskbarWin.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      app.quit();
    }
  });

  taskbarWin.on('minimize', () => {
    if (win) win.hide();
  });

  taskbarWin.on('restore', () => {
    if (win) win.show();
  });
}

function createWindow() {
  const { screen } = require('electron');
  const { width: screenW, height: screenH } = screen.getPrimaryDisplay().workAreaSize;

  win = new BrowserWindow({
    width: Math.min(1400, screenW),
    height: Math.min(900, screenH),
    show: false,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    transparent: false,
    backgroundColor: '#0a0a1a',
    title: 'Typhoon Controller',
    icon: loadIcon(256),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setAlwaysOnTop(true, 'screen-saver', 1);

  if (isDev) {
    win.loadURL(VITE_URL);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  win.webContents.on('before-input-event', (_e, input) => {
    if (input.key === 'F12' && input.type === 'keyDown') {
      win.webContents.toggleDevTools();
    }
  });

  win.webContents.on('render-process-gone', (_e, details) => {
    console.error('[electron] renderer crashed:', details.reason, details.exitCode);
    app.quit();
  });

  win.webContents.on('did-finish-load', () => {
    win.show();
    win.focus();
    setTimeout(() => {
      if (win) {
        win.setFocusable(false);
        win.setAlwaysOnTop(true, 'screen-saver', 1);
      }
    }, 500);
  });

  win.on('closed', () => {
    win = null;
  });
}

app.on('second-instance', () => {
  if (win) {
    if (!win.isVisible()) win.show();
    win.setFocusable(true);
    win.focus();
    setTimeout(() => {
      if (win) win.setFocusable(false);
    }, 200);
  }
});

app.whenReady().then(async () => {
  ipcMain.on('set-focusable', (_event, focusable) => {
    if (!win) return;
    win.setFocusable(focusable);
    if (focusable) {
      setTimeout(() => {
        if (win) win.focus();
      }, 50);
    } else {
      win.setAlwaysOnTop(true, 'screen-saver', 1);
    }
  });

  ipcMain.on('window-minimize', () => {
    if (win) win.hide();
    if (taskbarWin) taskbarWin.minimize();
  });

  ipcMain.on('window-close', () => {
    app.quit();
  });

  ipcMain.on('set-always-on-top', (_event, onTop) => {
    if (win) win.setAlwaysOnTop(onTop, 'screen-saver', 1);
  });

  if (isDev) {
    try {
      await waitForVite(VITE_URL);
    } catch (err) {
      console.error('[electron]', err.message);
      app.quit();
      return;
    }
  }

  createTray();
  createTaskbarWindow();
  createWindow();
  startKeyServer();
});

app.on('before-quit', () => {
  isQuitting = true;
  stopKeyServer();
});

app.on('window-all-closed', () => {
  app.quit();
});
