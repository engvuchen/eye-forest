const fs = require('node:fs')
const path = require('node:path')
const { defaults } = require('../core/timerEngine')

function openStore(dir) {
  const file = path.join(dir, 'eye-forest-data.json')
  const exists = fs.existsSync(file)
  const data = exists ? JSON.parse(fs.readFileSync(file, 'utf8')) : {
    settings: defaults, total: 0, days: {}, unlockedAt: [Date.now()]
  }
  function save() {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(file + '.tmp', JSON.stringify(data, null, 2))
    fs.renameSync(file + '.tmp', file)
  }
  if (!exists) save()
  return { data, save }
}

module.exports = { openStore }
