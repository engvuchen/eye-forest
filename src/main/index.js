const { app, BrowserWindow, ipcMain, Menu, powerMonitor, screen, Tray } = require('electron')
const path = require('node:path')
const { TimerEngine, validSettings } = require('../core/timerEngine')
const { loadIssue } = require('./weekly')
const { imageHue } = require('./palette')
const { monday, record, overview } = require('../core/achievements')
const { watchPower } = require('./displayPowerWatcher')
const { leafIcon } = require('./trayIcon')
const { openStore } = require('./store')

const labels = {
  working: '工作中', paused: '已暂停', screen_off_paused: '息屏暂停',
  celebrating: '休息完成'
}
const webPreferences = {
  preload: path.join(__dirname, '../preload/index.js'),
  contextIsolation: true, nodeIntegration: false, sandbox: true
}
const overlays = new Map()
const closing = new Map()
let dashboard, tray, store, engine, icons, interval, stopWatching
let quitting = false
let page = 'forest'
let unlocked = false
let lastUpdate, fadeStart, issue, lastImage, hue
let checkIssueAt = 0

function showDashboard(target = 'forest') {
  page = target
  if (dashboard.isMinimized()) dashboard.restore()
  dashboard.show()
  dashboard.focus()
  refresh(true)
}

function closeOverlay(win) {
  win.setIgnoreMouseEvents(true)
  win.webContents.send('fade')
  closing.set(win, setTimeout(() => {
    closing.delete(win)
    win.destroy()
  }, 500))
}

function syncDisplays() {
  const displays = engine.canRest ? [] : screen.getAllDisplays()
  const primary = screen.getPrimaryDisplay().id
  for (const [id, win] of overlays) {
    if (!displays.some(d => d.id === id)) {
      overlays.delete(id)
      closeOverlay(win)
    }
  }
  if (!displays.length) fadeStart = undefined
  for (const { id, bounds } of displays) {
    if (overlays.has(id)) {
      overlays.get(id).setBounds(bounds)
      continue
    }
    fadeStart ??= Date.now()
    const win = new BrowserWindow({
      ...bounds, show: false, transparent: true, frame: false, resizable: false, movable: false,
      alwaysOnTop: true, skipTaskbar: true, hasShadow: false, webPreferences
    })
    overlays.set(id, win)
    win.setAlwaysOnTop(true, 'screen-saver')
    win.on('close', event => {
      if (!quitting) event.preventDefault()
    })
    win.webContents.once('did-finish-load', () => {
      if (overlays.get(id) !== win) return
      refresh(true)
      if (id === primary) win.show()
      else win.showInactive()
    })
    win.loadFile(path.join(__dirname, '../renderer/overlay.html'))
  }
}

function refresh(force = false) {
  if (quitting) return
  const completed = engine.tick()
  if (completed !== undefined) {
    store.data.shortRests = engine.shortRests
    unlocked = record(store.data, completed) && monday(completed) === monday(Date.now())
    store.save()
  }
  const timer = engine.snapshot()
  const { state, time, canRest } = timer
  const now = Date.now()
  if (!force && now < checkIssueAt && lastUpdate?.state === state && lastUpdate.time === time) return
  if (lastUpdate?.canRest !== canRest) syncDisplays()
  const paused = state === 'paused' || state === 'screen_off_paused'
  const status = state === 'resting' ? (engine.longRest ? '长休息中' : '短休息中') : labels[state]
  const toggleLabel = canRest ? (paused ? '开启' : '暂停') : status
  const summary = status + '  ' + time
  if (lastUpdate?.state !== state) tray.setImage(icons[paused ? 1 : 0])
  tray.setToolTip('林息 EyeForest · ' + summary)
  lastUpdate = { ...timer, status, toggleLabel, summary }

  if (now >= checkIssueAt) {
    issue = loadIssue(now)
    checkIssueAt = now + 30000
  }
  const forest = overview(store.data, now, issue)
  if (lastImage !== forest.current.image) {
    lastImage = forest.current.image
    hue = imageHue(lastImage)
    icons = [leafIcon(false, hue), leafIcon(true)]
    tray.setImage(icons[paused ? 1 : 0])
    dashboard.setIcon(icons[0])
  }
  forest.hue = hue
  dashboard.webContents.send('update', { ...lastUpdate, forest, settings: store.data.settings, page, nextLong: engine.nextLong })
  for (const [id, win] of overlays) {
    win.webContents.send('update', {
      state, time, hue, fraction: timer.fraction, complete: issue.complete, unlock: issue.unlock,
      current: forest.current, stageCount: forest.gallery.length, unlocked, fadeStart,
      primary: id === screen.getPrimaryDisplay().id
    })
  }
}

