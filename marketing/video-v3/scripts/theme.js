// One theme: colours, type scale, easing curves and durations. Nothing below is redefined elsewhere.
const W = 1080
const H = 1920
const FPS = 30

const C = {
  deep: '#0C2126',
  teal: '#0F3D3E',
  mid: '#113A3C',
  lime: '#CCFF00',
  limeDark: '#9CC700',
  white: '#FFFFFF',
  muted: '#B6CBCB',
  pink: '#F07886',
  green: '#56B68B',
  card: '#111827',
  paper: '#F3F6F1',
  ink: '#1B2A2E',
}

const FONT = "'Avenir Next', Inter, 'Helvetica Neue', Arial, sans-serif"

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

/** CSS cubic-bezier, solved by bisection. Input is clamped, so every curve holds at both ends. */
function bezier(x1, y1, x2, y2) {
  const at = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3
  return (v) => {
    if (v <= 0) return 0
    if (v >= 1) return 1
    let lo = 0
    let hi = 1
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2
      if (at(x1, x2, m) < v) lo = m
      else hi = m
    }
    return at(y1, y2, (lo + hi) / 2)
  }
}

const EASE = {
  camera: bezier(0.5, 0, 0.18, 1), // the one travel move: leaves softly, lands softer
  enter: bezier(0.16, 1, 0.3, 1), // things arriving
  exit: bezier(0.6, 0, 0.9, 0.4), // things leaving, faster than they came
  move: bezier(0.55, 0, 0.2, 1), // things changing place inside a shot
  settle: bezier(0.3, 1.45, 0.5, 1), // one small overshoot, for objects with weight
  fall: bezier(0.5, 0, 0.9, 0.55), // gravity
  breath: bezier(0.37, 0, 0.63, 1), // sine-like, for slow drifts
}

// Seconds. Exits always take about half as long as entrances.
const DUR = { word: 0.4, object: 0.5, out: 0.2, stagger: 4 / FPS }

// Title lockup: every station uses the same two baselines (screen y of the middle of the capitals).
const TYPE = { tagY: 214, y1: 336, y2: 484, size1: 118, size2: 170, max: 900, leading: 0.26 }

module.exports = { W, H, FPS, C, FONT, clamp, bezier, EASE, DUR, TYPE }
