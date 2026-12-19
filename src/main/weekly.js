const fs = require('node:fs')
const path = require('node:path')
const { monday, thresholds } = require('../core/achievements')

const root = path.join(__dirname, '../../assets/weekly')

function loadIssue(at) {
  const week = monday(at)
  const id = fs.readdirSync(root).filter(name => /^\d{4}-\d{2}-\d{2}$/.test(name) && name <= week &&
    fs.existsSync(path.join(root, name, 'issue.json'))).sort().at(-1)
  if (!id) throw new Error('缺少本周或之前的主题包')
  const dir = path.join(root, id)
  const issue = JSON.parse(fs.readFileSync(path.join(dir, 'issue.json'), 'utf8'))
  const valid = value => typeof value === 'string' && value.trim().length > 0
  if (![issue.theme, issue.complete, issue.unlock, issue.finish].every(valid) ||
      !Array.isArray(issue.stages) || issue.stages.length !== thresholds.length ||
      !issue.stages.every(({ name, message, title, tip }, i) =>
        [name, message, title, tip].every(valid) && fs.existsSync(path.join(dir, (i + 1) + '.jpg')))) {
    throw new Error('主题包不完整：' + id)
  }
  return { ...issue, id }
}

module.exports = { loadIssue }
