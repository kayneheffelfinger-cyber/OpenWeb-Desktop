'use strict';

const { contextBridge, ipcRenderer } = require('electron');
const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('openweb', {
  getState: () => invoke('launcher:get-state'),
  openUrl: (url) => invoke('launcher:open-url', url),
  addBookmark: (url) => invoke('launcher:add-bookmark', url),
  removeBookmark: (url) => invoke('launcher:remove-bookmark', url),
  clearHistory: () => invoke('launcher:clear-history'),
  onState: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('launcher:state', listener);
    return () => ipcRenderer.removeListener('launcher:state', listener);
  },
  onNotice: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, message) => callback(String(message));
    ipcRenderer.on('launcher:notice', listener);
    return () => ipcRenderer.removeListener('launcher:notice', listener);
  },
  onFocusAddress: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = () => callback();
    ipcRenderer.on('launcher:focus-address', listener);
    return () => ipcRenderer.removeListener('launcher:focus-address', listener);
  }
});
