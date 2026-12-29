// The motion spine: one tall world, one camera that only travels down it, one trail, one coin rolling ahead.
const { W, H, C, clamp, bezier, EASE } = require('./theme')
const { Y, STATIONS, TRAVEL, HIT } = require('./timeline')
const { ramp } = require('./engine')

const MID = W / 2

// ---------- camera -------------------------------------------------------

// How far each hold creeps in. The price does not creep: that hold is completely still.
const CREEP = { hook: 0.02, lapor: 0.02, scan: 0.022, split: 0.02, advisor: 0.03, aman: 0.022, jebol: 0.02, bank: 0.018, bakso: 0.025, harga: 0, pamit: 0 }

/** World point the camera looks at, plus zoom. */
function camera(t) {
  const next = TRAVEL.findIndex((m) => t < m.end)
  const k = next < 0 ? TRAVEL.length : next // station we are at, or leaving
  const here = STATIONS[k]
  const since = k ? TRAVEL[k - 1].end : 0
  const move = TRAVEL[k]
  const until = move ? move.from : 32
  let cy = here.y + H / 2
  let z = 1 + CREEP[here.name] * EASE.breath(clamp((t - since) / (until - since)))
  if (move && t > move.from) {
    const p = EASE.camera((t - move.from) / (move.end - move.from))
    cy += (Y[move.to] - here.y) * p
    z += (1 - z) * p
    z *= 1 - 0.055 * Math.sin(Math.PI * p) // lifts a little to travel, then lands
  }
  z *= 1 + 0.05 * (1 - EASE.enter(clamp(t / 0.6)))
  z *= 1 + 0.035 * (t >= HIT.price ? 1 - EASE.enter(clamp((t - HIT.price) / 0.35)) : 0)
  // The only shake in the film: one damped knock when the budget bursts.
  const age = t - HIT.jebol
  if (age > 0 && age < 0.4) cy += 15 * Math.exp(-10 * age) * Math.sin(age * 46)
  return { cx: MID, cy, z }
}

// ---------- trail --------------------------------------------------------

const GROUND = 1330 // hook: screen y of the floor Koin tiptoes on
const HOME = 1130 // finale: the floor he says goodbye on

// Waypoints with vertical tangents. The hook starts and the finale ends on a horizontal floor.
const POINTS = [
  [1000, GROUND + 190],
  [540, Y.lapor + 950], [205, Y.lapor + 1190], [205, Y.lapor + 1480],
  [96, Y.scan + 340], [540, Y.scan + 960], [540, Y.scan + 1330],
  [984, Y.split + 340], [540, Y.split + 960], [540, Y.split + 1300],
  [96, Y.advisor + 340], [900, Y.advisor + 880], [972, Y.advisor + 1190], [972, Y.advisor + 1420],
  [984, Y.aman + 340], [500, Y.aman + 880], [500, Y.aman + 1400],
  [96, Y.jebol + 340], [540, Y.jebol + 1000], [540, Y.jebol + 1330],
  [984, Y.bank + 340], [540, Y.bank + 1040], [540, Y.bank + 1600],
  [96, Y.bakso + 420], [540, Y.bakso + 1150], [540, Y.bakso + 1600],
  [984, Y.harga + 340], [984, Y.harga + 1250],
  [96, Y.pamit + 420], [96, Y.pamit + HOME - 180],
]

const PATH = [] // { x, y, s }
{
  let s = 0
  const push = (x, y) => {
    const last = PATH[PATH.length - 1]
    if (last) s += Math.hypot(x - last.x, y - last.y)
    PATH.push({ x, y, s })
  }
  const cubic = (a, b, c, d) => {
    for (let i = 1; i <= 80; i++) {
      const u = i / 80
      const v = 1 - u
      push(
        a[0] * v ** 3 + 3 * b[0] * u * v * v + 3 * c[0] * u * u * v + d[0] * u ** 3,
        a[1] * v ** 3 + 3 * b[1] * u * v * v + 3 * c[1] * u * u * v + d[1] * u ** 3
      )
    }
  }
  push(-80, GROUND)
  for (let x = -60; x <= 810; x += 10) push(x, GROUND)
  cubic([810, GROUND], [915, GROUND], [1000, GROUND + 85], POINTS[0])
  for (let i = 1; i < POINTS.length; i++) {
    const [ax, ay] = POINTS[i - 1]
    const [bx, by] = POINTS[i]
    const m = (by - ay) * 0.5
    cubic([ax, ay], [ax, ay + m], [bx, by - m], [bx, by])
  }
  const [lx, ly] = POINTS[POINTS.length - 1]
  const floor = Y.pamit + HOME
  cubic([lx, ly], [lx, ly + 100], [lx + 80, floor], [lx + 180, floor])
  for (let x = lx + 190; x <= W + 80; x += 10) push(x, floor)
}
const TOTAL = PATH[PATH.length - 1].s

