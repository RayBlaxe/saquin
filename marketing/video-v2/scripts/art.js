// Everything that gets drawn: the coin mascot, props, and pieces of the real UI mockups.
const path = require('node:path')
const lib = require('../../scripts/lib')
const { sharp, svg, shape, sprite, text, pill, stamp, FONT } = require('./engine')

const C = { ...lib.C, limeDark: '#9CC700', green: '#56B68B', paper: '#F3F6F1' }
const MOCK = path.join(lib.ROOT, 'public/mockups')
const LOGOS = path.join(lib.ROOT, 'public/logos')

// ---------- mascot -------------------------------------------------------

/** "Si Koin": the money that keeps leaving without saying anything. */
function coin({ legs = 'stand', arm = 'rest', look = 0, mouth = 'smile', bindle = false } = {}) {
  const LEGS = {
    stand: 'M150 300V385M212 300V385',
    a: 'M150 300L108 380M212 300L262 368',
    b: 'M150 300L172 385M212 300L196 372',
  }
  const FEET = { stand: [[142, 390], [222, 390]], a: [[106, 388], [272, 374]], b: [[182, 390], [204, 380]] }
  const ARMS = {
    rest: 'M58 210L30 262M304 210L332 262',
    sneak: 'M62 220L26 186L44 146M300 220L340 190L326 150',
    salute: 'M58 210L30 262M304 200L346 146L268 104',
    wave1: 'M58 210L30 262M304 190L338 130L322 54',
    wave2: 'M58 210L30 262M304 190L346 134L354 62',
  }
  const HANDS = { rest: [332, 262], sneak: [326, 150], salute: [268, 104], wave1: [322, 54], wave2: [354, 62] }
  const MOUTH = {
    smile: 'M150 202Q181 232 212 202',
    shush: 'M172 212Q181 204 190 212',
    open: 'M152 198Q181 250 210 198Z',
  }
  const [hx, hy] = HANDS[arm]
  const bag = bindle
    ? `<path d="M96 290L10 52" stroke="#FFFFFF" stroke-width="13" stroke-linecap="round"/>
       <path d="M12 58C-10 74 -34 96 -34 124C-34 154 -12 168 14 168C40 168 60 152 60 124C60 96 34 74 12 58Z" fill="${C.pink}"/><path d="M12 62L-14 40M12 62L36 36" stroke="${C.pink}" stroke-width="18" stroke-linecap="round"/>
       <circle cx="-8" cy="124" r="8" fill="#FFFFFF"/><circle cx="18" cy="104" r="8" fill="#FFFFFF"/><circle cx="22" cy="142" r="8" fill="#FFFFFF"/>`
    : ''
  return shape(
    470,
    410,
    `<g transform="translate(40 0)">${bag}
    <path d="${LEGS[legs]}" stroke="#FFFFFF" stroke-width="15" stroke-linecap="round" fill="none"/>
    ${FEET[legs].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="27" ry="14" fill="#FFFFFF"/>`).join('')}
    <circle cx="181" cy="180" r="134" fill="${C.limeDark}"/><circle cx="181" cy="172" r="130" fill="${C.lime}"/>
    <circle cx="181" cy="172" r="108" fill="none" stroke="${C.limeDark}" stroke-width="7"/>
    <path d="${ARMS[arm]}" stroke="#FFFFFF" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <circle cx="${hx}" cy="${hy}" r="15" fill="#FFFFFF"/>
    <ellipse cx="146" cy="146" rx="25" ry="32" fill="#FFFFFF"/><ellipse cx="216" cy="146" rx="25" ry="32" fill="#FFFFFF"/>
    <circle cx="${146 + look * 11}" cy="150" r="14" fill="${C.deep}"/><circle cx="${216 + look * 11}" cy="150" r="14" fill="${C.deep}"/>
    <path d="${MOUTH[mouth]}" stroke="${C.deep}" stroke-width="9" stroke-linecap="round" fill="${mouth === 'open' ? C.deep : 'none'}"/>
    <text x="181" y="258" font-family="${FONT}" font-size="34" font-weight="900" text-anchor="middle" fill="${C.deep}">Rp</text></g>`
  )
}

/** Speech bubble with its tail at the bottom left (or right). */
async function bubble(value, size, { tail = 'left', fill = '#FFFFFF', color = C.deep } = {}) {
  const label = await text(value, size, { fill: color, weight: 800, tracking: 0 })
  const w = label.w + size * 1.3
  const h = size * 1.9
  const tx = tail === 'left' ? size * 0.9 : w - size * 0.9
  const dir = tail === 'left' ? -1 : 1
  const base = await shape(
    Math.ceil(w),
    Math.ceil(h + size * 0.6),
    `<rect width="${w}" height="${h}" rx="${h * 0.42}" fill="${fill}"/>
     <path d="M${tx - size * 0.35} ${h - 4}L${tx + dir * size * 0.35} ${h + size * 0.55}L${tx + size * 0.4} ${h - 4}Z" fill="${fill}"/>`
  )
  stamp(base, label, Math.round((w - label.w) / 2), Math.round((h - label.h) / 2))
  return base
}

const ghostCoin = () =>
  shape(
    280,
    280,
    `<circle cx="140" cy="140" r="126" fill="none" stroke="${C.muted}" stroke-width="9" stroke-dasharray="30 22"/>
     <text x="140" y="190" font-family="${FONT}" font-size="140" font-weight="900" text-anchor="middle" fill="${C.muted}">?</text>`
  )

const miniCoin = () =>
  shape(
    96,
    96,
    `<circle cx="48" cy="50" r="44" fill="${C.limeDark}"/><circle cx="48" cy="46" r="43" fill="${C.lime}"/>
     <text x="48" y="59" font-family="${FONT}" font-size="36" font-weight="900" text-anchor="middle" fill="${C.deep}">Rp</text>`
  )

// ---------- props --------------------------------------------------------

/**
 * The receipt behind the split-bill mockup: 28.000 + 20.000 + 30.000 + 10% = Rp 85.800,
 * which is exactly the total and the three portions shown in split-bill-phone.webp.
 */
function receipt({ crumpled }) {
  const w = 620
  const h = 800
  const rows = [['Sate ayam', '28.000'], ['Nasi goreng', '20.000'], ['Sate kambing', '30.000'], ['Pajak 10%', '7.800']]
  const mono = (x, y, value, size, anchor = 'start', weight = 400) =>
    `<text x="${x}" y="${y}" font-family="Menlo, monospace" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="#1B2A2E">${value}</text>`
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
      ].map(([p, a]) => `<polygon points="${p}" fill="#0C2126" opacity="${a}"/>`).join('') +
      '<path d="M44 34L190 260L330 470L410 748M586 22L420 230L190 260L20 460M420 230L602 470L330 470L190 752" stroke="#FFFFFF" stroke-width="4" opacity="0.9" fill="none"/>'
    : ''
  const body =
    mono(310, 112, 'WARUNG SATE', 44, 'middle', 700) + mono(310, 162, 'PAK KUMIS', 44, 'middle', 700) +
    mono(310, 210, '28 Des 2026', 27, 'middle') +
    '<path d="M74 244H546M74 556H546" stroke="#1B2A2E" stroke-width="3" stroke-dasharray="12 9"/>' +
    rows.map(([a, b], i) => mono(74, 306 + i * 64, a, 34) + mono(546, 306 + i * 64, b, 34, 'end')).join('') +
    mono(74, 628, 'TOTAL', 46, 'start', 700) + mono(546, 628, '85.800', 46, 'end', 700) +
    mono(310, 712, 'terima kasih', 27, 'middle')
  return shape(w, h, `<path d="${outline}" fill="${crumpled ? '#E4E9E1' : C.paper}"/>${body}${creases}`)
}

const viewfinder = (w, h) => {
  const k = 90
  return shape(
    w,
    h,
    `<path d="M8 ${k}V8H${k}M${w - k} 8H${w - 8}V${k}M${w - 8} ${h - k}V${h - 8}H${w - k}M${k} ${h - 8}H8V${h - k}" fill="none" stroke="${C.lime}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>`
  )
}

