const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  minimize: () => ipcRenderer.send('window-minimize'),
  close: () => ipcRenderer.send('window-close'),
  setFocusable: (focusable) => ipcRenderer.send('set-focusable', focusable),
  setAlwaysOnTop: (onTop) => ipcRenderer.send('set-always-on-top', onTop),
  isElectron: true,
});
