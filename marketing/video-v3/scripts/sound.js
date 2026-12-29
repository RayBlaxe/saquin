// Original SFX, synthesised here (no samples, no music), mixed under the voice-over.
// Every cue is pinned to a moment in timeline.js and says what is happening on screen.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { clamp } = require('./theme')
const { DURATION, VO_START, SAY, TRAVEL, HIT } = require('./timeline')

const SR = 48000
const VO_LUFS = -14
const UNDER = 12 // SFX sit this many dB below the voice

const noise = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2147483648 - 1
}

const make = (seconds, fn) => Float32Array.from({ length: Math.round(seconds * SR) }, (_, i) => fn(i / SR, i))

/** Air moving past: band-passed noise that opens and closes with the camera move. */
function air(seconds, seed, low = 260, high = 900) {
  const n = noise(seed)
  let a = 0
  let b = 0
  return make(seconds, (t) => {
    const u = t / seconds
    const bell = Math.sin(Math.PI * Math.min(1, u * 1.08)) ** 2
    const f = (2 * Math.PI * (low + (high - low) * bell)) / SR
    a += f * (n() - a)
    b += f * 0.25 * (a - b)
    return (a - b) * bell * 1.9
  })
}

const click = (seed, tone = 2400, decay = 260) => {
  const n = noise(seed)
  return make(0.05, (t) => (n() * 0.7 + Math.sin(2 * Math.PI * tone * t) * 0.3) * Math.exp(-decay * t))
}
/** Wooden / card tap: a short, low, damped knock. */
const tap = (f = 190, seconds = 0.14) => make(seconds, (t) => Math.sin(2 * Math.PI * f * t * (1 - t * 0.9)) * Math.exp(-34 * t) * clamp(t * 1500))
/** Weight landing. */
const thud = (f = 62, seconds = 0.5) => {
  const n = noise(77)
  return make(seconds, (t) => (Math.sin(2 * Math.PI * (f * t + 5 * (1 - Math.exp(-22 * t)))) * Math.exp(-9 * t) + n() * 0.16 * Math.exp(-70 * t)) * clamp(t * 900))
}
/** Spoon on a bowl, coin on a table: inharmonic partials, like a real object. */
const ring = (f, seconds = 0.8) =>
  make(seconds, (t) => [[1, 1, 6], [2.76, 0.42, 9], [5.4, 0.2, 14]].reduce((v, [k, a, d]) => v + a * Math.sin(2 * Math.PI * f * k * t) * Math.exp(-d * t), 0) * 0.6 * clamp(t * 2000))
/** Paper tearing: gritty noise in a short burst. */
const tear = (seconds = 0.3) => {
  const n = noise(31)
  let last = 0
  return make(seconds, (t, i) => {
    const x = n()
    const y = x - last
    last = x
    const grit = 0.45 + 0.55 * Math.abs(Math.sin(i * 0.013) * Math.sin(i * 0.0047))
    return y * 0.5 * grit * Math.sin(Math.PI * (t / seconds)) ** 0.6
  })
}
/** Marker across paper. */
const swipe = (seconds, seed) => {
  const n = noise(seed)
  let a = 0
  return make(seconds, (t) => {
    a += 0.42 * (n() - a)
    return a * Math.sin(Math.PI * (t / seconds)) * 0.8
  })
}

