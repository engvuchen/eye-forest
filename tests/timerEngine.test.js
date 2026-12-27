const test = require('node:test')
const assert = require('node:assert/strict')
const { defaults, TimerEngine, validSettings } = require('../src/core/timerEngine')

function clock() {
  let now = 0
  const timer = new TimerEngine(defaults, () => now)
  return { timer, advance(ms) { now += ms; return timer.tick() } }
}

test('25 分钟工作、20 秒休息，仅一次结算，庆祝 8 秒', () => {
  const { timer, advance } = clock()
  assert.equal(timer.snapshot().time, '25:00')
  advance(1499999)
  assert.equal(timer.snapshot().time, '00:01')
  advance(1)
  assert.equal(timer.state, 'resting')
  assert.equal(timer.snapshot().time, '00:20')
  timer.toggle()
  assert.equal(advance(20000), 1520000)
  assert.equal(advance(7999), undefined)
  assert.equal(timer.state, 'celebrating')
  advance(1)
  assert.equal(timer.state, 'working')
  assert.equal(timer.snapshot().time, '25:00')
})

test('渐显中和临近到期跳过均重置工作，不产生完成事件', () => {
  for (const delay of [1000, 19999]) {
    const { timer, advance } = clock()
    advance(3000)
    timer.rest()
    advance(delay)
    timer.dismiss('resting')
    assert.equal(timer.snapshot().time, '25:00')
    assert.equal(advance(300000), undefined)
    assert.equal(timer.state, 'working')
  }
})

test('完成三次短休息后长休息，跳过不推进，完成后重新循环', () => {
  const { timer, advance } = clock()
  for (let n = 1; n <= 3; n++) {
    advance(1500000)
    assert.equal(timer.snapshot().time, '00:20')
    assert.ok(advance(20000))
    assert.equal(timer.shortRests, n)
    advance(8000)
  }
  timer.rest()
  assert.equal(advance(299999), undefined)
  timer.dismiss('resting')
  assert.equal(timer.shortRests, 3)
  advance(1500000)
  assert.equal(timer.snapshot().time, '05:00')
  assert.ok(advance(300000))
  assert.equal(advance(8000), undefined)
  assert.equal(timer.shortRests, 0)
  timer.rest()
  assert.equal(timer.snapshot().time, '00:20')
})

test('恢复轮次并使用自定义长休息，关闭长休息后只安排短休息', () => {
  const timer = new TimerEngine({ ...defaults, longRestMinutes: 2 }, () => 0, 3)
  timer.rest()
  assert.equal(timer.snapshot().time, '02:00')
  timer.dismiss('resting')
  timer.configure({ ...defaults, longRestEnabled: false })
  assert.equal(timer.shortRests, 0)
  assert.equal(timer.nextLong, false)
  timer.rest()
  assert.equal(timer.snapshot().time, '00:20')
})

test('重复息屏亮屏不损失剩余毫秒，手动暂停不误恢复', () => {
  const { timer, advance } = clock()
  advance(1234)
  timer.setScreenOff(true)
  advance(2000000)
  timer.setScreenOff(true)
  assert.equal(timer.state, 'screen_off_paused')
  timer.setScreenOff(false)
  advance(500)
  timer.setScreenOff(false)
  assert.equal(timer.left(2001734), 1498266)
  timer.toggle()
  timer.setScreenOff(true)
  advance(9999999)
  timer.setScreenOff(false)
  assert.equal(timer.state, 'paused')
  timer.toggle()
  advance(1498266)
  assert.equal(timer.state, 'resting')
})

test('息屏期间休息按截止时间推进，醒来结算并展示礼花', () => {
  const { timer, advance } = clock()
  timer.rest()
  timer.setScreenOff(true)
  advance(12000)
  assert.equal(timer.snapshot().time, '00:08')
  assert.equal(advance(600000), undefined)
  timer.setScreenOff(false)
  assert.equal(timer.tick(), 20000)
  timer.dismiss('resting')
  assert.equal(timer.state, 'celebrating')
  timer.dismiss('celebrating')
  assert.equal(timer.state, 'working')
})

test('时长边界及保存时保留暂停和进行中的休息', () => {
  assert.ok(!validSettings({ ...defaults, longRestEnabled: 1 }))
  for (const [key, limit] of [['workMinutes', 120], ['shortRestSeconds', 300], ['longRestMinutes', 60]]) {
    for (const n of [0, 1.2, limit + 1, '5']) assert.ok(!validSettings({ ...defaults, [key]: n }))
    for (const n of [1, limit]) assert.ok(validSettings({ ...defaults, [key]: n }))
  }
  const { timer, advance } = clock()
  timer.toggle()
  timer.configure({ ...defaults, workMinutes: 120, shortRestSeconds: 60 })
  assert.equal(timer.state, 'paused')
  assert.equal(timer.snapshot().time, '120:00')
  timer.rest()
  timer.configure(defaults)
  assert.equal(advance(60000), 60000)
  advance(8000)
  assert.equal(timer.snapshot().time, '25:00')
})
