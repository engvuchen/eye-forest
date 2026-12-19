const stages = [
  [0, '静谧种子', '泥土与晨露中的一颗嫩芽，护眼之旅从此刻启程。'],
  [1, '萌芽新绿', '完成首次护眼休息，嫩芽迎着晨光舒展叶片。'],
  [5, '青翠幼林', '幼苗舒展成青翠幼林，护眼习惯正在扎根生长。'],
  [15, '枝繁叶茂', '树干渐粗、枝叶舒展，浓密树冠为你撑起一片清凉林荫。'],
  [35, '雾隐苍林', '大树巍峨、盘根初显，在晨雾缭绕间与繁茂密林相伴。'],
  [70, '翡翠神木林', '流萤飞舞、古木参天，你已守护出一座生机盎然的翡翠森林。']
].map(([threshold, name, message], i) => ({
  threshold, name, message, level: i + 1, image: '../../assets/forest/stage-' + (i + 1) + '.jpg'
}))

function day(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
}

function record(data, at) {
  const key = day(new Date(at))
  data.days[key] = (data.days[key] ?? 0) + 1
  data.total++
  const unlocked = stages.find(stage => stage.threshold === data.total)
  if (unlocked) data.unlockedAt.push(at)
  return Boolean(unlocked)
}

function overview(data, now) {
  const cursor = new Date(now)
  const today = data.days[day(cursor)] ?? 0
  // 今天尚未完成时，昨天延续下来的连续记录仍然有效。
  if (!today) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (data.days[day(cursor)]) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  const current = stages.findLast(stage => stage.threshold <= data.total)
  const next = stages[current.level]
  return {
    current, next, today, streak, total: data.total,
    progress: next ? (data.total - current.threshold) / (next.threshold - current.threshold) : 1,
    gallery: stages.map((stage, i) => ({ ...stage, unlockedAt: data.unlockedAt[i] }))
  }
}

module.exports = { overview, record }
