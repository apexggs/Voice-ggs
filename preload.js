const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vgg', {
  save: (kind, name, bytes) => ipcRenderer.invoke('save', kind, name, bytes),
  tts: (text) => ipcRenderer.invoke('tts', text),
  sound: () => ipcRenderer.invoke('sound')
});
