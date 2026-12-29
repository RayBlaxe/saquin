// Every time in the film, in seconds. Picture, camera and SFX all read from here.

const DURATION = 32

// Where each voice-over file starts (unchanged from v2).
const VO_START = [0.1, 3.1, 6.1, 9.1, 12.1, 16.1, 20.1, 23.1, 28.1]

// Word onsets MEASURED from the loudness envelope of vo/1..9.wav, not estimated from syllables.
const SAY = {
  uangmu: 0.1, hilang: 0.72, cuma: 1.34, pergi: 1.62, bilang: 2.18,
  kenalin: 3.1, saquin: 3.78, sekarang: 4.5, uangmu2: 4.92, wajib: 5.28, lapor: 5.54,
  struk: 6.16, lecek: 6.38, jepret: 7.0, catatannya: 7.56, cakep: 8.3,
  split: 9.22, yang: 9.86, pecah: 10.04, tagihannya: 10.3, bukan: 11.08, temenannya: 11.38,
  boros: 12.1, dimana: 12.42, tanya: 13.16, ai: 13.54, dijawab: 13.94, angka: 14.34, bukan2: 14.94, omelan: 15.38,
  tiap: 16.1, hari: 16.26, ada: 16.86, batas: 17.1, aman: 17.5, jajan: 18.14, boleh: 18.36, jebol: 19.06, jangan: 19.38,
  enam: 20.1, bank: 20.85, ewallet: 21.1, satu: 21.8, saku: 22.2,
  langganan: 23.1, cukup: 23.54, sama: 23.84, tukang: 24.14, bakso: 24.36,
  ini: 24.98, sekali: 25.38, bayar: 25.62, limabelas: 26.22, selamanya: 27.32,
  saquin2: 28.16, sekarang2: 28.5, biar: 29.4, uangmu3: 29.74, kalau: 30.4, pergi2: 30.66, pamit: 31.28,
}

// The stations of the world, top to bottom. `step` is the distance from the previous station.
// The next title is invisible until it is spoken, so most stations can sit closer than one screen.
const STATIONS = [
  { name: 'hook', step: 0 },
  { name: 'lapor', step: 1500 },
  { name: 'scan', step: 1920 },
  { name: 'split', step: 1500 },
  { name: 'advisor', step: 1500 },
  { name: 'aman', step: 1500 },
  { name: 'jebol', step: 1500 },
  { name: 'bank', step: 1500 },
  { name: 'bakso', step: 2020 }, // the lime band has to clear the screen on both sides
  { name: 'harga', step: 2020 },
  { name: 'pamit', step: 1500 },
]
let y = 0
for (const s of STATIONS) s.y = y += s.step
const Y = Object.fromEntries(STATIONS.map((s) => [s.name, s.y]))

// The only scene change in the film: the camera travels down to the next station.
// Each move sits in a breath of the voice-over.
const TRAVEL = [
  { to: 'lapor', from: 2.6, end: 3.3 },
  { to: 'scan', from: 5.84, end: 6.52 },
  { to: 'split', from: 8.62, end: 9.3 },
  { to: 'advisor', from: 11.78, end: 12.46 },
  { to: 'aman', from: 15.76, end: 16.42 },
  { to: 'jebol', from: 17.8, end: 18.42 },
  { to: 'bank', from: 19.76, end: 20.42 },
  { to: 'bakso', from: 22.66, end: 23.38 },
  { to: 'harga', from: 24.68, end: 25.36 },
  { to: 'pamit', from: 27.82, end: 28.5 },
]

// The three full-frame hits of the film (R4 allows three).
// Placed between two frames (n + 0.5), so a colour or sprite swap never lands inside an open shutter.
const HIT = { flash: 214.5 / 30, jebol: 573.5 / 30, price: 26.24 }

module.exports = { DURATION, VO_START, SAY, STATIONS, Y, TRAVEL, HIT }
