const { nativeImage } = require('electron')
const path = require('node:path')

function imageHue(image) {
  const source = nativeImage.createFromPath(path.resolve(__dirname, '../renderer', image))
  if (source.isEmpty()) throw new Error('无法读取主题插画：' + image)
  const pixels = source.resize({ width: 64, height: 36 }).toBitmap()
  // 按色相聚类，降低白纸、灰雾和阴影对主色的影响。
  const weights = Array(36).fill(0)
  for (let i = 0; i < pixels.length; i += 4) {
    const b = pixels[i], g = pixels[i + 1], r = pixels[i + 2]
    const max = Math.max(r, g, b)
    const chroma = max - Math.min(r, g, b)
    if (!chroma) continue
    const hue = max === r ? (g - b) / chroma :
      max === g ? 2 + (b - r) / chroma : 4 + (r - g) / chroma
    weights[(Math.round(hue * 6) + 36) % 36] += chroma
  }
  return weights.indexOf(Math.max(...weights)) * 10
}

module.exports = { imageHue }
