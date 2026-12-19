const { nativeImage } = require('electron')

function leafIcon(paused) {
  // Windows nativeImage 使用预乘 Alpha 的 BGRA 像素，4 倍采样柔化边缘。
  const size = 32
  const pixels = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const offset = (y * size + x) * 4
      const rgba = [0, 0, 0, 0]
      for (let i = 0; i < 16; i++) {
        const u = (x + (i % 4 + .5) / 4) / size
        const v = 1 - (y + (Math.floor(i / 4) + .5) / 4) / size
        const t = (u + v) / 2
        const d = u - v
        const vein = Math.abs(d - .08 * Math.sin(t * Math.PI)) < .047 && t < .79
        if (t < .06 || t > .95) continue
        if (Math.abs(d) > .46 * Math.sin((t - .15) * Math.PI / .8) && !vein) continue
        const color = paused ? [153, 174, 164] : d > 0 ? [28, 172, 104] : [78, 220, 137]
        const [r, g, b] = vein && t > .21 ? [223, 255, 218] : color
        rgba[0] += b
        rgba[1] += g
        rgba[2] += r
        rgba[3] += 255
      }
      pixels.set(rgba.map(n => Math.round(n / 16)), offset)
    }
  }
  return nativeImage.createFromBitmap(pixels, { width: size, height: size })
}

module.exports = { leafIcon }
