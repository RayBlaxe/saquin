// Everything that gets drawn: Koin, props, and pieces of the real UI mockups (never repainted).
const path = require('node:path')
const lib = require('../../scripts/lib')
const { C, FONT, clamp, EASE } = require('./theme')
const { sharp, svg, png, shape, sprite, text, stamp, lifted } = require('./engine')

const MOCK = path.join(lib.ROOT, 'public/mockups')
const LOGOS = path.join(lib.ROOT, 'public/logos')

// ---------- Koin ---------------------------------------------------------

const ARM = {
  rest: { l: [40, 240, 30, 266], r: [322, 240, 332, 266] },
  sneak: { l: [26, 186, 44, 146], r: [340, 190, 326, 150] },
  salute: { l: [40, 240, 30, 266], r: [352, 150, 270, 100] },
  wave: { l: [40, 240, 30, 266], r: [346, 132, 338, 56] },
  cheer: { l: [16, 132, 24, 56], r: [346, 132, 338, 56] },
}
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)

const face = (cx, cy, { look = 0, mouth = 'smile', blink = false } = {}) => {
  const M = {
    smile: `M${cx - 31} ${cy + 30}Q${cx} ${cy + 60} ${cx + 31} ${cy + 30}`,
    shush: `M${cx - 9} ${cy + 38}a9 11 0 1 0 18 0a9 11 0 1 0 -18 0Z`, // whistling, innocently
    open: `M${cx - 29} ${cy + 26}Q${cx} ${cy + 78} ${cx + 29} ${cy + 26}Z`,
  }
  const eyes = blink
    ? `<path d="M${cx - 55} ${cy - 24}H${cx - 17}M${cx + 15} ${cy - 24}H${cx + 53}" stroke="${C.deep}" stroke-width="10" stroke-linecap="round"/>`
    : [-35, 35].map((d) => `<ellipse cx="${cx + d}" cy="${cy - 26}" rx="25" ry="32" fill="#FFFFFF"/><circle cx="${cx + d + look * 11}" cy="${cy - 22}" r="14" fill="${C.deep}"/>`).join('')
  return `<circle cx="${cx}" cy="${cy + 8}" r="132" fill="${C.limeDark}"/><circle cx="${cx}" cy="${cy}" r="130" fill="${C.lime}"/>
    <circle cx="${cx}" cy="${cy}" r="108" fill="none" stroke="${C.limeDark}" stroke-width="7"/>${eyes}
    <path d="${M[mouth]}" stroke="${C.deep}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="${mouth === 'smile' ? 'none' : C.deep}"/>
    <text x="${cx}" y="${cy + 88}" font-family="${FONT}" font-size="34" font-weight="900" text-anchor="middle" fill="${C.deep}">Rp</text>`
}

/**
 * Koin standing. Sprite 480x420, the middle of the coin sits at (240, 176).
 * `step` 0..1 is the walk cycle (null = standing), `arms` = [from, to, 0..1].
 */
function koin({ step = null, arms = ['rest', 'rest', 0], bindle = false, ...mood } = {}) {
  const [from, to, k] = arms
  const l = mix(ARM[from].l, ARM[to].l, k)
  const r = mix(ARM[from].r, ARM[to].r, k)
  const foot = (hip, home, phase) => {
    if (step === null) return [hip, home, 390]
    const a = (step + phase) * Math.PI * 2
    return [hip, home + 40 * Math.cos(a), 390 - 30 * Math.max(0, Math.sin(a))]
  }
  const feet = [foot(150, 146, 0), foot(212, 218, 0.5)]
  const bag = bindle
    ? `<path d="M96 290L10 52" stroke="#FFFFFF" stroke-width="13" stroke-linecap="round"/>
       <path d="M12 58C-10 74 -34 96 -34 124C-34 154 -12 168 14 168C40 168 60 152 60 124C60 96 34 74 12 58Z" fill="${C.pink}"/><path d="M12 62L-14 40M12 62L36 36" stroke="${C.pink}" stroke-width="18" stroke-linecap="round"/>
       <circle cx="-8" cy="124" r="8" fill="#FFFFFF"/><circle cx="18" cy="104" r="8" fill="#FFFFFF"/><circle cx="22" cy="142" r="8" fill="#FFFFFF"/>`
    : ''
  return shape(480, 420, `<g transform="translate(59 4)">${bag}
    <path d="${feet.map(([h, x, y]) => `M${h} 296L${x + 3} ${y - 6}`).join('')}" stroke="#FFFFFF" stroke-width="15" stroke-linecap="round" fill="none"/>
    ${feet.map(([, x, y]) => `<ellipse cx="${x}" cy="${y}" rx="27" ry="14" fill="#FFFFFF"/>`).join('')}
    ${face(181, 172, mood)}
    <path d="M58 210L${l[0]} ${l[1]}L${l[2]} ${l[3]}M304 206L${r[0]} ${r[1]}L${r[2]} ${r[3]}" stroke="#FFFFFF" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <circle cx="${l[2]}" cy="${l[3]}" r="15" fill="#FFFFFF"/><circle cx="${r[2]}" cy="${r[3]}" r="15" fill="#FFFFFF"/></g>`)
}

