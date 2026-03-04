const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const http = require('http');

const VITE_URL = 'http://localhost:5173';

app.setPath('userData', path.join(app.getPath('appData'), 'TyphoonController'));

let win = null;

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

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    show: false,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    transparent: false,
    backgroundColor: '#0a0a1a',
    title: 'Typhoon Controller',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setAlwaysOnTop(true, 'screen-saver', 1);
  win.loadURL(VITE_URL);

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

app.whenReady().then(async () => {
  ipcMain.on('set-focusable', (_event, focusable) => {
    if (!win) return;
    win.setFocusable(focusable);
    if (focusable) {
      win.focus();
    } else {
      win.setAlwaysOnTop(true, 'screen-saver', 1);
    }
  });

  ipcMain.on('window-minimize', () => {
    if (win) win.minimize();
  });

  ipcMain.on('window-close', () => {
    if (win) win.close();
  });

  ipcMain.on('set-always-on-top', (_event, onTop) => {
    if (win) win.setAlwaysOnTop(onTop, 'screen-saver', 1);
  });

  try {
    await waitForVite(VITE_URL);
  } catch (err) {
    console.error('[electron]', err.message);
    app.quit();
    return;
  }

  createWindow();
});

app.on('window-all-closed', () => {
  app.quit();
});
