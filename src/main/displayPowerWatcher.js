const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const path = require('node:path')

function watchPower(powerMonitor, onChange) {
  const active = new Set()
  function update(source, off) {
    const wasOff = active.size > 0
    if (off) active.add(source)
    else active.delete(source)
    if (wasOff !== (active.size > 0)) onChange(!wasOff)
  }

  const handlers = {
    'lock-screen': () => update('lock', true),
    'unlock-screen': () => update('lock', false),
    suspend: () => update('sleep', true),
    resume: () => update('sleep', false)
  }
  for (const [event, listener] of Object.entries(handlers)) powerMonitor.on(event, listener)

  let child
  if (process.platform === 'win32') {
    child = spawn('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
      '-File', path.join(__dirname, 'display.ps1'), process.pid.toString()
    ], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] })
    child.on('error', () => {})
    child.on('close', () => update('display', false))
    createInterface({ input: child.stdout }).on('line', line => {
      if (/^[012]$/.test(line)) update('display', line === '0')
    })
  }
  return () => {
    for (const [event, listener] of Object.entries(handlers)) powerMonitor.off(event, listener)
    if (child) {
      child.removeAllListeners('close')
      child.kill()
    }
  }
}

module.exports = { watchPower }