/** Binary search on any monotonic field of the path, with interpolation. */
function find(field, value) {
  let lo = 0
  let hi = PATH.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (PATH[m][field] <= value) lo = m
    else hi = m
  }
  const a = PATH[lo]
  const b = PATH[hi]
  const span = b[field] - a[field]
  const u = span ? clamp((value - a[field]) / span) : 0
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, s: a.s + (b.s - a.s) * u }
}
const onPath = (s) => find('s', clamp(s, 0, TOTAL))
const atY = (y) => find('y', y).s

/** Faint footprints through the whole world, plus a lit stretch right behind the coin. */
function trail(sprites, t, cam) {
  const out = []
  const top = cam.cy - H / 2 / cam.z - 40
  const bottom = cam.cy + H / 2 / cam.z + 40
  const GAP = 40
  let s = 0
  if (top > GROUND) s = Math.ceil(atY(top) / GAP) * GAP
  for (; s < TOTAL; s += GAP) {
    const p = onPath(s)
    if (p.y > bottom) break
    const near = STATIONS.reduce((m, k) => Math.max(m, 1 - clamp((Math.abs(p.y - k.y - 420) - 260) / 160)), 0)
    const onLime = p.y > LIME[0] + 60 && p.y < LIME[1] + 20
    out.push({ sp: onLime ? sprites.darkDot : sprites.dot, x: p.x, y: p.y, s: 1, sx: 1, sy: 1, r: 0, o: (onLime ? 0.16 : 0.2) * (1 - 0.72 * near), clip: null })
  }
  const roll = rolling(t)
  if (roll) {
    const tail = rolling(t - 0.2) ?? roll
    const from = Math.max(tail.start, tail.s)
    const n = Math.floor((roll.s - from) / 7)
    for (let i = 0; i < n; i++) {
      const u = i / n
      const p = onPath(from + (roll.s - from) * u)
      out.push({ sp: sprites.glowDot, x: p.x, y: p.y, s: 0.35 + 0.65 * u, sx: 1, sy: 1, r: 0, o: u * u, clip: null })
    }
  }
  return out
}

// ---------- Koin on the move --------------------------------------------

const R = 78 // rolling radius in world pixels
const LOOK = { away: bezier(0.55, 0, 0.75, 0.6), lead: bezier(0.42, 0, 0.2, 1) }

// He leaves just before the camera and arrives just before it, always tucked behind the next object.
const BANK_SEAT = Y.bank + 1013
const ROLLS = [
  { t0: 1.68, t1: 2.3, a: 560 + 80, b: atY(2060), curve: LOOK.away, hop: true, stood: true },
  { t0: 2.6, t1: 3.24, a: atY(2060), b: atY(Y.lapor + 950) },
  { t0: 5.78, t1: 6.48, a: atY(Y.lapor + 1212), b: atY(Y.scan + 960), stood: true },
  { t0: 11.66, t1: 12.4, a: atY(Y.split + 1230), b: atY(Y.advisor + 880) },
  { t0: 15.62, t1: 16.36, a: atY(Y.advisor + 1020), b: atY(Y.aman + 880) },
  { t0: 17.7, t1: 18.36, a: atY(Y.aman + 1110), b: atY(Y.jebol + 1000) },
  { t0: 19.66, t1: 20.4, a: atY(Y.jebol + 1150), b: atY(BANK_SEAT) },
]

