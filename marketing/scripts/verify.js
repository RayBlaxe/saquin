// Checks every deliverable and writes video/storyboard.jpg. Run: node marketing/scripts/verify.js
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { MARKETING, C, sharp } = require('./lib')

const FFMPEG = process.env.FFMPEG || '/opt/homebrew/bin/ffmpeg'
const FFPROBE = process.env.FFPROBE || '/opt/homebrew/bin/ffprobe'
const VIDEO = path.join(MARKETING, 'video', 'saquin-promo-9x16.mp4')

let failures = 0
const check = (ok, message) => {
  if (!ok) failures++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${message}`)
}

async function images() {
  const dir = path.join(MARKETING, 'slides')
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.png')).sort()
  check(files.length === 7, `${files.length} slides`)
  for (const file of files) {
    const { width, height } = await sharp(path.join(dir, file)).metadata()
    const size = fs.statSync(path.join(dir, file)).size
    check(width === 1080 && height === 1350, `slides/${file} ${width}x${height}, ${Math.round(size / 1024)} KB`)
  }
  const poster = await sharp(path.join(MARKETING, 'video', 'poster.jpg')).metadata()
  check(poster.width === 1080 && poster.height === 1920, `video/poster.jpg ${poster.width}x${poster.height}`)
}

async function video() {
  const probe = JSON.parse(
    execFileSync(FFPROBE, ['-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', VIDEO])
  )
  const stream = probe.streams.find((s) => s.codec_type === 'video')
  const duration = Number(probe.format.duration)
  check(stream.width === 1080 && stream.height === 1920, `video ${stream.width}x${stream.height}`)
  check(stream.codec_name === 'h264' && stream.pix_fmt === 'yuv420p', `codec ${stream.codec_name} ${stream.pix_fmt}`)
  check(stream.r_frame_rate === '30/1', `frame rate ${stream.r_frame_rate}`)
  check(duration >= 20 && duration <= 25, `duration ${duration.toFixed(2)} s`)
  check(Number(stream.nb_read_frames) === Math.round(duration * 30), `${stream.nb_read_frames} frames decoded`)
  check(probe.streams.every((s) => s.codec_type !== 'audio'), 'silent (no audio stream)')
  console.log(`     size ${(Number(probe.format.size) / 1024 / 1024).toFixed(2)} MB`)

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'saquin-frames-'))

  // The first decoded frame must match the poster, which is saved straight from the renderer.
  const first = path.join(tmp, 'first.png')
  execFileSync(FFMPEG, ['-v', 'error', '-i', VIDEO, '-frames:v', '1', first])
  const pixels = (file) => sharp(file).removeAlpha().raw().toBuffer()
  const [decoded, poster] = await Promise.all([pixels(first), pixels(path.join(MARKETING, 'video', 'poster.jpg'))])
  let difference = 0
  for (let i = 0; i < poster.length; i++) difference += Math.abs(decoded[i] - poster[i])
  difference /= poster.length
  check(decoded.length === poster.length && difference < 4, `first frame matches poster (mean difference ${difference.toFixed(2)}/255)`)

  // One settled frame per scene, tiled into a storyboard.
  const times = [3, 6.8, 10.8, 14.8, 18.8, 22.5]
  const tiles = []
  for (const [i, time] of times.entries()) {
    const file = path.join(tmp, `${i}.png`)
    execFileSync(FFMPEG, ['-v', 'error', '-ss', String(time), '-i', VIDEO, '-frames:v', '1', file])
    const { width, height } = await sharp(file).metadata()
    check(width === 1080 && height === 1920, `frame at ${time}s extracted, ${width}x${height}`)
    tiles.push({ input: await sharp(file).resize(360, 640).toBuffer(), left: (i % 3) * 372, top: Math.floor(i / 3) * 652 })
  }
  await sharp({ create: { width: 1104, height: 1292, channels: 3, background: C.white } })
    .composite(tiles)
    .jpeg({ quality: 88 })
    .toFile(path.join(MARKETING, 'video', 'storyboard.jpg'))
  fs.rmSync(tmp, { recursive: true, force: true })
}

/** Length as X counts it: links are 23, most non-Latin symbols and emoji are 2. */
function xLength(text) {
  const links = text.match(/saquin\.rapikan\.id/g)?.length ?? 0
  const rest = text.replace(/saquin\.rapikan\.id/g, '')
  let length = links * 23
  for (const { segment } of new Intl.Segmenter().segment(rest)) {
    const code = segment.codePointAt(0)
    const light = code <= 4351 || (code >= 8192 && code <= 8205) || (code >= 8208 && code <= 8223) || (code >= 8242 && code <= 8247)
    length += light ? 1 : 2
  }
  return length
}

function copy() {
  const blocks = (file) =>
    [...fs.readFileSync(path.join(MARKETING, 'copy', file), 'utf8').matchAll(/```text\n([\s\S]*?)\n```/g)].map((m) => m[1])
  const words = (text) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length

  blocks('x.md').forEach((post, i) => {
    const length = xLength(post)
    check(length <= 280, `X ${i === 0 ? 'launch post' : `thread ${i}/6`}: ${length}/280 (${post.length} chars, ${words(post)} words)`)
  })
  const caption = words(blocks('threads.md')[0])
  check(caption >= 120 && caption <= 180, `Threads carousel caption: ${caption} words`)

  for (const file of ['threads.md', 'x.md', 'tiktok.md']) {
    const text = fs.readFileSync(path.join(MARKETING, 'copy', file), 'utf8')
    check(blocks(file).every((b) => (b.match(/\p{Extended_Pictographic}/gu)?.length ?? 0) <= 2), `${file}: at most 2 emoji per post`)
    check(!/gratis/i.test(text), `${file}: no "gratis"`)
    check(!/Rp\d|\b(15|25)\s?(rb|k|ribu)\b(?! pakai)/i.test(text.replace(/kopi 25 ribu/g, '')), `${file}: prices written as "Rp 15.000"`)
  }
}

async function main() {
  await images()
  await video()
  copy()
  if (failures) throw new Error(`${failures} check(s) failed`)
  console.log('All checks passed.')
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
