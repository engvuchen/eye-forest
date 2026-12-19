const { contextBridge, ipcRenderer } = require('electron')

const api = {
  onUpdate: callback => ipcRenderer.on('update', (_, data) => callback(data))
}
if (location.pathname.endsWith('/dashboard.html')) {
  api.toggle = () => ipcRenderer.send('action', 'toggle')
  api.rest = () => ipcRenderer.send('action', 'rest')
  api.open = page => ipcRenderer.send('action', page)
  api.save = settings => ipcRenderer.invoke('settings', settings)
} else {
  api.skip = () => ipcRenderer.send('action', 'skip')
  api.continueWork = () => ipcRenderer.send('action', 'continue')
  api.onFade = callback => ipcRenderer.once('fade', () => callback())
}
contextBridge.exposeInMainWorld('forest', api)