function cues() {
  const list = []
  const add = (at, sample, gain, action) => list.push({ at, sample, gain, action })
  // One soft breath of air per camera move. Same sound every time: it belongs to the camera, not to a scene.
  for (const [i, m] of TRAVEL.entries()) add(m.from - 0.04, air(m.end - m.from + 0.12, 11 + i), 0.5, `camera travels to ${m.to}`)
  for (const [i, t] of [0.32, 0.56, 0.8, 1.02].entries()) add(t, tap(300 - (i % 2) * 40, 0.09), 0.16, 'Koin tiptoes')
  add(1.66, air(0.55, 5, 400, 1500), 0.42, 'Koin bolts')
  add(SAY.bilang - 0.06, thud(84, 0.3), 0.6, 'B drops into the gap')
  add(4.42, air(0.5, 6, 200, 700), 0.32, 'icon opens into the app')
  for (let i = 0; i < 4; i++) add(4.82 + i * 0.107, click(40 + i, 1500, 330), 0.3 - i * 0.03, 'dashboard card lands')
  add(HIT.flash - 0.05, click(3, 3100, 200), 0.95, 'shutter opens')
  add(HIT.flash + 0.03, click(4, 1900, 150), 0.8, 'shutter closes')
  add(SAY.cakep - 0.02, tap(240), 0.45, 'total lands on the receipt')
  add(SAY.pecah - 0.03, tear(0.32), 0.42, 'receipt comes apart')
  for (let i = 0; i < 3; i++) add(SAY.pecah + 0.46 + i * 0.09, click(50 + i, 1300, 300), 0.34 - i * 0.04, 'share turns over')
  add(SAY.bukan + 0.24, tap(170), 0.4, 'shares close up')
  add(12.6, tap(330, 0.1), 0.34, 'question sent')
  add(SAY.angka + 0.46, thud(96, 0.3), 0.42, '38% settles')
  add(SAY.omelan + 0.19, swipe(0.24, 21), 0.6, 'marker through OMELAN')
  for (let i = 0; i < 3; i++) add(SAY.batas - 0.08 + i * 0.15, tap(200 + i * 44), 0.42, 'budget segment lands')
  add(HIT.jebol - 0.03, thud(52, 0.6), 1, 'budget bursts')
  for (let i = 0; i < 19; i += 2) add(20.36 + 0.6 * (i / 18) ** 0.72, click(60 + (i % 4), 1700 + (i % 4) * 120, 340), 0.3 - i * 0.008, 'logos dealt')
  add(SAY.satu - 0.14, air(0.62, 9, 300, 1200), 0.45, 'logos go into the pocket')
  add(22.28, tap(150, 0.2), 0.55, 'pocket swallows, Koin pops up')
  add(SAY.tukang + 0.36, ring(1480), 0.3, 'ting on the bowl')
  add(25.9, swipe(0.24, 22), 0.55, 'marker through Rp 25.000')
  add(HIT.price - 0.03, thud(56, 0.7), 1, 'price lands')
  add(HIT.price + 0.05, ring(1175, 1), 0.16, 'coin on the table')
  for (let i = 0; i < 8; i++) add(28.75 + i * 0.235, tap(280 - (i % 2) * 40, 0.09), 0.17, 'Koin walks home')
  add(SAY.pamit - 0.04, thud(78, 0.4), 0.55, 'PAMIT lands')
  return list
}

function wav(file, samples) {
  const data = Buffer.alloc(44 + samples.length * 2)
  data.write('RIFF', 0)
  data.writeUInt32LE(36 + samples.length * 2, 4)
  data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(1, 22)
  data.writeUInt32LE(SR, 24)
  data.writeUInt32LE(SR * 2, 28)
  data.writeUInt16LE(2, 32)
  data.writeUInt16LE(16, 34)
  data.write('data', 36)
  data.writeUInt32LE(samples.length * 2, 40)
  for (let i = 0; i < samples.length; i++) data.writeInt16LE(Math.round(clamp(samples[i], -1, 1) * 32767), 44 + i * 2)
  fs.writeFileSync(file, data)
}

/** Builds the SFX stem, then VO + stem, normalised. Returns the path of the final WAV. */
function mix({ out, work, ffmpeg }) {
  const bus = new Float32Array(DURATION * SR)
  for (const { at, sample, gain } of cues()) {
    const start = Math.round(at * SR)
    for (let i = 0; i < sample.length && start + i < bus.length; i++) if (start + i >= 0) bus[start + i] += sample[i] * gain * 0.8
  }
  const stem = path.join(work, 'sfx.wav')
  wav(stem, bus)

  const measure = (args, filter) => {
    const log = require('node:child_process').spawnSync(ffmpeg, ['-hide_banner', '-nostats', ...args, '-filter_complex', filter, '-f', 'null', '-'], { encoding: 'utf8' }).stderr
    return JSON.parse(log.slice(log.lastIndexOf('{'), log.lastIndexOf('}') + 1))
  }
  const files = VO_START.flatMap((_, i) => ['-i', path.join(out, 'vo', `${i + 1}.wav`)])
  const delays = VO_START.map((s, i) => `[${i}]adelay=${Math.round(s * 1000)}:all=1[v${i}]`).join(';')
  const voice = `${delays};${VO_START.map((_, i) => `[v${i}]`).join('')}amix=inputs=9:normalize=0,apad,atrim=0:${DURATION}`

  // Stem level: loudness of the SFX against the loudness of the voice, measured, not guessed.
  const vo = Number(measure(files, `${voice},loudnorm=print_format=json`).input_i)
  const fx = Number(measure(['-i', stem], 'loudnorm=print_format=json').input_i)
  const gain = vo - UNDER - fx
  const both = `${voice}[vo];[9]volume=${gain.toFixed(2)}dB[fx];[vo][fx]amix=inputs=2:normalize=0`
  const target = `loudnorm=I=${VO_LUFS}:TP=-1.9:LRA=11`
  const inputs = [...files, '-i', stem]
  const m = measure(inputs, `${both},${target}:print_format=json`)
  const final = path.join(work, 'mix.wav')
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex',
    `${both},${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset},aresample=${SR},atrim=0:${DURATION}[a]`,
    '-map', '[a]', '-ac', '1', '-c:a', 'pcm_s16le', final])
  console.log(`  voice ${vo} LUFS, sfx stem ${fx} LUFS -> ${gain.toFixed(1)} dB (${UNDER} dB under the voice)`)
  return final
}

module.exports = { mix, cues }
