// Ponte mínima entre a tela de preparação e o processo principal.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('boot', {
  start: (opts) => ipcRenderer.invoke('boot:start', opts),
  open: (url) => ipcRenderer.invoke('boot:open', url),
  onStatus: (fn) => ipcRenderer.on('boot:status', (_e, payload) => fn(payload)),
});
