const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { record, overview } = require('../src/core/achievements')
const { loadIssue } = require('../src/main/weekly')
const issue = loadIssue(new Date(2026, 11, 20))
const statsAt = (data, at) => overview(data, at, issue)
const { openStore } = require('../src/main/store')

test('全部阶段阈值、原图、解锁时间、满级及 JSON 重载', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'forest-'))
  t.after(() => fs.rmSync(dir, { recursive: true }))
  const { data, save } = openStore(dir)
  const start = new Date(2026, 11, 14, 12).getTime()
  const thresholds = [0, 1, 8, 18, 30, 45, 60]
  for (let n = 0; n <= thresholds.at(-1) + 1; n++) {
    if (n) assert.equal(record(data, start + n), thresholds.includes(n))
    const stats = statsAt(data, start + n)
    const level = thresholds.filter(value => value <= n).length
    assert.equal(stats.current.level, level)
    assert.equal(stats.gallery[level - 1].unlockedAt, level === 1 ? undefined : start + thresholds[level - 1])
    assert.equal(stats.gallery[level]?.unlockedAt, undefined)
    assert.ok(fs.existsSync(path.resolve(__dirname, '../src/renderer', stats.current.image)))
    if (n === 13) assert.equal(stats.progress, .5)
    assert.equal(stats.next?.threshold, thresholds[level])
    if (n >= thresholds.at(-1)) assert.equal(stats.progress, 1)
    else if (thresholds.includes(n)) assert.equal(stats.progress, 0)
  }
  save()
  assert.deepEqual(openStore(dir).data, data)
})

test('旧设置迁移保留自定义时长和历史成就，重启保留轮次', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'forest-'))
  t.after(() => fs.rmSync(dir, { recursive: true }))
  const history = { total: 8, days: { '2026-12-14': 8 }, weeklyUnlocks: { '2026-12-14': { 1: 123 } } }
  const settings = { workMinutes: 30, restMinutes: 7, autoStart: true }
  fs.writeFileSync(path.join(dir, 'eye-forest-data.json'), JSON.stringify({ ...history, settings }))
  const { data, save } = openStore(dir)
  assert.deepEqual(data, {
    ...history, shortRests: 0,
    settings: { workMinutes: 30, shortRestSeconds: 20, longRestMinutes: 7, longRestEnabled: true, autoStart: true }
  })
  assert.equal(statsAt(data, new Date(2026, 11, 14)).current.level, 3)
  data.shortRests = 3
  save()
  assert.deepEqual(openStore(dir).data, data)
})

test('按本地日期统计今日和连续天数，跨年、同日多次及中断', () => {
  const data = { days: {}, total: 0 }
  const day = n => new Date(2026, 11, n, 12).getTime()
  for (const n of [30, 31, 32, 32]) record(data, day(n))
  assert.equal(statsAt(data, day(32)).today, 2)
  assert.equal(statsAt(data, day(33)).streak, 3)
  assert.equal(statsAt(data, day(34)).streak, 0)
  record(data, day(34))
  assert.equal(statsAt(data, day(34)).streak, 1)
})

test('跨周清空本周进度，保留累计、连续天数和上周记录', () => {
  const data = { days: { '2026-12-19': 7 }, total: 39 }
  const sunday = new Date(2026, 11, 20, 23, 59).getTime()
  const monday = sunday + 60000
  assert.equal(record(data, sunday), true)
  assert.equal(statsAt(data, sunday).weekly, 8)
  const next = statsAt(data, monday)
  assert.equal(next.week, '2026-12-21')
  assert.equal(next.total, 40)
  assert.equal(next.streak, 2)
  assert.equal(next.weekly, 0)
  assert.equal(next.current.level, 1)
  assert.equal(next.gallery[2].unlockedAt, undefined)
  assert.equal(record(data, monday), true)
  assert.equal(statsAt(data, monday).current.unlockedAt, monday)
  assert.equal(statsAt(data, sunday).current.unlockedAt, sunday)
})

test('主题包按周一生效，七张图及配套提示齐全', () => {
  for (const id of fs.readdirSync(path.resolve(__dirname, '../assets/weekly'))) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(id)) continue
    const pack = loadIssue(new Date(id + 'T12:00:00'))
    assert.equal(pack.id, id)
    assert.equal(new Set(pack.stages.map(stage => stage.tip)).size, 7)
  }
})