function rolling(t) {
  const m = ROLLS.find((k) => t >= k.t0 && t < k.t1)
  if (!m) return null
  const s = m.a + (m.b - m.a) * (m.curve ?? LOOK.lead)((t - m.t0) / (m.t1 - m.t0))
  const p = onPath(s)
  // On the hook floor he rolls on top of the line; once it bends down he is centred on it.
  const lift = m.hop ? R * (1 - clamp((p.y - GROUND) / 150)) : 0
  return { x: p.x, y: p.y - lift, r: (s - (m.stood ? m.a : m.b)) / R, s, start: m.a, m }
}

function koinRoll(sprites, t) {
  const k = rolling(t)
  if (!k) return []
  const from = k.m.stood ? 97 : R // he was standing: shrink out of the standing size
  const p = ramp(t, k.m.t0, 0.16)
  const drop = k.m.hop ? -60 * (1 - p) : 0 // from standing height down onto the floor
  return [{ sp: sprites.roll, x: k.x, y: k.y + drop, s: (from + (R - from) * p) / 130, sx: 1, sy: 1, r: k.r, o: 1, clip: null }]
}

// ---------- background ---------------------------------------------------

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const DEEP = hex('#0B1E23')
const MIDTONE = hex('#103638')
const LIME_RGB = hex(C.lime)
const LIME = [Y.bakso - 95, Y.harga - 95] // apex of the two curved edges of the bakso band
const CURVE = 88

/** Deep at every title, a step lighter behind every object: the world itself has rhythm. */
function tone(y) {
  let k = 0
  for (const s of STATIONS) k = Math.max(k, 1 - Math.abs(y - (s.y + 1050)) / 950)
  return EASE.breath(clamp(k))
}

const mulberry = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let v = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296
}

const LIGHT = new Float32Array(W * H) // soft pool of light, fixed to the lens
const VIGNETTE = new Float32Array(W * H)
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const d = Math.hypot((x - MID) / 820, (y - 1000) / 900)
    LIGHT[y * W + x] = Math.max(0, 1 - d) ** 1.6
    const v = Math.hypot((x - MID) / 900, (y - H / 2) / 1350)
    VIGNETTE[y * W + x] = 1 - 0.3 * clamp((v - 0.45) / 0.75) ** 1.6
  }
}

const GRAIN = new Int8Array(1 << 21)
{
  const rnd = mulberry(2026)
  for (let i = 0; i < GRAIN.length; i++) GRAIN[i] = Math.round((rnd() + rnd() - 1) * 2)
}

function background(frame, cam) {
  for (let y = 0; y < H; y++) {
    const wy = (y - H / 2) / cam.z + cam.cy
    const k = tone(wy)
    const base = [0, 1, 2].map((c) => DEEP[c] + (MIDTONE[c] - DEEP[c]) * k)
    const near = wy > LIME[0] - 4 && wy < LIME[1] + CURVE + 60
    let o = y * W * 3
    for (let x = 0; x < W; x++, o += 3) {
      const i = y * W + x
      const v = VIGNETTE[i]
      const g = LIGHT[i]
      let r = (base[0] + g * 10) * v
      let gr = (base[1] + g * 34) * v
      let b = (base[2] + g * 30) * v
      if (near) {
        const bend = CURVE * ((x - MID) / MID) ** 2
        const inside = clamp((wy - LIME[0] - bend) * cam.z) * clamp((LIME[1] + bend - wy) * cam.z)
        if (inside > 0) {
          const shade = 1 - (1 - v) * 0.35 + g * 0.02
          r += (Math.min(255, LIME_RGB[0] * shade) - r) * inside
          gr += (Math.min(255, LIME_RGB[1] * shade) - gr) * inside
          b += (LIME_RGB[2] - b) * inside
        }
      }
      frame[o] = r
      frame[o + 1] = gr
      frame[o + 2] = b
    }
  }
}

/** Film grain, last in the stack. Seeded per frame, so every render is identical. */
function grain(frame, n) {
  let g = Math.floor(mulberry(n * 7919 + 1)() * GRAIN.length)
  const mask = GRAIN.length - 1
  for (let o = 0; o < frame.length; o += 3) {
    const v = GRAIN[g++ & mask]
    for (let c = 0; c < 3; c++) {
      const x = frame[o + c] + v
      frame[o + c] = x < 0 ? 0 : x > 255 ? 255 : x
    }
  }
}

module.exports = { MID, GROUND, HOME, R, BANK_SEAT, camera, rolling, trail, koinRoll, background, grain }