function action(name) {
  refresh()
  if (name === 'toggle' && !engine.off) engine.toggle()
  if (name === 'rest') engine.rest()
  if (name === 'skip') engine.dismiss('resting')
  if (name === 'continue') engine.dismiss('celebrating')
  refresh(true)
}

function showMenu() {
  refresh()
  const { toggleLabel, summary, canRest } = lastUpdate
  tray.popUpContextMenu(Menu.buildFromTemplate([
    { label: toggleLabel, enabled: canRest && !engine.off, click: () => action('toggle') },
    { label: summary, enabled: false },
    { type: 'separator' },
    { label: '本周图鉴', click: () => showDashboard() },
    { label: '立即开始休息', enabled: canRest, click: () => action('rest') },
    { label: '偏好设置', click: () => showDashboard('settings') },
    { type: 'separator' },
    { label: '退出', click: () => app.quit() }
  ]))
}

function setupIPC() {
  ipcMain.on('action', ({ sender }, name) => {
    if (sender === dashboard.webContents) {
      if (name === 'forest' || name === 'settings') showDashboard(name)
      if (name === 'toggle' || name === 'rest') action(name)
    } else if (sender === overlays.get(screen.getPrimaryDisplay().id)?.webContents) {
      if (name === 'skip' || name === 'continue') action(name)
    }
  })
  ipcMain.handle('settings', ({ sender }, settings) => {
    if (sender !== dashboard.webContents || !validSettings(settings)) return false
    refresh()
    if (settings.autoStart !== store.data.settings.autoStart) {
      app.setLoginItemSettings({
        openAtLogin: settings.autoStart,
        args: app.isPackaged ? [] : ['"' + app.getAppPath() + '"']
      })
    }
    engine.configure(settings)
    store.data.settings = settings
    store.data.shortRests = engine.shortRests
    store.save()
    refresh(true)
    return true
  })
}

function start() {
  store = openStore(app.getPath('userData'))
  engine = new TimerEngine(store.data.settings, Date.now, store.data.shortRests)
  icons = [leafIcon(false), leafIcon(true)]
  tray = new Tray(icons[0])
  tray.on('click', () => showDashboard())
  tray.on('right-click', showMenu)
  Menu.setApplicationMenu(null)
  dashboard = new BrowserWindow({
    width: 1060, height: 850, minWidth: 800, minHeight: 580, show: false,
    backgroundColor: '#f4f6ee', icon: icons[0], webPreferences
  })
  dashboard.on('close', event => {
    if (!quitting) {
      event.preventDefault()
      dashboard.hide()
    }
  })
  setupIPC()
  dashboard.webContents.once('did-finish-load', () => showDashboard())
  dashboard.loadFile(path.join(__dirname, '../renderer/dashboard.html'))
  for (const event of ['display-added', 'display-removed', 'display-metrics-changed']) {
    screen.on(event, () => {
      if (!engine.canRest && !quitting) {
        syncDisplays()
        refresh(true)
      }
    })
  }
  stopWatching = watchPower(powerMonitor, off => {
    engine.setScreenOff(off)
    refresh(true)
  })
  refresh()
  interval = setInterval(refresh, 200)
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (dashboard) showDashboard() })
  app.on('before-quit', () => {
    quitting = true
    clearInterval(interval)
    stopWatching?.()
    for (const timeout of closing.values()) clearTimeout(timeout)
    tray?.destroy()
    for (const win of BrowserWindow.getAllWindows()) win.destroy()
  })
  app.whenReady().then(start)
}
