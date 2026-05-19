const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  minimizeWindow: () => ipcRenderer.send('minimize-window'),
  closeWindow: () => ipcRenderer.send('close-window'),
  hideWindow: () => ipcRenderer.send('hide-window'),
  toggleAlwaysOnTop: () => ipcRenderer.send('toggle-always-on-top'),
  resizeWindow: (w, h) => ipcRenderer.send('resize-window', w, h),
});
