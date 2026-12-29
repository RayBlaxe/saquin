// Renders the v3 Shorts promo.
//   node marketing/video-v3/scripts/make-video-v3.js                 everything
//   node marketing/video-v3/scripts/make-video-v3.js --at=1.2,4.8    contact sheet of those seconds, in the temp folder
//   node marketing/video-v3/scripts/make-video-v3.js --audio         only remix sound onto the existing silent render
//   node marketing/video-v3/scripts/make-video-v3.js --stills        only cover.jpg and storyboard.jpg
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { once } = require('node:events')
const { spawn, execFileSync } = require('node:child_process')
const { Worker, isMainThread, parentPort } = require('node:worker_threads')
const { W, H, FPS, C } = require('./theme')
const { sharp, svg, draw } = require('./engine')
const { DURATION } = require('./timeline')
const { camera, rolling: roller, trail, koinRoll, background, grain } = require('./world')
const { film, rolling, cover } = require('./scenes')
const { mix } = require('./sound')

const OUT = path.join(__dirname, '..')
const WORK = path.join(os.tmpdir(), 'saquin-v3')
const FFMPEG = process.env.FFMPEG || '/opt/homebrew/bin/ffmpeg'
const SILENT = path.join(OUT, 'saquin-promo-v3-9x16-silent.mp4')
const FINAL = path.join(OUT, 'saquin-promo-v3-9x16.mp4')
const STORYBOARD = [2.5, 5.6, 6.13, 7.4, 10.8, 15.72, 17.6, 19.6, 22.6, 24.6, 27.2, 31.8]

const load = async () => ({ items: await film(), sprites: await rolling() })
const blank = () => Buffer.alloc(W * H * 3)

/** Everything visible at time t, back to front. */
function poses({ items, sprites }, t) {
  const cam = camera(t)
  const list = [...trail(sprites, t, cam), ...koinRoll(sprites, t)]
  for (const item of items) list.push(item(t))
  return { cam, list }
}

function picture(world, t) {
  const frame = blank()
  const { cam, list } = poses(world, t)
  background(frame, cam)
  for (const p of list) if (p) draw(frame, p.sp, p, cam)
  return frame
}

const SHUTTER = 0.5 // 180 degrees

/** Largest on-screen distance anything covers while the shutter is open. Decides how much blur a frame needs. */
function travelled(world, t) {
  const a = camera(t)
  const b = camera(t + SHUTTER / FPS)
  let most = Math.abs(a.cy - b.cy)
  const k = roller(t)
  const l = roller(t + SHUTTER / FPS)
  if (k && l) most = Math.max(most, Math.hypot(k.x - l.x, k.y - a.cy - (l.y - b.cy)), Math.abs(k.r - l.r) * 78)
  for (const item of world.items) {
    const p = item(t)
    const q = item(t + SHUTTER / FPS)
    if (!p || !q || p.o < 0.05 || q.o < 0.05) continue
    if (Math.abs((p.y - a.cy) * a.z) > H / 2 + p.sp.h * p.s && Math.abs((q.y - b.cy) * b.z) > H / 2 + q.sp.h * q.s) continue
    const move = Math.hypot((p.x - q.x), (p.y - a.cy) - (q.y - b.cy)) + (Math.abs(p.s * p.sx - q.s * q.sx) * p.sp.w) / 2 + (Math.abs(p.s * p.sy - q.s * q.sy) * p.sp.h) / 2
    if (move < 900) most = Math.max(most, move)
  }
  return most
}

function render(world, n) {
  const t = n / FPS
  const samples = Math.min(32, Math.max(1, Math.ceil(travelled(world, t) / 4)))
  let frame
  if (samples < 2) frame = picture(world, t)
  else {
    const sum = new Uint16Array(W * H * 3)
    for (let k = 0; k < samples; k++) {
      const sub = picture(world, t + ((k / (samples - 1) - 0.5) * SHUTTER) / FPS)
      for (let i = 0; i < sum.length; i++) sum[i] += sub[i]
    }
    frame = blank()
    for (let i = 0; i < sum.length; i++) frame[i] = sum[i] / samples
  }
  grain(frame, n)
  return frame
}

