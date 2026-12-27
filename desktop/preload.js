const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('duawa', {
  setLayout: (layout) => ipcRenderer.send('layout:set', layout),
  cycleRatio: () => ipcRenderer.send('layout:cycleRatio'),
  reloadSlot: (slotId) => ipcRenderer.send('slot:reload', slotId),
  toggleMute: (slotId) => ipcRenderer.send('slot:toggleMute', slotId),
  resetSession: (slotId) => ipcRenderer.send('slot:resetSession', slotId),
  togglePin: () => ipcRenderer.send('window:togglePin'),
  minimizeToTray: () => ipcRenderer.send('window:minimizeToTray'),
  toggleDnd: () => ipcRenderer.send('dnd:toggle'),
  toggleTheme: () => ipcRenderer.send('theme:toggle'),
  onConfig: (cb) => ipcRenderer.on('config:init', (_e, cfg) => cb(cfg)),
  onState: (cb) => ipcRenderer.on('state:update', (_e, st) => cb(st)),
});
