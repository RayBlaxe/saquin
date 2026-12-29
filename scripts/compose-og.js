// Renders the social share image, public/og/saquin-og.png. Run: node scripts/compose-og.js
// Everything comes from the repo: the brand mark, the hero mockup (a real app
// screenshot) and the price in lib/billing.ts.
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')

const root = path.join(__dirname, '..')
const OUT = path.join(root, 'public/og/saquin-og.png')
const W = 1200
const H = 630

const LIME = '#CCFF00'
const TEAL = '#0F3D3E'
const TEAL_DEEP = '#0C2126'
const MUTED = '#B6CBCB'
// Inter only exists as a web font here, and a missing family falls back silently.
const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif"

const LEFT = 72
const CHIPS = ['AI Advisor', 'Split Bill', '60+ bank & e-wallet']

const escapeXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function planPrice() {
  const match = fs.readFileSync(path.join(root, 'lib/billing.ts'), 'utf8').match(/\bprice:\s*(\d+)/)
  if (!match) throw new Error('PLAN.price not found in lib/billing.ts')
  return `Rp ${Number(match[1]).toLocaleString('id-ID')}`
}

function textSvg({ x, y, size, weight, fill, spacing = 0, value }) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" fill="${fill}">${escapeXml(value)}</text>`
}

/** Rendered width of a text, so pills can hug it. */
async function measure(style) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="200">${textSvg({ ...style, x: 20, y: 120, fill: '#000' })}</svg>`
  const { info } = await sharp(Buffer.from(svg)).trim().toBuffer({ resolveWithObject: true })
  return info.width
}

// ── The tilted phone ────────────────────────────────────────────────────────
// sharp has no perspective transform, so the phone is projected pixel by pixel
// with the same model as the CSS on the page: turned planes behind one camera.

/** The phone inside the 960×1720 mockup. */
const PHONE = { left: 155, top: 146, width: 650, height: 1417, radius: 87 }
/** Drawn larger, then scaled down, for smooth edges. */
const SUPERSAMPLE = 2
const POSE = { cx: 936, cy: 424, width: 348, rotateX: 8, rotateY: -20, rotateZ: 5, camera: 1500 }
/** Body thickness and side buttons, in mockup pixels. */
const DEPTH = 52
const DEPTH_STEP = 2
const BUTTONS = [
  { x: 0, y: 210, height: 96 },
  { x: 0, y: 332, height: 150 },
  { x: PHONE.width, y: 300, height: 170 },
]

function rotation({ rotateX, rotateY, rotateZ }) {
  const [a, b, c] = [rotateX, rotateY, rotateZ].map((deg) => (deg * Math.PI) / 180)
  const mul = (m, n) => m.map((row) => n[0].map((_, j) => row.reduce((sum, v, k) => sum + v * n[k][j], 0)))
  const x = [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]]
  const y = [[Math.cos(b), 0, Math.sin(b)], [0, 1, 0], [-Math.sin(b), 0, Math.cos(b)]]
  const z = [[Math.cos(c), -Math.sin(c), 0], [Math.sin(c), Math.cos(c), 0], [0, 0, 1]]
  return mul(mul(x, y), z)
}

function invert3([a, b, c, d, e, f, g, h, i]) {
  const A = e * i - f * h
  const B = f * g - d * i
  const C = d * h - e * g
  const det = a * A + b * B + c * C
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(
    (v) => v / det
  )
}

/** Maps a canvas pixel back to phone pixels, for the plane `z` behind the screen. */
function unproject(z) {
  const m = rotation(POSE)
  const scale = POSE.width / PHONE.width
  const f = POSE.camera / scale
  const h = invert3([
    f * m[0][0], f * m[0][1], f * m[0][2] * z,
    f * m[1][0], f * m[1][1], f * m[1][2] * z,
    -m[2][0], -m[2][1], f - m[2][2] * z,
  ])
  return (px, py) => {
    const x = ((px + 0.5) / SUPERSAMPLE - POSE.cx) / scale
    const y = ((py + 0.5) / SUPERSAMPLE - POSE.cy) / scale
    const w = h[6] * x + h[7] * y + h[8]
    return [
      (h[0] * x + h[1] * y + h[2]) / w + PHONE.width / 2,
      (h[3] * x + h[4] * y + h[5]) / w + PHONE.height / 2,
    ]
  }
}

/** Signed distance to a rounded rectangle: negative inside. */
function roundedRect(x, y, left, top, width, height, radius) {
  const dx = Math.abs(x - left - width / 2) - width / 2 + radius
  const dy = Math.abs(y - top - height / 2) - height / 2 + radius
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius
}

const bodyDistance = (x, y) => roundedRect(x, y, 0, 0, PHONE.width, PHONE.height, PHONE.radius)
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const mix = (a, b, t) => a + (b - a) * t

/** Paints one plane over the RGBA canvas. `shade` returns [r, g, b, alpha 0–1] or null. */
function paint(canvas, z, shade) {
  const toPhone = unproject(z)
  const w = W * SUPERSAMPLE
  for (let py = 0; py < H * SUPERSAMPLE; py++) {
    for (let px = w / 2; px < w; px++) {
      const color = shade(...toPhone(px, py))
      if (!color || color[3] <= 0) continue
      const i = (py * w + px) * 4
      const under = canvas[i + 3] / 255
      const alpha = color[3] + under * (1 - color[3])
      for (let c = 0; c < 3; c++) {
        canvas[i + c] = (color[c] * color[3] + canvas[i + c] * under * (1 - color[3])) / alpha
      }
      canvas[i + 3] = alpha * 255
    }
  }
}

const newCanvas = () => new Float32Array(W * H * SUPERSAMPLE * SUPERSAMPLE * 4)

const toPng = (canvas) =>
  sharp(Buffer.from(Uint8ClampedArray.from(canvas).buffer), {
    raw: { width: W * SUPERSAMPLE, height: H * SUPERSAMPLE, channels: 4 },
  })

async function phoneLayers() {
  const { data: shot } = await sharp(path.join(root, 'public/mockups/hero-phone.webp'))
    .extract(PHONE)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const texel = (x, y, c) => {
    // The browser's scrollbar was captured in the shot; paint it with the page beside it.
    const col = x >= 620 && x <= 629 && y > 70 && y < 1290 ? 618 : x
    return shot[(y * PHONE.width + col) * 3 + c]
  }
  const sample = (x, y, c) => {
    const u = Math.min(PHONE.width - 1.001, Math.max(0, x - 0.5))
    const v = Math.min(PHONE.height - 1.001, Math.max(0, y - 0.5))
    const [x0, y0] = [Math.floor(u), Math.floor(v)]
    const top = mix(texel(x0, y0, c), texel(x0 + 1, y0, c), u - x0)
    const bottom = mix(texel(x0, y0 + 1, c), texel(x0 + 1, y0 + 1, c), u - x0)
    return mix(top, bottom, v - y0)
  }

  const shadow = newCanvas()
  paint(shadow, -150, (x, y) => [0, 0, 0, clamp01(0.5 - bodyDistance(x, y - 40)) * 0.75])

  const phone = newCanvas()
  for (let z = -DEPTH; z < 0; z += DEPTH_STEP) {
    // The metal band catches the light along its middle.
    const light = Math.sin((-z / DEPTH) * Math.PI)
    const hasButtons = z > -DEPTH * 0.68 && z < -DEPTH * 0.32
    paint(phone, z, (x, y) => {
      let distance = bodyDistance(x, y)
      if (hasButtons) {
        for (const b of BUTTONS) distance = Math.min(distance, roundedRect(x, y, b.x - 6, b.y, 12, b.height, 5))
      }
      if (distance > 0.5) return null
      const fade = mix(1, 0.6, clamp01(y / PHONE.height))
      return [mix(38, 128, light) * fade, mix(50, 150, light) * fade, mix(54, 152, light) * fade, clamp01(0.5 - distance)]
    })
  }
  paint(phone, 0, (x, y) => {
    const distance = bodyDistance(x, y)
    if (distance > 0.5) return null
    // Glass: a soft diagonal reflection, plus a lit rim.
    const diagonal = (x * 0.82 + y * 0.57) / PHONE.height
    const gloss = diagonal < 0.42 ? mix(0.12, 0.025, diagonal / 0.42) : 0
    const white = Math.max(gloss, clamp01(1 - Math.abs(distance + 2.5) / 2.5) * 0.4)
    return [0, 1, 2].map((c) => mix(sample(x, y, c), 255, white)).concat(clamp01(0.5 - distance))
  })

  const shrink = (canvas) => toPng(canvas).resize(W, H)
  return {
    shadow: await sharp(await shrink(shadow).png().toBuffer()).blur(26).png().toBuffer(),
    phone: await shrink(phone).png().toBuffer(),
  }
}

// ── The card ────────────────────────────────────────────────────────────────

function backdrop() {
  const lines = []
  for (let x = 0; x <= W; x += 60) lines.push(`M${x} 0V${H}`)
  for (let y = 15; y <= H; y += 60) lines.push(`M0 ${y}H${W}`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${TEAL_DEEP}"/><stop offset="1" stop-color="${TEAL}"/>
      </linearGradient>
      <radialGradient id="glow"><stop offset="0" stop-color="${LIME}" stop-opacity="0.30"/><stop offset="0.5" stop-color="${LIME}" stop-opacity="0.09"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></radialGradient>
      <radialGradient id="fade" cx="0.78" cy="0.5" r="0.6"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <mask id="gridMask"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <path d="${lines.join('')}" stroke="#fff" stroke-opacity="0.07" fill="none" mask="url(#gridMask)"/>
    <ellipse cx="930" cy="330" rx="430" ry="400" fill="url(#glow)"/>
  </svg>`
}

