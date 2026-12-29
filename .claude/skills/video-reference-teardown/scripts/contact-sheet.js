#!/usr/bin/env node
// Build a labeled contact sheet from a folder of PNG/JPG frames.
// Usage: node contact-sheet.js <frames-dir> <out.jpg> [tileWidth=480] [cols=4]
// Requires sharp: run with the repo node_modules (e.g. cd /Users/ray/Documents/saquin && node <this> ...)
const fs = require('fs')
const path = require('path')

async function main() {
  const sharpPath = process.env.SHARP_PATH || '/Users/ray/Documents/saquin/node_modules/sharp'
  const sharp = require(sharpPath)
  const dir = process.argv[2]
  const out = process.argv[3] || path.join(path.dirname(dir), 'contact.jpg')
  const tw = parseInt(process.argv[4] || '480', 10)
  const cols = parseInt(process.argv[5] || '4', 10)
  const th = Math.round(tw * 9 / 16)
  const lh = 26
  const files = fs.readdirSync(dir).filter(f => /\.(png|jpe?g)$/i.test(f)).sort()
  if (!files.length) { console.error('no frames in', dir); process.exit(1) }
  const rows = Math.ceil(files.length / cols)
  const comps = []
  for (let i = 0; i < files.length; i++) {
    const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + lh)
    const label = files[i].replace(/\.[^.]+$/, '')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tw}" height="${th + lh}"><rect width="${tw}" height="${th}" fill="#0b0f14"/><text x="10" y="${th + 18}" font-family="Helvetica,Arial" font-size="15" fill="#e5e7eb">${label}</text></svg>`
    comps.push({ input: Buffer.from(svg), left: x, top: y })
    try {
      const img = await sharp(path.join(dir, files[i])).resize(tw, th, { fit: 'contain', background: '#0b0f14' }).png().toBuffer()
      comps.push({ input: img, left: x, top: y })
    } catch (e) { console.error('skip', files[i], e.message) }
  }
  await sharp({ create: { width: cols * tw, height: rows * (th + lh), channels: 3, background: '#0b0f14' } })
    .composite(comps).jpeg({ quality: 88 }).toFile(out)
  console.log('wrote', out, files.length, 'frames')
}
main().catch(e => { console.error(e); process.exit(1) })
