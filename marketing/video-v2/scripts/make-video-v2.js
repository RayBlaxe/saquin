// Renders the v2 Shorts promo and everything derived from the timeline.
//   node marketing/video-v2/scripts/make-video-v2.js                  full render
//   node marketing/video-v2/scripts/make-video-v2.js --text           only vo-lines.txt + captions.srt
//   node marketing/video-v2/scripts/make-video-v2.js --at=1.2,4.8     contact sheet of those seconds, in the temp folder
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { once } = require('node:events')
const { spawn } = require('node:child_process')
const { Worker, isMainThread, parentPort } = require('node:worker_threads')
const { W, H, sharp, svg, ease, drawScene } = require('./engine')
const { SCENES, coverScene } = require('./scenes')
const { backgrounds, C } = require('./art')
const { DURATION, voLines, srt, pace } = require('./timeline')

const FPS = 30
const HALF = 4 / FPS // a cut takes 8 frames, centred on the scene boundary
const OUT = path.join(__dirname, '..')
const FFMPEG = process.env.FFMPEG || '/opt/homebrew/bin/ffmpeg'
const STORYBOARD = [2.7, 5.8, 7.45, 10.6, 15.8, 19.7, 21.5, 25, 27.6, 31.1]

async function load() {
  const bg = await backgrounds()
  return Promise.all(SCENES.map(async (s) => ({ ...s, bg: bg[s.bg], layers: await s.build() })))
}

const blank = () => Buffer.alloc(W * H * 3)

/** The picture at time t, including the cut between two scenes. */
function picture(scenes, t) {
  const cut = scenes.findIndex((s, i) => i > 0 && Math.abs(t - s.start) < HALF)
  const frame = blank()
  if (cut < 0) {
    const scene = scenes.findLast((s) => t >= s.start)
    drawScene(frame, scene, t - scene.start)
    return frame
  }
  const a = scenes[cut - 1]
  const b = scenes[cut]
  const ta = t - a.start
  const tb = t - b.start
  const p = ease.inOut((tb + HALF) / (2 * HALF))

  if (b.via === 'circle') {
    drawScene(frame, a, ta)
    const over = blank()
    drawScene(over, b, tb)
    const radius = p * 1140
    for (let y = 0; y < H; y++) {
      const half = Math.sqrt(Math.max(0, radius ** 2 - (y - H / 2) ** 2))
      if (!half) continue
      const x0 = Math.max(0, Math.round(W / 2 - half))
      const x1 = Math.min(W, Math.round(W / 2 + half))
      over.copy(frame, (y * W + x0) * 3, (y * W + x0) * 3, (y * W + x1) * 3)
    }
    return frame
  }
  if (b.via === 'zoom') {
    drawScene(frame, a, ta, { s: 1 + 1.3 * p })
    const over = blank()
    drawScene(over, b, tb, { s: 0.55 + 0.45 * p })
    for (let i = 0; i < frame.length; i++) frame[i] += (over[i] - frame[i]) * p
    return frame
  }
  const [dx, dy] = { left: [-W, 0], right: [W, 0], up: [0, -H], down: [0, H] }[b.via]
  drawScene(frame, a, ta, { x: dx * p, y: dy * p })
  drawScene(frame, b, tb, { x: dx * (p - 1), y: dy * (p - 1) })
  return frame
}

/** Whip pans get a real shutter: several sub-frames averaged. Everything else is one sample. */
function render(scenes, n) {
  const t = n / FPS
  const whip = scenes.some((s, i) => i > 0 && s.via !== 'circle' && Math.abs(t - s.start) < HALF)
  if (!whip) return picture(scenes, t)
  const samples = 16
  const sum = new Uint16Array(W * H * 3)
  for (let k = 0; k < samples; k++) {
    const sub = picture(scenes, t + ((k / samples - 0.5) * 0.7) / FPS)
    for (let i = 0; i < sum.length; i++) sum[i] += sub[i]
  }
  const frame = blank()
  for (let i = 0; i < sum.length; i++) frame[i] = sum[i] / samples
  return frame
}

const image = (frame) => sharp(frame, { raw: { width: W, height: H, channels: 3 } })

