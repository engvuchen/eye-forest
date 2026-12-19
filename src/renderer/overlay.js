const $ = selector => document.querySelector(selector)
const main = $('main')
let frame

$('#skip').onclick = window.forest.skip
$('#continue').onclick = window.forest.continueWork
window.forest.onFade(() => {
  document.body.style.opacity = 0
  cancelAnimationFrame(frame)
})

window.forest.onUpdate(({ state, time, hue, fraction, complete, unlock, current, stageCount, unlocked, primary, fadeStart }) => {
  if (!main.classList.contains('visible')) {
    main.style.setProperty('--delay', Math.min(0, fadeStart - Date.now()) + 'ms')
    main.classList.add('visible')
  }
  main.classList.toggle('secondary', !primary)
  document.documentElement.style.setProperty('--h', hue)
  main.style.setProperty('--part', fraction)
  if ($('#scene').getAttribute('src') !== current.image) {
    $('#scene').src = current.image
    $('#rest h1').textContent = current.title
    $('#rest p').textContent = current.tip
  }
  $('time').textContent = time
  $('.badge').textContent = current.theme + ' ' + current.level + ' / ' + stageCount + '　·　' + current.name
  if (state !== 'celebrating' || !$('#reward').inert) return
  $('#rest').inert = true
  $('#reward').inert = false
  $('article').classList.toggle('new', unlocked)
  $('small').textContent = unlocked ? unlock : current.theme + ' · 阶段 ' + current.level
  $('h2').textContent = current.name
  $('#reward h1').textContent = complete
  $('#reward p').textContent = current.message
  if (primary && !matchMedia('(prefers-reduced-motion: reduce)').matches) celebrate()
})

function celebrate() {
  const canvas = $('canvas')
  const ctx = canvas.getContext('2d')
  function resize() {
    const ratio = window.devicePixelRatio
    canvas.width = innerWidth * ratio
    canvas.height = innerHeight * ratio
    canvas.style.width = innerWidth + 'px'
    canvas.style.height = innerHeight + 'px'
    ctx.scale(ratio, ratio)
  }
  resize()
  window.onresize = resize
  const colors = ['#ffdb93', '#93ecc4', '#efaab6', '#abdafa', '#dec1ff', '#f4ffae']
  const random = Math.random
  const particles = []
  let last = performance.now()
  let nextBurst = last
  let side = 0

  function draw(now) {
    const dt = Math.min(.05, (now - last) / 1000)
    last = now
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    if (now >= nextBurst) {
      nextBurst = now + 620
      const x = innerWidth * ((side++ % 2 ? .7 : .08) + random() * .22)
      const y = innerHeight * (.16 + random() * .44)
      const color = colors[Math.floor(random() * colors.length)]
      for (let i = 0; i < 88; i++) {
        const angle = random() * Math.PI * 2
        const speed = 65 + random() * 190
        const ribbon = i < 18
        particles.push({
          x: ribbon ? random() * innerWidth : x, y: ribbon ? -12 : y,
          vx: ribbon ? 0 : Math.cos(angle) * speed,
          vy: ribbon ? 70 + random() * 90 : Math.sin(angle) * speed,
          life: ribbon ? 9 : 1 + random(), angle, ribbon,
          color: ribbon ? colors[i % colors.length] : color
        })
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life -= dt
      if (p.life <= 0 || p.y > innerHeight + 20) {
        particles.splice(i, 1)
        continue
      }
      if (p.ribbon) {
        p.angle += 3 * dt
        p.vx = 50 * Math.sin(p.angle)
      } else {
        p.vx *= Math.exp(-dt)
        p.vy += (135 - p.vy) * dt
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle)
      ctx.globalAlpha = Math.min(.85, p.life)
      ctx.fillStyle = p.color
      if (p.ribbon) ctx.fillRect(-4, -6, 7 * Math.cos(p.angle), 12)
      else ctx.fillRect(-3, -1, 6, 2)
      ctx.restore()
    }
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
}
