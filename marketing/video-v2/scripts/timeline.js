// Single source of truth for the voice-over: vo-lines.txt, captions.srt and the
// scene timing in make-video-v2.js all follow these numbers (seconds).
// Every boundary sits on a whole second, so any 120 BPM track lands on the cuts.

const DURATION = 32

// `tts` is only set where the spelling a TTS voice needs differs from the subtitle.
// `cues` split a line into subtitle chunks: [start, end, text].
const VO = [
  {
    start: 0, end: 3,
    text: 'Uangmu nggak hilang. Cuma pergi nggak bilang.',
    cues: [[0.1, 1.35, 'Uangmu nggak hilang.'], [1.45, 2.9, 'Cuma pergi nggak bilang.']],
  },
  {
    start: 3, end: 6,
    text: 'Kenalin, SaquIn. Sekarang uangmu wajib lapor.',
    tts: 'Kenalin, Sakuin. Sekarang uangmu wajib lapor.',
    cues: [[3.1, 4.15, 'Kenalin, SaquIn.'], [4.25, 5.9, 'Sekarang uangmu wajib lapor.']],
  },
  {
    start: 6, end: 9,
    text: 'Struk lecek? Jepret. Catatannya cakep.',
    cues: [[6.1, 7.0, 'Struk lecek?'], [7.1, 7.6, 'Jepret.'], [7.65, 8.9, 'Catatannya cakep.']],
  },
  {
    start: 9, end: 12,
    text: 'Split bill: yang pecah tagihannya, bukan temenannya.',
    cues: [[9.1, 10.75, 'Split bill: yang pecah tagihannya,'], [10.8, 11.9, 'bukan temenannya.']],
  },
  {
    start: 12, end: 16,
    text: 'Boros di mana? Tanya AI. Dijawab angka, bukan omelan.',
    tts: 'Boros di mana? Tanya A I. Dijawab angka, bukan omelan.',
    cues: [[12.1, 13.75, 'Boros di mana? Tanya AI.'], [13.9, 15.9, 'Dijawab angka, bukan omelan.']],
  },
  {
    start: 16, end: 20,
    text: 'Tiap hari, ada batas aman. Jajan boleh, jebol jangan.',
    cues: [[16.1, 17.8, 'Tiap hari, ada batas aman.'], [17.95, 19.9, 'Jajan boleh, jebol jangan.']],
  },
  {
    start: 20, end: 23,
    text: 'Enam puluh lebih bank dan e-wallet, satu saku.',
    tts: 'Enam puluh lebih bank dan i-wolet, satu saku.',
    cues: [[20.1, 21.85, '60+ bank dan e-wallet,'], [21.95, 22.9, 'satu saku.']],
  },
  {
    start: 23, end: 28,
    text: 'Langganan cukup sama tukang bakso. Ini sekali bayar: lima belas ribu, selamanya.',
    cues: [
      [23.1, 25.2, 'Langganan cukup sama tukang bakso.'],
      [25.35, 27.15, 'Ini sekali bayar: Rp 15.000,'],
      [27.2, 27.95, 'selamanya.'],
    ],
  },
  {
    start: 28, end: 32,
    text: 'SaquIn sekarang. Biar uangmu, kalau pergi, pamit.',
    tts: 'Sakuin sekarang. Biar uangmu, kalau pergi, pamit.',
    cues: [[28.1, 29.15, 'SaquIn sekarang.'], [29.25, 31.4, 'Biar uangmu, kalau pergi, pamit.']],
  },
]

const pad = (n, size = 2) => String(n).padStart(size, '0')

const mmss = (s) => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`

const srtTime = (s) => {
  const ms = Math.round(s * 1000)
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`
}

const voLines = () => VO.map((l) => `[${mmss(l.start)}-${mmss(l.end)}] ${l.tts ?? l.text}`).join('\n') + '\n'

const srt = () =>
  VO.flatMap((l) => l.cues)
    .map(([from, to, text], i) => `${i + 1}\n${srtTime(from)} --> ${srtTime(to)}\n${text}\n`)
    .join('\n')

/** Words and a vowel-group syllable estimate, to keep each line speakable in its slot. */
function pace() {
  return VO.map((l) => {
    const spoken = (l.tts ?? l.text).toLowerCase()
    // Indonesian: every vowel is a syllable except the diphthongs ai/au/oi closing a syllable.
    const syllables = (spoken.replace(/(ai|au|oi)(?![a-z])/g, 'a').match(/[aeiou]/g) ?? []).length
    return { start: l.start, words: l.text.split(/\s+/).length, syllables, rate: syllables / (l.end - l.start - 0.2) }
  })
}

module.exports = { DURATION, VO, voLines, srt, pace }