/** Feet are 218 px below the middle of the coin, and the coin sits 34 px above the sprite's middle. */
const KOIN = { ground: 184, middle: -34 }

const walkCycle = (mood, n = 12) => Promise.all(Array.from({ length: n }, (_, i) => koin({ ...mood, step: i / n })))
const armMove = (from, to, mood, n = 7) => Promise.all(Array.from({ length: n }, (_, i) => koin({ ...mood, arms: [from, to, i / (n - 1)] })))
const pick = (frames, k) => frames[Math.round(clamp(k) * (frames.length - 1))]

/** Koin rolling: limbs tucked in, coin exactly centred. */
const rollCoin = () => shape(276, 276, face(138, 134, { look: 0 }))

const dot = (d, colour) => shape(d, d, `<circle cx="${d / 2}" cy="${d / 2}" r="${d / 2 - 1}" fill="${colour}"/>`)

// ---------- type furniture ----------------------------------------------

/** A label on a rounded pill, as PNG (so it can be lifted). */
async function pillPng(value, size, { fill, color, stroke, padX = size * 0.85, h = size * 2.1, weight = 800, icon }) {
  const label = await text(value, size, { fill: color, weight, tracking: 0, max: 960 - padX * 2 })
  const extra = icon ? size * 1.15 : 0
  const w = Math.ceil(label.w + padX * 2 + extra)
  h = Math.ceil(h)
  const tick = icon
    ? `<path d="M${padX} ${h / 2 + size * 0.02}l${size * 0.26} ${size * 0.27}l${size * 0.5} ${-size * 0.56}" fill="none" stroke="${color}" stroke-width="${size * 0.17}" stroke-linecap="round" stroke-linejoin="round"/>`
    : ''
  const base = await shape(w, h, `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="${h / 2 - 2}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="3"` : ''}/>${tick}`)
  return toPng(stamp(base, label, padX + extra, (h - label.h) / 2))
}

/** Sprite back to PNG (un-premultiplied). */
function toPng({ data, w, h }) {
  const out = Buffer.from(data)
  for (let i = 0; i < out.length; i += 4) {
    const a = out[i + 3]
    if (a) for (let c = 0; c < 3; c++) out[i + c] = Math.min(255, (out[i + c] * 255) / a)
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer()
}

const pill = async (...args) => sprite(await pillPng(...args))
const tagPill = (value) => pill(value, 32, { fill: C.teal, color: C.lime, stroke: C.lime })

async function bubble(value, size, { tail = 'left', fill = C.white, color = C.deep } = {}) {
  const label = await text(value, size, { fill: color, weight: 800, tracking: 0 })
  const w = Math.ceil(label.w + size * 1.3)
  const h = Math.ceil(size * 1.9)
  const tx = tail === 'left' ? w * 0.36 : w * 0.64
  const dir = tail === 'left' ? -1 : 1
  const base = await shape(w, h + size * 0.6, `<rect width="${w}" height="${h}" rx="${h * 0.42}" fill="${fill}"/>
    <path d="M${tx - size * 0.35} ${h - 4}L${tx + dir * size * 0.3} ${h + size * 0.55}L${tx + size * 0.4} ${h - 4}Z" fill="${fill}"/>`)
  return stamp(base, label, (w - label.w) / 2, (h - label.h) / 2)
}

const bar = (w, h, fill) => shape(w, h, `<rect width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" fill="${fill}"/>`)

// ---------- receipt ------------------------------------------------------

/**
 * The receipt behind the split-bill mockup: 28.000 + 20.000 + 30.000 + 10% = Rp 85.800,
 * exactly the total and the three portions in split-bill-phone.webp.
 */
function receipt({ crumpled }) {
  const w = 620
  const h = 800
  const rows = [['Sate ayam', '28.000'], ['Nasi goreng', '20.000'], ['Sate kambing', '30.000'], ['Pajak 10%', '7.800']]
  const mono = (x, y, value, size, anchor = 'start', weight = 400) =>
    `<text x="${x}" y="${y}" font-family="Menlo, monospace" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${C.ink}">${value}</text>`
  const zig = Array.from({ length: 21 }, (_, i) => `L${590 - i * 28} ${i % 2 ? 790 : 762}`).join('')
  const outline = crumpled
    ? 'M44 34L150 18L262 42L390 14L500 38L586 22L598 190L572 320L602 470L580 610L596 752L500 778L410 748L300 786L190 752L96 780L26 750L48 600L20 460L46 300L22 160Z'
    : `M30 20H590V762${zig}L30 762Z`
  const creases = crumpled
    ? [
        ['44 34 262 42 190 260', 0.1], ['262 42 586 22 420 230', 0.03], ['190 260 420 230 330 470', 0.16],
        ['22 160 190 260 20 460', 0.05], ['598 190 420 230 602 470', 0.12], ['190 260 330 470 20 460', 0.09],
        ['330 470 602 470 410 748', 0.07], ['20 460 330 470 190 752', 0.17], ['420 230 602 470 330 470', 0.02],
        ['330 470 410 748 190 752', 0.04], ['602 470 596 752 410 748', 0.15],
      ].map(([p, a]) => `<polygon points="${p}" fill="${C.deep}" opacity="${a}"/>`).join('') +
      '<path d="M44 34L190 260L330 470L410 748M586 22L420 230L190 260L20 460M420 230L602 470L330 470L190 752" stroke="#FFFFFF" stroke-width="4" opacity="0.9" fill="none"/>'
    : ''
  const body =
    mono(310, 112, 'WARUNG SATE', 44, 'middle', 700) + mono(310, 162, 'PAK KUMIS', 44, 'middle', 700) +
    mono(310, 210, '28 Des 2026', 28, 'middle') +
    `<path d="M74 244H546M74 556H546" stroke="${C.ink}" stroke-width="3" stroke-dasharray="12 9"/>` +
    rows.map(([a, b], i) => mono(74, 306 + i * 64, a, 34) + mono(546, 306 + i * 64, b, 34, 'end')).join('') +
    mono(74, 628, 'TOTAL', 46, 'start', 700) + mono(546, 628, '85.800', 46, 'end', 700) +
    mono(310, 712, 'terima kasih', 28, 'middle')
  return png(w, h, `<path d="${outline}" fill="${crumpled ? '#E4E9E1' : C.paper}"/>${body}${creases}`)
}

/** Cuts a PNG into three clean vertical strips, each with its own centre offset. */
async function thirds(image) {
  const { width, height } = await sharp(image).metadata()
  const w = Math.round(width / 3)
  return Promise.all([0, 1, 2].map(async (i) => {
    const left = i * w
    const own = Math.min(w, width - left)
    return { sp: await lifted(await sharp(image).extract({ left, top: 0, width: own, height }).png().toBuffer()), dx: left + own / 2 - width / 2 }
  }))
}

/** One person's share, printed on the same paper as the receipt. */
async function share(name, amount) {
  const w = 280
  const h = 380
  const zig = Array.from({ length: 11 }, (_, i) => `L${280 - i * 28} ${i % 2 ? 378 : 352}`).join('')
  return lifted(await png(w, h, `<path d="M0 10Q0 0 10 0H270Q280 0 280 10V352${zig}Z" fill="${C.paper}"/>
    <circle cx="140" cy="92" r="52" fill="${C.teal}"/>
    <text x="140" y="112" font-family="${FONT}" font-size="56" font-weight="900" text-anchor="middle" fill="${C.lime}">${name[0]}</text>
    <text x="140" y="204" font-family="${FONT}" font-size="44" font-weight="800" text-anchor="middle" fill="${C.ink}">${name}</text>
    <path d="M36 234H244" stroke="${C.ink}" stroke-width="3" stroke-dasharray="10 8"/>
    <text x="140" y="304" font-family="${FONT}" font-size="60" font-weight="900" text-anchor="middle" letter-spacing="-1" fill="${C.ink}">${amount}</text>`))
}

const viewfinder = (w, h) => {
  const k = 90
  return shape(w, h, `<path d="M8 ${k}V8H${k}M${w - k} 8H${w - 8}V${k}M${w - 8} ${h - k}V${h - 8}H${w - k}M${k} ${h - 8}H8V${h - k}" fill="none" stroke="${C.lime}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`)
}

const scanBar = (w) =>
  shape(w, 170, `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E9E1E" stop-opacity="0"/><stop offset="1" stop-color="#7DBB12" stop-opacity="0.5"/></linearGradient></defs>
    <rect width="${w}" height="164" fill="url(#g)"/><rect y="160" width="${w}" height="10" rx="5" fill="${C.lime}"/>`)

const flash = () => shape(40, 40, '<rect width="40" height="40" fill="#FFFFFF"/>')

// ---------- jebol --------------------------------------------------------

/** The budget row from the app, enlarged. Same numbers as the mockup: 55rb used of 50rb. */
const METER = { w: 920, h: 430, x: 44, y: 176, bar: 832, thick: 104, limit: 832 * (50 / 55) }
async function meter() {
  const { w, h, x, y, bar: b, thick } = METER
  return lifted(await png(w, h, `<rect width="${w}" height="${h}" rx="40" fill="${C.card}"/><rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="39" fill="none" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="3"/>
    <text x="${x}" y="102" font-family="${FONT}" font-size="43" font-weight="800" fill="#FFFFFF">Makanan &amp; minuman</text>
    <rect x="${x}" y="${y}" width="${b}" height="${thick}" rx="${thick / 2}" fill="#FFFFFF" fill-opacity="0.1"/>`))
}

// ---------- pocket and bowl ---------------------------------------------

/** "Satu saku": a real pocket. The back lip is drawn behind the logos, the front in front of them. */
const pocketBack = () =>
  shape(640, 120, `<ellipse cx="320" cy="60" rx="286" ry="42" fill="#061417"/>`)
async function pocketFront() {
  const w = 640
  const h = 500
  const body = 'M24 40Q320 118 616 40L596 330Q590 410 516 440L320 490L124 440Q50 410 44 330Z'
  const seam = 'M52 88Q320 160 588 88L570 326Q564 390 504 414L320 460L136 414Q76 390 70 326Z'
  const icon = await sharp((await lib.logo(200)).input).png().toBuffer()
  const base = await png(w, h, `<defs><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1C5A5B"/><stop offset="1" stop-color="#134344"/></linearGradient></defs>
    <path d="${body}" fill="url(#p)"/><path d="M24 40Q320 118 616 40" fill="none" stroke="#2B7374" stroke-width="8"/>
    <path d="${seam}" fill="none" stroke="${C.lime}" stroke-width="7" stroke-dasharray="24 15" stroke-linecap="round"/>`)
  return lifted(await sharp(base).composite([{ input: icon, left: (w - 200) / 2, top: 190 }]).png().toBuffer())
}

const bowl = async () =>
  shape(720, 420, `<ellipse cx="360" cy="396" rx="210" ry="20" fill="${C.deep}" opacity="0.16"/>
    <path d="M30 70H690C690 250 560 372 440 380H280C160 372 30 250 30 70Z" fill="#FFFFFF"/>
    <path d="M44 150C70 262 160 330 240 356H480C560 330 650 262 676 150Z" fill="${C.teal}"/>
    <rect x="14" y="44" width="692" height="44" rx="22" fill="${C.deep}"/>
    <text x="360" y="276" font-family="${FONT}" font-size="78" font-weight="900" text-anchor="middle" letter-spacing="4" fill="${C.lime}">BAKSO</text>`)

const meatball = (d) =>
  shape(d, d, `<circle cx="${d / 2}" cy="${d / 2}" r="${d / 2 - 2}" fill="#8A6B55"/><ellipse cx="${d * 0.36}" cy="${d * 0.32}" rx="${d * 0.15}" ry="${d * 0.09}" fill="#C9AD97" transform="rotate(-30 ${d * 0.36} ${d * 0.32})"/>`)

const steam = () =>
  shape(120, 220, `<path d="M60 210C10 160 110 120 60 70C36 46 50 24 62 10" fill="none" stroke="${C.deep}" stroke-opacity="0.3" stroke-width="15" stroke-linecap="round"/>`)

const glow = (d, colour, alpha) =>
  shape(d, d, `<defs><radialGradient id="r"><stop offset="0" stop-color="${colour}" stop-opacity="${alpha}"/><stop offset="0.5" stop-color="${colour}" stop-opacity="${alpha * 0.32}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient></defs><rect width="${d}" height="${d}" fill="url(#r)"/>`)

// ---------- real UI ------------------------------------------------------

/** Cuts a region [left, top, width, height] of a mockup at the given scale, as PNG. Pixels are never edited. */
async function cut(file, [left, top, width, height], scale, radius = 22) {
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  const image = await sharp(path.join(MOCK, file)).extract({ left, top, width, height }).resize(w, h, { kernel: 'lanczos3' }).ensureAlpha().png().toBuffer()
  return sharp(image).composite([{ input: svg(w, h, `<rect width="${w}" height="${h}" rx="${radius * scale}" fill="#fff"/>`), blend: 'dest-in' }]).png().toBuffer()
}
const ui = async (...args) => sprite(await cut(...args))
async function uiCard(file, region, scale, radius = 22) {
  const image = await cut(file, region, scale, radius)
  const { width: w, height: h } = await sharp(image).metadata()
  const rim = svg(w, h, `<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="${radius * scale - 1}" fill="none" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="3"/>`)
  return lifted(await sharp(image).composite([{ input: rim }]).png().toBuffer())
}

/** Phone with an empty screen, plus the dashboard cards that rise into their real slots. */
async function phoneKit(width) {
  const k = width / 644
  const { input, height } = await lib.phone('home', width)
  const { data } = await sharp(path.join(MOCK, 'hero-phone.webp')).extract({ left: 190, top: 840, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const cover = svg(width, height, `<rect x="${21 * k}" y="${96 * k}" width="${600 * k}" height="${1197 * k}" fill="rgb(${data[0]},${data[1]},${data[2]})"/>`)
  const empty = await lifted(await sharp(input).composite([{ input: cover }]).png().toBuffer(), { blur: 50, dy: 30, alpha: 0.5 })
  const regions = [[203, 255, 554, 180], [203, 469, 554, 344], [203, 851, 554, 382], [203, 1271, 554, 166]]
  const pieces = []
  for (const r of regions) pieces.push({ sp: await ui('hero-phone.webp', r, k), dx: (r[0] + r[2] / 2 - 481) * k, dy: (r[1] + r[3] / 2 - 854) * k })
  return { empty, pieces, width, height }
}

async function logoTile(file, size) {
  const mark = await sharp(path.join(LOGOS, file), { density: 200 }).resize({ width: Math.round(size * 0.74), height: Math.round(size * 0.5), fit: 'inside' }).png().toBuffer()
  const base = svg(size, size, `<rect width="${size}" height="${size}" rx="${size * 0.24}" fill="#FFFFFF"/>`)
  return sprite(await sharp(base).composite([{ input: mark }]).png().toBuffer())
}

const appIcon = async (size) => lifted(await sharp((await lib.logo(size)).input).png().toBuffer())

module.exports = {
  C, EASE, KOIN, METER, koin, walkCycle, armMove, pick, rollCoin, dot, pill, pillPng, tagPill, bubble, bar, receipt, thirds, share, viewfinder, scanBar, flash,
  meter, pocketBack, pocketFront, bowl, meatball, steam, glow, cut, ui, uiCard, phoneKit, logoTile, appIcon, lifted,
}