const image = (frame) => sharp(frame, { raw: { width: W, height: H, channels: 3 } })

async function sheet(world, times, file, { columns = Math.min(6, Math.ceil(times.length / 2)), w = 324 } = {}) {
  const h = Math.round((w * 16) / 9)
  const gap = 12
  const tiles = []
  for (const [i, t] of times.entries()) {
    const label = svg(w, h, `<rect x="8" y="${h - 40}" width="84" height="32" rx="8" fill="${C.deep}"/><text x="50" y="${h - 17}" font-family="Menlo, monospace" font-size="20" text-anchor="middle" fill="${C.lime}">${t.toFixed(1)}s</text>`)
    const input = await sharp(await image(render(world, Math.round(t * FPS))).resize(w, h).png().toBuffer()).composite([{ input: label }]).png().toBuffer()
    tiles.push({ input, left: gap + (i % columns) * (w + gap), top: gap + Math.floor(i / columns) * (h + gap) })
  }
  await sharp({ create: { width: gap + columns * (w + gap), height: gap + Math.ceil(times.length / columns) * (h + gap), channels: 3, background: '#FFFFFF' } })
    .composite(tiles).jpeg({ quality: 90 }).toFile(file)
}

async function encode(file) {
  const total = Math.round(DURATION * FPS)
  const ffmpeg = spawn(
    FFMPEG,
    ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-maxrate', '3300k', '-bufsize', '6600k', '-g', '120', '-aq-mode', '3',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-an', '-movflags', '+faststart', file],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  )
  const closed = once(ffmpeg, 'close')

  // Workers pull frame numbers; frames are written in order with a bounded look-ahead.
  const count = Math.max(1, Math.min(8, os.availableParallelism() - 1))
  const ready = new Map()
  const idle = []
  let next = 0
  let written = 0
  let wake = () => {}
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
    if (written % 120 === 0) console.log(`  ${written}/${total} frames`)
  }
  ffmpeg.stdin.end()
  const [code] = await closed
  await Promise.all(workers.map((w) => w.terminate()))
  if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`)
}

/** Lays the mix under the picture. The video stream is copied, so both deliverables are frame-identical. */
function finish() {
  const wav = mix({ out: OUT, work: WORK, ffmpeg: FFMPEG })
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', SILENT, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-t', String(DURATION), '-movflags', '+faststart', FINAL])
  console.log(path.basename(FINAL))
}

async function stills(world) {
  const frame = blank()
  const cam = { cx: W / 2, cy: H / 2, z: 1 }
  background(frame, cam)
  for (const p of trail(world.sprites, 0, cam)) draw(frame, p.sp, p, cam)
  for (const item of await cover()) draw(frame, item(0).sp, item(0), cam)
  grain(frame, 0)
  await image(frame).jpeg({ quality: 92, mozjpeg: true }).toFile(path.join(OUT, 'cover.jpg'))
  await sheet(world, STORYBOARD, path.join(OUT, 'storyboard.jpg'), { columns: 6 })
  console.log('cover.jpg, storyboard.jpg')
}

async function main() {
  fs.mkdirSync(WORK, { recursive: true })
  const at = process.argv.find((a) => a.startsWith('--at='))
  if (at) {
    const file = path.join(WORK, 'sheet.jpg')
    const columns = Number(process.argv.find((a) => a.startsWith('--cols='))?.slice(7)) || undefined
    await sheet(await load(), at.slice(5).split(',').map(Number), file, { columns, w: 380 })
    return console.log(file)
  }
  if (process.argv.includes('--audio')) return finish()
  await stills(await load())
  if (process.argv.includes('--stills')) return
  await encode(SILENT)
  console.log(path.basename(SILENT))
  finish()
}

if (isMainThread) {
  main().catch((error) => {
    console.error(error)
    process.exit(1)
  })
} else {
  load().then((world) => {
    parentPort.on('message', (n) => {
      const frame = render(world, n)
      parentPort.postMessage({ n, frame: frame.buffer }, [frame.buffer])
    })
    parentPort.postMessage({})
  })
}
