// Tiny sprite compositor: sharp rasterises, this file moves things around.
const sharp = require('sharp')

const W = 1080
const H = 1920
const FONT = "'Avenir Next', Inter, 'Helvetica Neue', Arial, sans-serif"

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const ease = {
  out: (v) => 1 - (1 - clamp(v)) ** 4,
  in: (v) => clamp(v) ** 3,
  inOut: (v) => ((v = clamp(v)) < 0.5 ? 8 * v ** 4 : 1 - (-2 * v + 2) ** 4 / 2),
  back: (v) => 1 + 2.7 * (clamp(v) - 1) ** 3 + 1.7 * (clamp(v) - 1) ** 2,
}

const svg = (w, h, body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')

/** Image buffer -> premultiplied RGBA sprite. */
async function sprite(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255
    data[i] *= a
    data[i + 1] *= a
    data[i + 2] *= a
  }
  return { data, w: info.width, h: info.height }
}

const shape = (w, h, body) => sprite(svg(w, h, body))

/** One line of display type. The sprite's middle is the middle of the capitals. Overflow throws. */
async function text(value, size, { fill = '#FFFFFF', weight = 900, tracking = -size * 0.025, max = 980, family = FONT } = {}) {
  const h = Math.ceil(size * 1.42)
  const y = h / 2 + size * 0.355
  const png = await sharp(
    svg(2400, h, `<text x="60" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" letter-spacing="${tracking}" fill="${fill}">${esc(value)}</text>`)
  ).png().toBuffer()
  const { info } = await sharp(png).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer({ resolveWithObject: true })
  if (info.width > max) throw new Error(`Text overflows (${info.width}px > ${max}px): "${value}"`)
  return sprite(await sharp(png).extract({ left: -info.trimOffsetLeft, top: 0, width: info.width, height: h }).png().toBuffer())
}

