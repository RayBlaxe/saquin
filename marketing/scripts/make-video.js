// Builds the silent 9:16 draft video and its poster.
// Run: node marketing/scripts/make-video.js   (FFMPEG=/path/to/ffmpeg to override)
const path = require('node:path')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { MARKETING, C, sharp, measure, textLayer, pill, background, phone, card, logo, ensureDir } = require('./lib')

const W = 1080
const H = 1920
const FPS = 30
const CROSSFADE = 0.35
const OUT = path.join(MARKETING, 'video')
const FFMPEG = process.env.FFMPEG || '/opt/homebrew/bin/ffmpeg'
const MID = W / 2

// Text stays inside y 180-1500 so TikTok/Reels captions and buttons don't cover it.
const at = (y, text, size, extra = {}) => ({ x: MID, y, text, size, weight: 800, anchor: 'middle', tracking: -2, max: 940, ...extra })
const soft = (y, text, size = 42, extra = {}) => at(y, text, size, { weight: 500, fill: C.muted, tracking: 0, ...extra })
const eyebrow = (text) => at(230, text, 36, { weight: 700, fill: C.lime, tracking: 4 })
const title = (lines, y = 350, size = 98) => lines.map((text, i) => at(y + i * Math.round(size * 1.14), text, size))

/** Turns an image into raw RGBA pixels the compositor can move around. */
async function raw(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

/**
 * delay: seconds before the layer starts to appear (null = there from the first frame)
 * rise:  pixels it travels up while fading in
 * drift: pixels per second it keeps floating afterwards
 */
async function layer(image, { x = 0, y = 0, delay = 0, rise = 46, drift = 0 } = {}) {
  return { ...(await raw(image)), x: Math.round(x), y, delay, rise, drift }
}

const words = async (items, options, shapes = '') => layer(await textLayer(W, H, items, shapes), options)
const picture = async (image, y, options) => layer(image.input, { x: (W - image.width) / 2, y, ...options })

const chip = (y, text, extra = {}) => pill({ x: MID, y, text, size: 40, height: 92, padX: 44, anchor: 'middle', ...extra })

const SCENES = [
  {
    seconds: 3.6,
    async layers() {
      const badge = await chip(752, 'Sekali bayar Rp 15.000', { size: 46, height: 100 })
      return [
        await words([eyebrow('PROMO PELUNCURAN'), ...title(['Catatan', 'keuangan rapi,', 'tanpa langganan.'], 380, 108)], { delay: null }),
        await picture(await phone('home', 660), 912, { delay: null, drift: -13 }),
        await words([], { delay: null }, badge.svg),
      ]
    },
  },
  {
    seconds: 4,
    async layers() {
      const top = await card('safeToSpend', 900)
      return [
        await words([eyebrow('ANGGARAN HARIAN'), ...title(['Tahu batas jajan', 'hari ini.'])], { delay: 0.05 }),
        await picture(top, 570, { delay: 0.35, drift: -8 }),
        await picture(await card('todayBudget', 900), 570 + top.height + 30, { delay: 0.8, drift: -8 }),
      ]
    },
  },
  {
    seconds: 4,
    async layers() {
      let shapes = ''
      for (const [i, text] of ['1  Foto struk', '2  Pilih pesanan', '3  Tagih via WhatsApp/email'].entries()) {
        const last = i === 2
        shapes += (await chip(590 + i * 108, text, { fill: last ? C.lime : C.card, color: last ? C.deep : C.white })).svg
      }
      return [
        await words([eyebrow('SPLIT BILL'), ...title(['Patungan?', 'Foto struknya.'])], { delay: 0.05 }),
        await words([], { delay: 0.45 }, shapes),
        await picture(await card('splitSend', 860), 950, { delay: 0.95, drift: -10 }),
      ]
    },
  },
  {
    seconds: 4,
    async layers() {
      return [
        await words([eyebrow('AI ADVISOR'), ...title(['Boros di mana?', 'Tanya aja.'])], { delay: 0.05 }),
        await picture(await card('chat', 860), 580, { delay: 0.4, drift: -10 }),
        await words([soft(1452, 'Plus scan struk jadi transaksi.', 44, { fill: C.white })], { delay: 1.3 }),
      ]
    },
  },
  {
    seconds: 4,
    async layers() {
      const normal = soft(1010, 'Harga normal Rp 25.000', 46)
      const right = MID + (await measure(normal)) / 2
      const left = right - (await measure({ ...normal, text: 'Rp 25.000' }))
      const promo = await chip(1240, 'Promo peluncuran · slot terbatas', { fill: 'none', color: C.lime, stroke: C.lime })
      return [
        await words([at(560, 'Sekali bayar', 96)], { delay: 0.05 }),
        await words([at(810, 'Rp 15.000', 210, { fill: C.lime, tracking: -6, max: 980 })], { delay: 0.35, rise: 70 }),
        await words([normal], { delay: 0.75 }, `<line x1="${left - 4}" y1="994" x2="${right + 4}" y2="994" stroke="${C.pink}" stroke-width="5"/>`),
        await words([at(1140, 'Akses selamanya.', 92)], { delay: 1.1 }),
        await words([], { delay: 1.5 }, promo.svg),
      ]
    },
  },
  {
    seconds: 3.6,
    async layers() {
      const url = await chip(1050, 'saquin.rapikan.id', { size: 66, height: 140, padX: 70 })
      return [
        await picture(await logo(240), 360, { delay: 0.05 }),
        await words([at(730, 'SaquIn', 104), soft(812, 'Saku pintar, catatan rapi.', 46)], { delay: 0.25 }),
        await words([at(970, 'Daftar di', 50, { tracking: 0 })], { delay: 0.55 }),
        await words([], { delay: 0.65 }, url.svg),
        await words([soft(1290, 'Sekali bayar Rp 15.000 · bayar via QRIS', 40), soft(1356, 'Tanpa langganan bulanan.', 40)], { delay: 1 }),
      ]
    },
  },
]

const clamp = (value) => Math.min(1, Math.max(0, value))
const easeOut = (value) => 1 - (1 - clamp(value)) ** 3

/** Alpha-blends a layer onto an RGB frame. Fractional y is interpolated so slow drifts don't stutter. */
function blend(frame, item, y, opacity) {
  const { data, width, height, x } = item
  const top = Math.floor(y)
  const f = y - top
  const stride = width * 4
  for (let row = Math.max(0, -top); row <= height && top + row < H; row++) {
    const lower = row < height ? row * stride : -1
    const upper = row > 0 ? (row - 1) * stride : -1
    let out = ((top + row) * W + x) * 3
    for (let col = 0; col < width * 4; col += 4, out += 3) {
      const a0 = lower < 0 ? 0 : data[lower + col + 3] * (1 - f)
      const a1 = upper < 0 ? 0 : data[upper + col + 3] * f
      const alpha = a0 + a1
      if (alpha === 0) continue
      const mix = (alpha / 255) * opacity
      for (let c = 0; c < 3; c++) {
        const colour = ((a0 ? data[lower + col + c] * a0 : 0) + (a1 ? data[upper + col + c] * a1 : 0)) / alpha
        frame[out + c] += (colour - frame[out + c]) * mix
      }
    }
  }
}

function render(bg, layers, time) {
  const frame = Buffer.from(bg)
  for (const item of layers) {
    const progress = item.delay === null ? 1 : easeOut((time - item.delay) / 0.55)
    if (progress === 0) continue
    const y = item.y + (1 - progress) * item.rise + item.drift * time
    blend(frame, item, y, progress)
  }
  return frame
}

async function main() {
  ensureDir(OUT)
  const bg = await sharp(await background(W, H)).removeAlpha().raw().toBuffer()
  const scenes = []
  let start = 0
  for (const scene of SCENES) {
    scenes.push({ start, seconds: scene.seconds, layers: await scene.layers() })
    start += scene.seconds
  }
  const total = start
  const video = path.join(OUT, 'saquin-promo-9x16.mp4')

  const ffmpeg = spawn(
    FFMPEG,
    ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-an',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-movflags', '+faststart', video],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  )
  const closed = once(ffmpeg, 'close')

  const frames = Math.round(total * FPS)
  for (let n = 0; n < frames; n++) {
    const time = n / FPS
    const index = scenes.findLastIndex((scene) => time >= scene.start - 1e-6)
    const scene = scenes[index]
    const local = time - scene.start
    let frame = render(bg, scene.layers, local)

    // Dissolve from the previous scene's last state.
    if (index > 0 && local < CROSSFADE) {
      const previous = scenes[index - 1]
      const from = render(bg, previous.layers, previous.seconds + local)
      const t = local / CROSSFADE
      for (let i = 0; i < frame.length; i++) frame[i] = from[i] + (frame[i] - from[i]) * t
    }

    if (n === 0) {
      await sharp(frame, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 92, mozjpeg: true }).toFile(path.join(OUT, 'poster.jpg'))
    }
    if (!ffmpeg.stdin.write(frame)) await once(ffmpeg.stdin, 'drain')
  }
  ffmpeg.stdin.end()

  const [code] = await closed
  if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`)
  console.log(`video/saquin-promo-9x16.mp4 (${total.toFixed(1)} s, ${frames} frames)`)
  console.log('video/poster.jpg')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