const scanBar = (w) =>
  shape(
    w,
    130,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.lime}" stop-opacity="0"/><stop offset="1" stop-color="${C.lime}" stop-opacity="0.45"/></linearGradient></defs>
     <rect width="${w}" height="122" fill="url(#g)"/><rect y="120" width="${w}" height="10" rx="5" fill="${C.lime}"/>`
  )

const bowl = () =>
  shape(
    720,
    420,
    `<ellipse cx="360" cy="392" rx="190" ry="24" fill="#0C2126" opacity="0.18"/>
     <path d="M30 70H690C690 250 560 372 440 380H280C160 372 30 250 30 70Z" fill="#FFFFFF"/>
     <path d="M44 150C70 262 160 330 240 356H480C560 330 650 262 676 150Z" fill="${C.teal}"/>
     <rect x="14" y="44" width="692" height="44" rx="22" fill="${C.deep}"/>
     <text x="360" y="272" font-family="${FONT}" font-size="78" font-weight="900" text-anchor="middle" letter-spacing="4" fill="${C.lime}">BAKSO</text>`
  )

const meatball = (d) =>
  shape(d, d, `<circle cx="${d / 2}" cy="${d / 2}" r="${d / 2 - 2}" fill="#8A6B55"/><ellipse cx="${d * 0.36}" cy="${d * 0.32}" rx="${d * 0.15}" ry="${d * 0.09}" fill="#C9AD97" transform="rotate(-30 ${d * 0.36} ${d * 0.32})"/>`)

const steam = () =>
  shape(120, 220, `<path d="M60 210C10 160 110 120 60 70C36 46 50 24 62 10" fill="none" stroke="#0C2126" stroke-opacity="0.35" stroke-width="16" stroke-linecap="round"/>`)

const strike = (w, color = C.pink, thick = 18) => shape(w, thick, `<rect width="${w}" height="${thick}" rx="${thick / 2}" fill="${color}"/>`)

const ring = (w, h, r = 28, color = C.lime, thick = 9) =>
  shape(w, h, `<rect x="${thick / 2}" y="${thick / 2}" width="${w - thick}" height="${h - thick}" rx="${r}" fill="none" stroke="${color}" stroke-width="${thick}"/>`)

const ripple = () => shape(220, 220, `<circle cx="110" cy="110" r="96" fill="#FFFFFF" fill-opacity="0.28" stroke="#FFFFFF" stroke-width="10"/>`)

const dot = (d) => shape(d, d, `<circle cx="${d / 2}" cy="${d / 2}" r="${d / 2}" fill="${C.muted}"/>`)

const flash = () => shape(1080, 1920, '<rect width="1080" height="1920" fill="#FFFFFF"/>')

const panel = (w, h, r, fill) => shape(w, h, `<rect width="${w}" height="${h}" rx="${r}" fill="${fill}"/><rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="${r}" fill="none" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="3"/>`)

// ---------- real UI ------------------------------------------------------

/** Cuts a region [left, top, width, height] of a mockup at the given scale, as PNG. */
async function cut(file, [left, top, width, height], scale, radius = 20) {
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  const image = await sharp(path.join(MOCK, file)).extract({ left, top, width, height }).resize(w, h, { kernel: 'lanczos3' }).ensureAlpha().png().toBuffer()
  return sharp(image)
    .composite([{ input: svg(w, h, `<rect width="${w}" height="${h}" rx="${radius * scale}" fill="#fff"/>`), blend: 'dest-in' }])
    .png()
    .toBuffer()
}

const ui = async (...args) => sprite(await cut(...args))

/** Breaks a PNG into three jagged full-size shards that reassemble perfectly. */
async function shards(png) {
  const { width: w, height: h } = await sharp(png).metadata()
  const edge = (x) => [[x + 30, 0], [x - 26, h * 0.2], [x + 34, h * 0.4], [x - 30, h * 0.62], [x + 22, h * 0.82], [x - 12, h]]
  const a = edge(w * 0.34)
  const b = edge(w * 0.67)
  const polygons = [[[0, 0], ...a, [0, h]], [...a, ...[...b].reverse()], [[w, 0], ...b, [w, h]]]
  return Promise.all(
    polygons.map(async (p) =>
      sprite(await sharp(png).composite([{ input: svg(w, h, `<polygon points="${p.map((q) => q.join(',')).join(' ')}" fill="#fff"/>`), blend: 'dest-in' }]).png().toBuffer())
    )
  )
}

/** Phone with an empty screen plus the UI pieces that fly into it. */
async function phoneKit(width) {
  const k = width / 644
  const { input, height } = await lib.phone('home', width)
  const { data } = await sharp(path.join(MOCK, 'hero-phone.webp')).extract({ left: 190, top: 840, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const cover = svg(width, height, `<rect x="${21 * k}" y="${96 * k}" width="${600 * k}" height="${1197 * k}" fill="rgb(${data[0]},${data[1]},${data[2]})"/>`)
  const empty = await sprite(await sharp(input).composite([{ input: cover }]).png().toBuffer())
  const regions = [[203, 255, 554, 180], [203, 469, 554, 344], [203, 851, 554, 382], [203, 1271, 554, 166]]
  const pieces = []
  for (const r of regions) {
    pieces.push({ sp: await ui('hero-phone.webp', r, k), dx: (r[0] + r[2] / 2 - 481) * k, dy: (r[1] + r[3] / 2 - 854) * k })
  }
  return { empty, pieces }
}

async function logoTile(file, size) {
  const mark = await sharp(path.join(LOGOS, file), { density: 200 }).resize({ width: Math.round(size * 0.74), height: Math.round(size * 0.5), fit: 'inside' }).png().toBuffer()
  const base = svg(size, size, `<rect width="${size}" height="${size}" rx="${size * 0.24}" fill="#FFFFFF"/>`)
  return sprite(await sharp(base).composite([{ input: mark }]).png().toBuffer())
}

const appIcon = async (size) => sprite((await lib.logo(size)).input)

// ---------- backgrounds --------------------------------------------------

const rgb = (body) => sharp(svg(1080, 1920, body)).removeAlpha().raw().toBuffer()
const gradient = (from, to) =>
  rgb(`<defs><linearGradient id="b" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#b)"/>`)

const backgrounds = async () => ({
  deep: await gradient(C.deep, '#0E2F33'),
  teal: await gradient('#0E3234', '#134A4B'),
  lime: await rgb(`<rect width="1080" height="1920" fill="${C.lime}"/>`),
  duel: await rgb(`<rect width="1080" height="1920" fill="${C.lime}"/><rect y="930" width="1080" height="990" fill="${C.deep}"/>`),
})

module.exports = {
  C, coin, bubble, ghostCoin, miniCoin, receipt, viewfinder, scanBar, bowl, meatball, steam, strike, ring, ripple, dot, flash, panel,
  cut, ui, shards, phoneKit, logoTile, appIcon, backgrounds, pill,
}