async function contactSheet(scenes, times, file, columns = Math.min(6, Math.ceil(times.length / 2))) {
  const w = 324
  const h = 576
  const gap = 12
  const tiles = []
  for (const [i, t] of times.entries()) {
    const label = svg(w, h, `<rect x="8" y="${h - 40}" width="84" height="32" rx="8" fill="${C.deep}"/><text x="50" y="${h - 17}" font-family="Menlo, monospace" font-size="20" text-anchor="middle" fill="${C.lime}">${t.toFixed(1)}s</text>`)
    const input = await sharp(await image(render(scenes, Math.round(t * FPS))).resize(w, h).png().toBuffer()).composite([{ input: label }]).png().toBuffer()
    tiles.push({ input, left: gap + (i % columns) * (w + gap), top: gap + Math.floor(i / columns) * (h + gap) })
  }
  const rows = Math.ceil(times.length / columns)
  await sharp({ create: { width: gap + columns * (w + gap), height: gap + rows * (h + gap), channels: 3, background: '#FFFFFF' } })
    .composite(tiles).jpeg({ quality: 88 }).toFile(file)
}

async function encode(file) {
  const total = Math.round(DURATION * FPS)
  const ffmpeg = spawn(
    FFMPEG,
    ['-y', '-loglevel', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
      '-f', 'lavfi', '-t', String(DURATION), '-i', 'anullsrc=r=48000:cl=stereo',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-maxrate', '6M', '-bufsize', '12M', '-g', '60',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', file],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  )
  const closed = once(ffmpeg, 'close')

  // Workers pull frame numbers; frames are written in order with a bounded look-ahead.
  const count = Math.max(1, Math.min(8, os.availableParallelism() - 1))
  const ready = new Map()
  let next = 0
  let written = 0
  let wake = () => {}
  const idle = []
  const feed = () => {
    while (idle.length && next < total && next < written + count * 3) idle.pop().postMessage(next++)
  }
  const workers = Array.from({ length: count }, () => {
    const worker = new Worker(__filename)
    worker.on('message', (m) => {
      if (m.frame) ready.set(m.n, Buffer.from(m.frame))
      idle.push(worker)
      feed()
      wake()
    })
    worker.on('error', (error) => { throw error })
    return worker
  })
  while (written < total) {
    const frame = ready.get(written)
    if (!frame) {
      await new Promise((resolve) => { wake = resolve })
      continue
    }
    ready.delete(written++)
    feed()
    if (!ffmpeg.stdin.write(frame)) await once(ffmpeg.stdin, 'drain')
    if (written % 150 === 0) console.log(`  ${written}/${total} frames`)
  }
  ffmpeg.stdin.end()
  const [code] = await closed
  await Promise.all(workers.map((w) => w.terminate()))
  if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`)
}

async function main() {
  const at = process.argv.find((a) => a.startsWith('--at='))
  if (at) {
    const file = path.join(os.tmpdir(), 'saquin-v2-preview.jpg')
    await contactSheet(await load(), at.slice(5).split(',').map(Number), file)
    return console.log(file)
  }

  fs.writeFileSync(path.join(OUT, 'vo-lines.txt'), voLines())
  fs.writeFileSync(path.join(OUT, 'captions.srt'), srt())
  const speed = pace()
  for (const l of speed) console.log(`  VO ${String(l.start).padStart(2)}s  ${l.words} words  ${l.syllables} syllables  ${l.rate.toFixed(1)}/s`)
  console.log(`vo-lines.txt, captions.srt (${speed.reduce((n, l) => n + l.words, 0)} words)`)
  if (process.argv.includes('--text')) return

  const scenes = await load()
  const cover = blank()
  drawScene(cover, await coverScene(scenes[0].bg), 0)
  await image(cover).jpeg({ quality: 92, mozjpeg: true }).toFile(path.join(OUT, 'cover.jpg'))
  await contactSheet(scenes, STORYBOARD, path.join(OUT, 'storyboard.jpg'))
  console.log('cover.jpg, storyboard.jpg')
  await encode(path.join(OUT, 'saquin-promo-v2-9x16.mp4'))
  console.log(`saquin-promo-v2-9x16.mp4 (${DURATION} s)`)
}

if (isMainThread) {
  main().catch((error) => {
    console.error(error)
    process.exit(1)
  })
} else {
  load().then((scenes) => {
    parentPort.on('message', (n) => {
      const frame = render(scenes, n)
      parentPort.postMessage({ n, frame: frame.buffer }, [frame.buffer])
    })
    parentPort.postMessage({})
  })
}
