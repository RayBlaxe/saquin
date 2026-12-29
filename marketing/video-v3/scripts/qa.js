// Checks the finished files, not the generator.
//   node marketing/video-v3/scripts/qa.js                    specs, loudness, motion compared with v2
//   node marketing/video-v3/scripts/qa.js --frames=33,65     those frames, decoded from the mp4, in the temp folder
const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { sharp, svg } = require('./engine')

const BIN = process.env.FFMPEG ? path.dirname(process.env.FFMPEG) : '/opt/homebrew/bin'
const DIR = path.join(__dirname, '..')
const WORK = path.join(require('node:os').tmpdir(), 'saquin-v3')
const FINAL = path.join(DIR, 'saquin-promo-v3-9x16.mp4')
const SILENT = path.join(DIR, 'saquin-promo-v3-9x16-silent.mp4')
const V2 = path.join(DIR, '..', 'video-v2', 'saquin-promo-v2-9x16.mp4')
const run = (bin, args, encoding = 'utf8') => spawnSync(path.join(BIN, bin), args, { encoding, maxBuffer: 1 << 30 })

async function frames(list, columns) {
  const w = 380
  const h = 676
  const tiles = []
  for (const [i, n] of list.entries()) {
    const { stdout } = run('ffmpeg', ['-v', 'error', '-i', FINAL, '-vf', `select=eq(n\\,${n})`, '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], 'buffer')
    if (list.length === 1) fs.writeFileSync(path.join(WORK, 'qa-full.png'), stdout)
    const label = svg(w, h, `<rect x="8" y="${h - 40}" width="150" height="32" rx="8" fill="#0C2126"/><text x="83" y="${h - 17}" font-family="Menlo" font-size="18" text-anchor="middle" fill="#CCFF00">f${n} ${(n / 30).toFixed(2)}s</text>`)
    const input = await sharp(await sharp(stdout).resize(w, h).png().toBuffer()).composite([{ input: label }]).png().toBuffer()
    tiles.push({ input, left: 10 + (i % columns) * (w + 10), top: 10 + Math.floor(i / columns) * (h + 10) })
  }
  const file = path.join(WORK, 'qa.jpg')
  await sharp({ create: { width: 10 + columns * (w + 10), height: 10 + Math.ceil(list.length / columns) * (h + 10), channels: 3, background: '#FFFFFF' } }).composite(tiles).jpeg({ quality: 90 }).toFile(file)
  console.log(file)
}

/** Frame-to-frame change on a small grey copy: how much of the film is moving, and how often it rests. */
function motion(file) {
  const w = 108
  const h = 192
  const { stdout } = run('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${w}:${h}:flags=area,format=gray`, '-f', 'rawvideo', '-'], 'buffer')
  const size = w * h
  const diff = []
  for (let f = 1; f < stdout.length / size; f++) {
    let sum = 0
    for (let i = 0; i < size; i++) sum += Math.abs(stdout[f * size + i] - stdout[(f - 1) * size + i])
    diff.push(sum / size)
  }
  const share = (test) => `${Math.round((100 * diff.filter(test).length) / diff.length)}%`
  // Bursts: separate runs of frames with a big change. Each one asks the eye to find its place again.
  let bursts = 0
  for (let i = 0; i < diff.length; i++) if (diff[i] > 8 && !(diff[i - 1] > 8)) bursts++
  // Rests: at least a third of a second in which practically nothing moves.
  const rests = []
  for (let i = 0, from = -1; i <= diff.length; i++) {
    if (diff[i] < 0.22) from = from < 0 ? i : from
    else {
      if (from >= 0 && i - from >= 10) rests.push(`${(from / 30).toFixed(1)}s x${i - from}`)
      from = -1
    }
  }
  return { frames: diff.length + 1, rests: rests.join(', '), mean: (diff.reduce((a, b) => a + b) / diff.length).toFixed(2), calm: share((d) => d < 1), busy: share((d) => d > 8), bursts }
}

async function main() {
  fs.mkdirSync(WORK, { recursive: true })
  const pick = process.argv.find((a) => a.startsWith('--frames='))
  if (pick) return frames(pick.slice(9).split(',').map(Number), Number(process.argv.find((a) => a.startsWith('--cols='))?.slice(7)) || 6)
  for (const file of [FINAL, SILENT]) {
    console.log(path.basename(file), (fs.statSync(file).size / 1e6).toFixed(2), 'MB')
    console.log(run('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'format=duration:stream=codec_name,profile,width,height,r_frame_rate,pix_fmt,color_space,nb_read_frames,duration,sample_rate,channels', '-of', 'compact=p=0', file]).stdout.trim())
    const head = fs.readFileSync(file).subarray(0, 1 << 16)
    console.log('faststart:', head.includes('moov'))
  }
  const hash = (f) => run('ffmpeg', ['-v', 'error', '-i', f, '-map', '0:v', '-f', 'md5', '-']).stdout.trim()
  console.log('picture identical in both files:', hash(FINAL) === hash(SILENT))
  const log = run('ffmpeg', ['-hide_banner', '-nostats', '-i', FINAL, '-map', '0:a', '-af', 'volumedetect,ebur128=peak=true', '-f', 'null', '-']).stderr
  console.log((log.match(/(mean_volume|max_volume): .*|^\s+(I|LRA|Peak): .*/gm) ?? []).map((s) => s.trim()).join(' | '))
  console.log('motion v2', motion(V2))
  console.log('motion v3', motion(FINAL))
}

main()
