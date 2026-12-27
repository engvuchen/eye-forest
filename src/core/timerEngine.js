const defaults = { workMinutes: 25, shortRestSeconds: 20, longRestMinutes: 5, longRestEnabled: true, autoStart: false }

function validSettings({ workMinutes, shortRestSeconds, longRestMinutes, longRestEnabled, autoStart }) {
  return Number.isInteger(workMinutes) && workMinutes >= 1 && workMinutes <= 120 &&
    Number.isInteger(shortRestSeconds) && shortRestSeconds >= 1 && shortRestSeconds <= 300 &&
    Number.isInteger(longRestMinutes) && longRestMinutes >= 1 && longRestMinutes <= 60 &&
    typeof longRestEnabled === 'boolean' && typeof autoStart === 'boolean'
}

class TimerEngine {
  constructor(settings = defaults, now = Date.now, shortRests = 0) {
    this.shortRests = shortRests
    this.settings = settings
    this.now = now
    this.off = false
    this.startWork(now())
  }

  startWork(at) {
    this.state = this.off ? 'screen_off_paused' : 'working'
    this.duration = this.settings.workMinutes * 60000
    this.remaining = this.duration
    this.workEndAt = at + this.duration
  }

  configure(settings) {
    const changed = settings.workMinutes !== this.settings.workMinutes
    if (!settings.longRestEnabled) this.shortRests = 0
    this.settings = settings
    if (changed && this.canRest) {
      const paused = this.state === 'paused'
      this.startWork(this.now())
      if (paused) this.state = 'paused'
    }
  }

  get canRest() {
    return ['working', 'paused', 'screen_off_paused'].includes(this.state)
  }

  toggle() {
    if (this.state === 'paused') {
      this.resume(this.now())
    } else if (this.state === 'working') {
      this.remaining = this.left(this.now())
      this.state = 'paused'
    } else if (this.state === 'screen_off_paused') {
      this.state = 'paused'
    }
  }

  resume(at) {
    this.workEndAt = at + this.remaining
    this.state = this.off ? 'screen_off_paused' : 'working'
  }

  setScreenOff(off) {
    if (off === this.off) return
    const at = this.now()
    this.off = off
    if (off && this.state === 'working') {
      this.remaining = this.left(at)
      this.state = 'screen_off_paused'
    } else if (!off && this.state === 'screen_off_paused') {
      this.resume(at)
    } else if (this.state === 'celebrating') {
      if (off) this.remaining = this.left(at)
      else this.celebrationEndAt = at + this.remaining
    }
  }

  get nextLong() {
    return this.settings.longRestEnabled && this.shortRests === 3
  }

  rest(at = this.now()) {
    if (!this.canRest) return
    this.state = 'resting'
    this.longRest = this.nextLong
    this.duration = this.longRest ? this.settings.longRestMinutes * 60000 : this.settings.shortRestSeconds * 1000
    this.restEndAt = at + this.duration
  }

  dismiss(state) {
    if (this.state === state && !this.canRest) this.startWork(this.now())
  }

  left(at) {
    if (this.state === 'working') return Math.max(0, this.workEndAt - at)
    if (this.state === 'resting') return Math.max(0, this.restEndAt - at)
    if (this.state === 'celebrating' && !this.off) return Math.max(0, this.celebrationEndAt - at)
    return this.remaining
  }

  // 仅在进入庆祝的那一帧返回完成时间。息屏期间到期，等亮屏再展示礼花。
  tick() {
    const at = this.now()
    if (this.off || this.left(at) > 0) return
    if (this.state === 'working') this.rest(at)
    else if (this.state === 'resting') {
      this.shortRests = this.longRest || !this.settings.longRestEnabled ? 0 : this.shortRests + 1
      this.state = 'celebrating'
      this.duration = 8000
      this.celebrationEndAt = at + this.duration
      return this.restEndAt
    } else if (this.state === 'celebrating') this.startWork(at)
  }

  snapshot() {
    const ms = this.left(this.now())
    const seconds = Math.ceil(ms / 1000)
    const time = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
    return { state: this.state, time, fraction: ms / this.duration, canRest: this.canRest }
  }
}

module.exports = { TimerEngine, defaults, validSettings }
