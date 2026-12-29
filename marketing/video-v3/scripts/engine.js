// Sprite compositor: sharp rasterises, this file moves things around. Deterministic: no clocks, no Math.random.
const sharp = require('sharp')
const { W, H, C, FONT, clamp, EASE, DUR } = require('./theme')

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

const png = (w, h, body) => sharp(svg(Math.ceil(w), Math.ceil(h), body)).png().toBuffer()
const shape = async (w, h, body) => sprite(await png(w, h, body))

/** Avenir Next Heavy welds these pairs together at headline sizes; open them by hand. */
const kern = (value, size) =>
  esc(value).replace(/([LGR])A/g, (_, a) => `${a}<tspan dx="${size * (a === 'L' ? 0.035 : 0.014)}">A</tspan>`)

/** One line of display type. The sprite's middle is the middle of the capitals. Overflow throws. */
async function text(value, size, { fill = C.white, weight = 900, tracking = -size * 0.004, max = 980 } = {}) {
  const h = Math.ceil(size * 1.42)
  const y = h / 2 + size * 0.355
  const image = await png(2600, h, `<text x="60" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" letter-spacing="${tracking}" fill="${fill}">${kern(value, size)}</text>`)
  const { info } = await sharp(image).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer({ resolveWithObject: true })
  if (info.width > max) throw new Error(`Text overflows (${info.width}px > ${max}px): "${value}"`)
  return sprite(await sharp(image).extract({ left: -info.trimOffsetLeft, top: 0, width: info.width, height: h }).png().toBuffer())
}

/** Bakes one sprite into another (premultiplied over). */
function stamp(dst, src, left, top) {
  left = Math.round(left)
  top = Math.round(top)
  for (let y = Math.max(0, -top); y < src.h && y + top < dst.h; y++) {
    for (let x = Math.max(0, -left); x < src.w && x + left < dst.w; x++) {
      const s = (y * src.w + x) * 4
      const d = ((y + top) * dst.w + x + left) * 4
      const k = 1 - src.data[s + 3] / 255
      for (let c = 0; c < 4; c++) dst.data[d + c] = src.data[s + c] + dst.data[d + c] * k
    }
  }
  return dst
}

/** Gives a PNG a soft contact shadow. The sprite grows on all sides, so its centre stays put. */
async function lifted(image, { blur = 34, dy = 26, alpha = 0.42 } = {}) {
  const { width, height } = await sharp(image).metadata()
  const pad = Math.ceil(blur * 2 + dy)
  const w = width + pad * 2
  const h = height + pad * 2
  const mask = await sharp(image).ensureAlpha().extractChannel(3).linear(alpha, 0).toBuffer()
  const dark = await sharp({ create: { width, height, channels: 3, background: '#030B0D' } }).joinChannel(mask).png().toBuffer()
  const shadow = await sharp({ create: { width: w, height: h, channels: 4, background: { r: 3, g: 11, b: 13, alpha: 0 } } })
    .composite([{ input: dark, left: pad, top: pad + dy }]).png().toBuffer()
  const soft = await sharp(shadow).blur(blur / 2).png().toBuffer()
  return sprite(await sharp(soft).composite([{ input: image, left: pad, top: pad }]).png().toBuffer())
}

/** Half-size copy, used when a sprite is drawn small so it does not alias. */
function half(sp) {
  if (sp.half) return sp.half
  const w = Math.max(1, sp.w >> 1)
  const h = Math.max(1, sp.h >> 1)
  const data = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * 2 * sp.w + x * 2) * 4
      const j = i + sp.w * 4
      for (let c = 0; c < 4; c++) data[(y * w + x) * 4 + c] = (sp.data[i + c] + sp.data[i + 4 + c] + sp.data[j + c] + sp.data[j + 4 + c]) / 4
    }
  }
  return (sp.half = { data, w, h })
}

/**
 * Draws a sprite centred on world (x, y). The camera { cx, cy, z } looks at a world point.
 * `clip` = [y0, y1] in world y: rows outside are not drawn (that is the title mask).
 */
