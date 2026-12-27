const fs = require('node:fs')
const path = require('node:path')
const { defaults } = require('../core/timerEngine')

function openStore(dir) {
  const file = path.join(dir, 'eye-forest-data.json')
  const exists = fs.existsSync(file)
  const data = exists ? JSON.parse(fs.readFileSync(file, 'utf8')) : {
    settings: defaults, shortRests: 0, total: 0, days: {}, weeklyUnlocks: {}
  }
  function save() {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(file + '.tmp', JSON.stringify(data, null, 2))
    fs.renameSync(file + '.tmp', file)
  }
  if ('restMinutes' in data.settings) {
    const { restMinutes, workMinutes, autoStart } = data.settings
    data.settings = { ...defaults, workMinutes, longRestMinutes: restMinutes, autoStart }
    data.shortRests = 0
    save()
  } else if (!exists) save()
  return { data, save }
}

module.exports = { openStore }