/** Stacks a label on a rounded pill. */
async function pill(value, size, { fill, color, stroke, padX = size * 0.85, h = size * 2.1, weight = 800, radius = h / 2, max = 980 }) {
  const label = await text(value, size, { fill: color, weight, tracking: 0, max: max - padX * 2 })
  const w = Math.ceil(label.w + padX * 2)
  h = Math.ceil(h)
  const base = await shape(w, h, `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="${radius}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="4"` : ''}/>`)
  stamp(base, label, Math.round((w - label.w) / 2), Math.round((h - label.h) / 2))
  return base
}

/** Bakes one sprite into another (premultiplied over). */
function stamp(dst, src, left, top) {
  for (let y = Math.max(0, -top); y < src.h && y + top < dst.h; y++) {
    for (let x = Math.max(0, -left); x < src.w && x + left < dst.w; x++) {
      const s = (y * src.w + x) * 4
      const d = ((y + top) * dst.w + x + left) * 4
      const k = 1 - src.data[s + 3] / 255
      for (let c = 0; c < 4; c++) dst.data[d + c] = src.data[s + c] + dst.data[d + c] * k
    }
  }
}

/**
 * Draws a sprite centred on (x, y) with scale, rotation and opacity, through a camera
 * { x, y, s } that scales around the middle of the canvas. Bilinear, inverse mapped.
 */
function draw(frame, sp, { x, y, s = 1, sx = 1, sy = 1, r = 0, o = 1 }, cam) {
  const kx = s * sx * cam.s
  const ky = s * sy * cam.s
  if (o <= 0.004 || Math.abs(kx) < 0.004 || Math.abs(ky) < 0.004) return
  const cx = (x - W / 2) * cam.s + W / 2 + cam.x
  const cy = (y - H / 2) * cam.s + H / 2 + cam.y
  const cos = Math.cos(r)
  const sin = Math.sin(r)
  const hw = (sp.w / 2) * Math.abs(kx)
  const hh = (sp.h / 2) * Math.abs(ky)
  const ex = Math.abs(cos) * hw + Math.abs(sin) * hh + 1
  const ey = Math.abs(sin) * hw + Math.abs(cos) * hh + 1
  const x0 = Math.max(0, Math.floor(cx - ex))
  const x1 = Math.min(W - 1, Math.ceil(cx + ex))
  const y0 = Math.max(0, Math.floor(cy - ey))
  const y1 = Math.min(H - 1, Math.ceil(cy + ey))
  const du = cos / kx
  const dv = -sin / ky
  const { data, w, h } = sp
  const stride = w * 4
  for (let py = y0; py <= y1; py++) {
    const dy = py - cy
    let u = ((x0 - cx) * cos + dy * sin) / kx + w / 2 - 0.5
    let v = (-(x0 - cx) * sin + dy * cos) / ky + h / 2 - 0.5
    let out = (py * W + x0) * 3
    for (let px = x0; px <= x1; px++, u += du, v += dv, out += 3) {
      if (u <= -1 || v <= -1 || u >= w || v >= h) continue
      const iu = Math.floor(u)
      const iv = Math.floor(v)
      const fu = u - iu
      const fv = v - iv
      const left = iu >= 0
      const right = iu + 1 < w
      const i = iv * stride + iu * 4
      let w00 = 0, w10 = 0, w01 = 0, w11 = 0
      if (iv >= 0) {
        if (left) w00 = (1 - fu) * (1 - fv)
        if (right) w10 = fu * (1 - fv)
      }
      if (iv + 1 < h) {
        if (left) w01 = (1 - fu) * fv
        if (right) w11 = fu * fv
      }
      const j = i + stride
      const a =
        (w00 && data[i + 3] * w00) + (w10 && data[i + 7] * w10) + (w01 && data[j + 3] * w01) + (w11 && data[j + 7] * w11)
      if (a < 0.5) continue
      const keep = 1 - (a / 255) * o
      for (let c = 0; c < 3; c++) {
        const colour =
          (w00 && data[i + c] * w00) + (w10 && data[i + 4 + c] * w10) + (w01 && data[j + c] * w01) + (w11 && data[j + 4 + c] * w11)
        frame[out + c] = frame[out + c] * keep + colour * o + 0.5
      }
    }
  }
}

/** Copies an opaque RGB background, shifted by whole pixels. */
function drawBackground(frame, bg, dx, dy) {
  dx = Math.round(dx)
  dy = Math.round(dy)
  if (Math.abs(dx) >= W || Math.abs(dy) >= H) return
  const from = Math.max(0, -dx)
  const width = W - Math.abs(dx)
  for (let y = Math.max(0, dy); y < Math.min(H, H + dy); y++) {
    const src = ((y - dy) * W + from) * 3
    bg.copy(frame, (y * W + Math.max(0, dx)) * 3, src, src + width * 3)
  }
}

const ENTER = {
  cut: () => ({}),
  slam: (p) => ({ s: 1 + 0.9 * (1 - ease.out(p)), o: clamp(p * 4) }),
  pop: (p) => ({ s: Math.max(0, ease.back(p)), o: clamp(p * 5) }),
  up: (p) => ({ dy: 1100 * (1 - ease.out(p)) }),
  down: (p) => ({ dy: -1100 * (1 - ease.out(p)) }),
  left: (p) => ({ dx: 1100 * (1 - ease.out(p)) }),
  right: (p) => ({ dx: -1100 * (1 - ease.out(p)) }),
}
const EXIT = {
  cut: () => ({}),
  up: (p) => ({ dy: -1300 * ease.in(p) }),
  down: (p) => ({ dy: 1500 * ease.in(p), dr: 0.35 * ease.in(p) }),
  left: (p) => ({ dx: -1200 * ease.in(p) }),
  right: (p) => ({ dx: 1200 * ease.in(p) }),
  shrink: (p) => ({ s: 1 - ease.in(p), o: 1 - ease.in(p) }),
}

/**
 * A timed layer. `from`/`to` are scene seconds (from = null: there from the start).
 * `drift` is per second; `fn(t)` returns extra offsets { dx, dy, dr, s, sx, sy, o } or null to hide.
 */
function layer(sp, { x = W / 2, y = H / 2, from = null, to = Infinity, enter = 'pop', exit = 'cut', dur = 0.24, out = 0.16, s = 1, r = 0, o = 1, drift = {}, fn } = {}) {
  return (t) => {
    if (from !== null && t < from) return null
    if (t >= to + (exit === 'cut' ? 0 : out)) return null
    const age = from === null ? t : t - from
    const a = from === null ? {} : ENTER[enter](age / dur)
    const b = t > to ? EXIT[exit]((t - to) / out) : {}
    const c = fn ? fn(t, age) : {}
    if (!c) return null
    return {
      sp: c.sp ?? (typeof sp === 'function' ? sp(t) : sp),
      x: x + (a.dx ?? 0) + (b.dx ?? 0) + (c.dx ?? 0) + (drift.x ?? 0) * age,
      y: y + (a.dy ?? 0) + (b.dy ?? 0) + (c.dy ?? 0) + (drift.y ?? 0) * age,
      s: s * (a.s ?? 1) * (b.s ?? 1) * (c.s ?? 1) * (1 + (drift.s ?? 0) * age),
      sx: c.sx ?? 1,
      sy: c.sy ?? 1,
      r: r + (b.dr ?? 0) + (c.dr ?? 0) + (drift.r ?? 0) * age,
      o: o * (a.o ?? 1) * (b.o ?? 1) * (c.o ?? 1),
    }
  }
}

/** Decaying screen shake from a list of [time, amplitude]. */
function shake(list = [], t) {
  let x = 0
  let y = 0
  for (const [at, amp] of list) {
    const age = t - at
    if (age < 0 || age > 0.45) continue
    const k = amp * Math.exp(-9 * age)
    x += k * Math.sin(age * 95 + 1)
    y += k * Math.cos(age * 80)
  }
  return { x, y }
}

function drawScene(frame, scene, t, { x = 0, y = 0, s = 1 } = {}) {
  drawBackground(frame, scene.bg, x, y)
  const jolt = shake(scene.shakes, t)
  const zoom = scene.camera ? scene.camera(t) : 1
  const cam = { x: x + jolt.x, y: y + jolt.y, s: s * zoom }
  for (const item of scene.layers) {
    const p = item(t)
    if (p) draw(frame, p.sp, p, cam)
  }
}

module.exports = { W, H, FONT, sharp, clamp, ease, svg, esc, sprite, shape, text, pill, stamp, draw, layer, drawScene }