function draw(frame, sp, { x, y, s, sx, sy, r, o, clip }, cam) {
  let kx = s * sx * cam.z
  let ky = s * sy * cam.z
  if (o <= 0.004 || Math.abs(kx) < 0.004 || Math.abs(ky) < 0.004) return
  while (Math.abs(kx) < 0.5 && Math.abs(ky) < 0.5 && sp.w > 8 && sp.h > 8) {
    kx *= sp.w / (sp.w >> 1)
    ky *= sp.h / (sp.h >> 1)
    sp = half(sp)
  }
  const cx = (x - cam.cx) * cam.z + W / 2
  const cy = (y - cam.cy) * cam.z + H / 2
  const cos = Math.cos(r)
  const sin = Math.sin(r)
  const hw = (sp.w / 2) * Math.abs(kx)
  const hh = (sp.h / 2) * Math.abs(ky)
  const ex = Math.abs(cos) * hw + Math.abs(sin) * hh + 1
  const ey = Math.abs(sin) * hw + Math.abs(cos) * hh + 1
  const x0 = Math.max(0, Math.floor(cx - ex))
  const x1 = Math.min(W - 1, Math.ceil(cx + ex))
  let y0 = Math.max(0, Math.floor(cy - ey))
  let y1 = Math.min(H - 1, Math.ceil(cy + ey))
  if (clip) {
    y0 = Math.max(y0, Math.round((clip[0] - cam.cy) * cam.z + H / 2))
    y1 = Math.min(y1, Math.round((clip[1] - cam.cy) * cam.z + H / 2) - 1)
  }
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
        const value = frame[out + c] * keep + colour * o + 0.5
        frame[out + c] = value > 255 ? 255 : value
      }
    }
  }
}

// ---------- motion -------------------------------------------------------

/**
 * An element: a sprite at a base pose plus any number of motions. A motion is t => offsets
 * { dx, dy, s, sx, sy, r, o, clip, sp } (positions and rotation add, scale and opacity multiply)
 * or null while the element does not exist.
 */
const el = (sp, base, ...motions) => (t) => {
  const p = { sp, x: W / 2, y: H / 2, s: 1, sx: 1, sy: 1, r: 0, o: 1, clip: null, ...base }
  for (const motion of motions) {
    const m = motion(t)
    if (!m) return null
    p.x += m.dx ?? 0
    p.y += m.dy ?? 0
    p.r += m.r ?? 0
    p.s *= m.s ?? 1
    p.sx *= m.sx ?? 1
    p.sy *= m.sy ?? 1
    p.o *= m.o ?? 1
    if (m.clip) p.clip = m.clip
    if (m.sp) p.sp = m.sp
  }
  return p
}

/** Eased 0..1 between `at` and `at + dur`. */
const ramp = (t, at, dur, curve = EASE.move) => curve(clamp((t - at) / dur))

const between = (from, to) => (t) => (t < from || t >= to ? null : {})

/** Object entrance: rises, grows and appears. Never opacity alone. */
const rise = (at, { dist = 70, from = 0.92, dur = DUR.object, curve = EASE.enter } = {}) => (t) => {
  if (t < at) return null
  const p = ramp(t, at, dur, curve)
  return { dy: dist * (1 - p), s: from + (1 - from) * p, o: clamp(((t - at) / dur) * 3.2) }
}

/** Object exit: the same idea backwards, in less than half the time. */
const leave = (at, { dist = -50, to = 0.94, dur = DUR.out } = {}) => (t) => {
  if (t >= at + dur) return null
  const p = ramp(t, at, dur, EASE.exit)
  return { dy: dist * p, s: 1 - (1 - to) * p, o: 1 - p }
}

/** Slow sine micro-motion for anything that stays. */
const breathe = ({ dy = 0, s = 0, r = 0, period = 2.8, phase = 0 }) => (t) => {
  const k = Math.sin((t / period + phase) * Math.PI * 2)
  return { dy: dy * k, s: 1 + s * k, r: r * k }
}

module.exports = { sharp, svg, png, esc, sprite, shape, text, stamp, lifted, draw, el, ramp, between, rise, leave, breathe }
