const $ = selector => document.querySelector(selector)
let lastScene
let activePage

function view(stage) {
  const dialog = $('dialog')
  $('dialog img').src = stage.image
  $('dialog h2').textContent = stage.name
  $('dialog p').textContent = stage.message
  dialog.showModal()
}

function renderForest(forest) {
  const { current, next, today, total, streak, gallery, progress } = forest
  $('#today').textContent = today
  $('#streak').textContent = streak
  $('#weekly').textContent = forest.weekly
  document.documentElement.style.setProperty('--h', forest.hue)
  $('#level').textContent = current.theme + ' · 阶段 ' + String(current.level).padStart(2, '0')
  $('#title').textContent = current.name
  $('#message').textContent = current.message
  $('#total').textContent = total
  $('#bar').value = progress
  $('#next').textContent = next ? '再休息 ' + (next.threshold - forest.weekly) + ' 次解锁「' + next.name + '」' : forest.finish
  $('#count').textContent = next ? forest.weekly + ' / ' + next.threshold : '100%'
  $('#collected').textContent = '已解锁 ' + current.level + ' / ' + gallery.length
  const scene = forest.week + current.image
  if (scene === lastScene) return
  lastScene = scene
  $('dialog').close()
  $('#cover').src = current.image
  renderGallery(gallery, current)
}

function renderGallery(stages, current) {
  $('#gallery').replaceChildren(...stages.map(stage => {
    const card = document.createElement('button')
    const locked = stage.level > current.level
    card.disabled = locked
    card.className = 'card'
    card.innerHTML = '<img alt=""><div><strong></strong><small></small></div>'
    card.querySelector('img').src = stage.image
    card.querySelector('strong').textContent = stage.name
    const info = card.querySelector('small')
    if (locked) {
      info.innerHTML = '<svg><use href="#lock"/></svg>' + stage.threshold + ' 次解锁'
    } else {
      const date = stage.unlockedAt == null ? null : new Date(stage.unlockedAt)
      info.textContent = date ? date.toLocaleDateString('zh-CN') + ' 解锁' : stage.level === 1 ? '本周起点' : '已解锁'
      card.title = date ? date.toLocaleString('zh-CN') + ' 解锁 · 查看大图' : '查看大图'
      card.onclick = () => view(stage)
      if (stage.level === current.level) card.insertAdjacentHTML('beforeend', '<em>当前</em>')
    }
    return card
  }))
}

window.forest.onUpdate(({ page, settings, time, state, status, toggleLabel, canRest, fraction, forest, nextLong }) => {
  $('#status').textContent = status
  $('#time').textContent = time
  $('#ring').style.setProperty('--part', fraction * 100 + '%')
  const rest = nextLong ? '长休息 ' + settings.longRestMinutes + ' 分钟' : '短休息 ' + settings.shortRestSeconds + ' 秒'
  $('#rhythm').textContent = '工作 ' + settings.workMinutes + ' 分钟 · ' + rest
  $('#toggle span').textContent = toggleLabel
  $('#toggle use').setAttribute('href', state === 'paused' ? '#play' : '#pause')
  $('#toggle').disabled = !canRest || state === 'screen_off_paused'
  $('#rest').disabled = !canRest
  renderForest(forest)
  if (activePage === page) return
  activePage = page
  $('dialog').close()
  $('#forest').hidden = page !== 'forest'
  $('#settings').hidden = page !== 'settings'
  for (const button of document.querySelectorAll('nav button')) {
    button.classList.toggle('active', button.dataset.page === page)
  }
  $('#work').value = settings.workMinutes
  $('#break').value = settings.shortRestSeconds
  $('#longEnabled').checked = settings.longRestEnabled
  $('#longBreak').value = settings.longRestMinutes
  $('#login').checked = settings.autoStart
  $('output').textContent = ''
  window.scrollTo(0, 0)
})

for (const button of document.querySelectorAll('nav button')) {
  button.onclick = () => window.forest.open(button.dataset.page)
}
$('#toggle').onclick = window.forest.toggle
$('#rest').onclick = window.forest.rest
$('dialog button').onclick = () => $('dialog').close()
$('form').oninput = () => { $('output').textContent = '' }
$('form').onsubmit = async event => {
  event.preventDefault()
  try {
    const saved = await window.forest.save({
      workMinutes: $('#work').valueAsNumber,
      shortRestSeconds: $('#break').valueAsNumber,
      longRestEnabled: $('#longEnabled').checked,
      longRestMinutes: $('#longBreak').valueAsNumber,
      autoStart: $('#login').checked
    })
    $('output').textContent = saved ? '设置已保存' : '请检查时长设置'
  } catch {
    $('output').textContent = '保存失败，请检查系统权限'
  }
}
