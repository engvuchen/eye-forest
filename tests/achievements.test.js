const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { record, overview } = require('../src/core/achievements')
const { openStore } = require('../src/main/store')

test('全部阶段阈值、原图、解锁时间、满级及 JSON 重载', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'forest-'))
  t.after(() => fs.rmSync(dir, { recursive: true }))
  const { data, save } = openStore(dir)
  const start = data.unlockedAt[0]
  const thresholds = [0, 1, 5, 15, 35, 70]
  for (let n = 0; n <= 71; n++) {
    if (n) assert.equal(record(data, start + n), thresholds.includes(n))
    const stats = overview(data, start + n)
    const level = thresholds.filter(value => value <= n).length
    assert.equal(stats.current.level, level)
    assert.equal(stats.gallery[level - 1].unlockedAt, start + thresholds[level - 1])
    assert.equal(stats.gallery[level]?.unlockedAt, undefined)
    assert.ok(fs.existsSync(path.resolve(__dirname, '../src/renderer', stats.current.image)))
    if (n === 3) assert.equal(stats.progress, .5)
    if (n >= 70) assert.equal(stats.progress, 1)
  }
  save()
  assert.deepEqual(openStore(dir).data, data)
})

test('按本地日期统计今日和连续天数，跨年、同日多次及中断', () => {
  const data = { days: {}, total: 0, unlockedAt: [0] }
  const day = n => new Date(2026, 11, n, 12).getTime()
  for (const n of [30, 31, 32, 32]) record(data, day(n))
  assert.equal(overview(data, day(32)).today, 2)
  assert.equal(overview(data, day(33)).streak, 3)
  assert.equal(overview(data, day(34)).streak, 0)
  record(data, day(34))
  assert.equal(overview(data, day(34)).streak, 1)
})
