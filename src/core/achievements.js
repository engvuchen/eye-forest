const thresholds = [0, 1, 10, 24, 42, 65, 90]

function day(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
}

function monday(at) {
  const date = new Date(at)
  date.setDate(date.getDate() - (date.getDay() + 6) % 7)
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

function weekCount(data, at) {
  const date = new Date(at)
  let count = 0
  for (let i = (date.getDay() + 6) % 7; i >= 0; i--) {
    count += data.days[day(date)] ?? 0
    date.setDate(date.getDate() - 1)
  }
  return count
}

function record(data, at) {
  const key = day(new Date(at))
  data.days[key] = (data.days[key] ?? 0) + 1
  data.total++
  const index = thresholds.indexOf(weekCount(data, at))
  if (index < 0) return false
  const week = monday(at)
  data.weeklyUnlocks ??= {}
  data.weeklyUnlocks[week] ??= {}
  data.weeklyUnlocks[week][index] = at
  return true
}

function overview(data, now, issue) {
  const cursor = new Date(now)
  const today = data.days[day(cursor)] ?? 0
  if (!today) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (data.days[day(cursor)]) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  const week = monday(now)
  const weekly = weekCount(data, now)
  const gallery = issue.stages.map((stage, i) => ({
    ...stage, level: i + 1, threshold: thresholds[i], theme: issue.theme,
    image: '../../assets/weekly/' + issue.id + '/' + (i + 1) + '.jpg',
    unlockedAt: data.weeklyUnlocks?.[week]?.[i]
  }))
  const current = gallery.findLast(stage => stage.threshold <= weekly)
  const next = gallery[current.level]
  return {
    current, next, today, streak, week, weekly, total: data.total, gallery, finish: issue.finish,
    progress: next ? (weekly - current.threshold) / (next.threshold - current.threshold) : 1
  }
}

module.exports = { overview, record, monday, thresholds }