async function copy() {
  const offer = { size: 29, weight: 700, value: `Sekali bayar ${planPrice()} · akses selamanya` }
  const chip = { size: 23, weight: 500 }
  const offerWidth = (await measure(offer)) + 48

  let x = LEFT
  const chips = []
  for (const value of CHIPS) {
    const width = (await measure({ ...chip, value })) + 40
    chips.push(
      `<rect x="${x + 0.75}" y="444.75" width="${width}" height="48" rx="24" fill="#fff" fill-opacity="0.07" stroke="#fff" stroke-opacity="0.24" stroke-width="1.5"/>`,
      textSvg({ ...chip, x: x + 20, y: 477, fill: '#fff', value })
    )
    x += width + 12
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    ${textSvg({ x: LEFT + 128, y: 172, size: 112, weight: 700, spacing: -4, fill: '#fff', value: 'SaquIn' })}
    ${textSvg({ x: LEFT, y: 288, size: 48, weight: 500, spacing: -1, fill: '#fff', value: 'Saku pintar, catatan rapi.' })}
    <rect x="${LEFT}" y="338" width="${offerWidth}" height="62" rx="14" fill="${LIME}"/>
    ${textSvg({ ...offer, x: LEFT + 24, y: 379, fill: TEAL_DEEP })}
    ${chips.join('\n')}
    ${textSvg({ x: LEFT, y: 560, size: 24, weight: 500, fill: MUTED, value: 'saquin.rapikan.id' })}
  </svg>`
}

async function main() {
  const { shadow, phone } = await phoneLayers()
  const mark = await sharp(path.join(root, 'public/icons/icon.svg'), { density: 288 }).resize(104, 104).png().toBuffer()
  // The tile is the backdrop's own teal: a hairline keeps its shape visible.
  const markEdge = `<svg xmlns="http://www.w3.org/2000/svg" width="104" height="104"><rect x="0.75" y="0.75" width="102.5" height="102.5" rx="23" fill="none" stroke="#fff" stroke-opacity="0.2" stroke-width="1.5"/></svg>`

  fs.mkdirSync(path.dirname(OUT), { recursive: true })
  await sharp(Buffer.from(backdrop()))
    .composite([
      { input: shadow },
      { input: phone },
      { input: mark, left: LEFT, top: 80 },
      { input: Buffer.from(markEdge), left: LEFT, top: 80 },
      { input: Buffer.from(await copy()) },
    ])
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(OUT)

  const { width, height, format } = await sharp(OUT).metadata()
  console.log(`public/og/saquin-og.png (${width}x${height} ${format}, ${Math.round(fs.statSync(OUT).size / 1024)}KB)`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
