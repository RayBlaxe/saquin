// Builds the social profile kit. Run from the repo root: node marketing/profile/scripts/make-profile-kit.js
// Reuses the promo kit's visual system (read-only) so profiles and slides stay one family.
const fs = require('node:fs')
const path = require('node:path')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const icons = require('lucide-react')
const { MARKETING, ASSETS, C, sharp, svg, textElement, measure, pill, background, phone, logo, ensureDir } = require('../../scripts/lib')
const { block } = require('./read-bios')

const OUT = path.join(MARKETING, 'profile')
const TAGLINE = 'Saku pintar, catatan rapi.'
const PRICE = 'Sekali bayar Rp 15.000 · akses selamanya'
const DOMAIN = 'saquin.rapikan.id'
const HANDLE = '@saquinapp' // placeholder until availability is checked

// ---------- helpers ----------

/** Text box from the baseline, so layout mistakes fail the build. */
async function box(item) {
  const width = await measure(item)
  const left = item.anchor === 'middle' ? item.x - width / 2 : item.anchor === 'end' ? item.x - width : item.x
  return { left, right: left + width, top: item.y - item.size * 0.8, bottom: item.y + item.size * 0.25, text: item.text }
}

const inside = (b, area) => b.left >= area.left && b.right <= area.right && b.top >= area.top && b.bottom <= area.bottom
const hits = (b, area) => b.left < area.right && b.right > area.left && b.top < area.bottom && b.bottom > area.top

function check(name, boxes, safe, blocked) {
  for (const b of boxes) {
    if (!inside(b, safe)) throw new Error(`${name}: "${b.text}" leaves the safe area ${JSON.stringify(b)}`)
    if (blocked && hits(b, blocked)) throw new Error(`${name}: "${b.text}" sits under the avatar`)
  }
}

const boxOfPill = (p, y, text) => ({ left: p.left, right: p.left + p.width, top: y, bottom: y + p.height, text })

const layer = (w, h, body) => ({ input: svg(w, h, body), left: 0, top: 0 })

async function save(image, file) {
  const target = path.join(OUT, file)
  ensureDir(path.dirname(target))
  await image.removeAlpha().png({ compressionLevel: 9 }).toFile(target)
  console.log(`profile/${file}`)
}

const canvas = async (w, h, layers) => sharp(await background(w, h)).composite(layers)

/** Logo + wordmark, centred on `cx`. */
async function lockup({ cx, top, mark, size, gap }) {
  const word = { text: 'SaquIn', size, weight: 800, tracking: -2 }
  const width = mark + gap + (await measure(word))
  const left = Math.round(cx - width / 2)
  const item = { ...word, x: left + mark + gap, y: Math.round(top + mark / 2 + size * 0.36) }
  return {
    image: { input: (await logo(mark)).input, left, top },
    text: textElement(item),
    boxes: [await box(item), { left, right: left + mark, top, bottom: top + mark, text: 'logo' }],
  }
}

async function phoneAt(name, width, left, top, height) {
  const shot = await phone(name, width)
  const visible = Math.min(shot.height, height - top)
  const input = await sharp(shot.input).extract({ left: 0, top: 0, width: shot.width, height: visible }).png().toBuffer()
  return { input, left, top }
}

// ---------- avatars ----------

// The glyph from public/icons/icon.svg, in brand lime, without the rounded square
// because every platform crops the avatar itself.
const GLYPH =
  'M340 176C322 147 292 133 254 133C206 133 172 160 172 197C172 236 206 247 256 257C310 268 342 283 342 317C342 354 307 379 256 379C217 379 187 365 170 336'

async function avatars() {
  // Scale 1.12 keeps the stroke inside a circle of radius 0.35 x width (safe circle 0.36).
  const art = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="1024" height="1024">
      <defs><radialGradient id="g" cx="0.5" cy="0.42" r="0.72">
        <stop offset="0" stop-color="${C.teal}"/><stop offset="1" stop-color="${C.deep}"/>
      </radialGradient></defs>
      <rect width="512" height="512" fill="url(#g)"/>
      <path transform="translate(256 256) scale(1.12) translate(-256 -256)" d="${GLYPH}" fill="none" stroke="${C.lime}" stroke-width="62" stroke-linecap="round"/>
    </svg>`
  )
  const master = await sharp(art).resize(1024, 1024).png().toBuffer()
  for (const size of [1024, 512, 256]) await save(sharp(master).resize(size, size), `avatar-${size}.png`)
}

// ---------- banners ----------

async function xBanner() {
  const [w, h, cx] = [1500, 500, 720]
  const head = await lockup({ cx, top: 66, mark: 88, size: 82, gap: 24 })
  const tagline = { x: cx, y: 224, text: TAGLINE, size: 40, weight: 600, anchor: 'middle' }
  const url = { x: cx, y: 404, text: DOMAIN, size: 32, weight: 700, fill: C.lime, anchor: 'middle' }
  const price = await pill({ x: cx, y: 256, text: PRICE, size: 30, height: 70, anchor: 'middle', max: 700 })

  check(
    'x-banner',
    [...head.boxes, await box(tagline), await box(url), boxOfPill(price, 256, PRICE)],
    { left: 150, right: 1350, top: 40, bottom: 460 },
    { left: 0, right: 390, top: 330, bottom: 500 }
  )
  const shot = await phoneAt('home', 236, 1134, 60, h)
  await save(await canvas(w, h, [layer(w, h, head.text + price.svg + textElement(tagline) + textElement(url)), head.image, shot]), 'x-banner.png')
}

async function threadsBanner() {
  const [w, h, cx] = [1500, 500, 750]
  const head = await lockup({ cx, top: 76, mark: 96, size: 90, gap: 26 })
  const items = [
    { x: cx, y: 258, text: TAGLINE, size: 44, weight: 600, anchor: 'middle' },
    { x: cx, y: 340, text: PRICE, size: 34, weight: 700, fill: C.lime, anchor: 'middle' },
    { x: cx, y: 412, text: DOMAIN, size: 30, weight: 500, fill: C.muted, anchor: 'middle' },
  ]
  // Everything sits in the middle 800px, so a side crop loses nothing.
  check('threads-banner', [...head.boxes, ...(await Promise.all(items.map(box)))], { left: 350, right: 1150, top: 60, bottom: 440 })
  await save(await canvas(w, h, [layer(w, h, head.text + items.map(textElement).join('')), head.image]), 'threads-banner.png')
}

async function youtubeBanner() {
  const [w, h, cx] = [2048, 1152, 1024]
  const safe = { left: (w - 1235) / 2, right: (w + 1235) / 2, top: (h - 338) / 2, bottom: (h + 338) / 2 }
  const head = await lockup({ cx, top: 414, mark: 88, size: 84, gap: 24 })
  const tagline = { x: cx, y: 556, text: TAGLINE, size: 40, weight: 600, anchor: 'middle' }
  const price = await pill({ x: cx, y: 584, text: PRICE, size: 32, height: 68, anchor: 'middle', max: 800 })

  const labels = ['AI Advisor', 'Split Bill', '60+ bank & e-wallet', DOMAIN]
  const chip = (x, text) => {
    const isUrl = text === DOMAIN
    return pill({ x, y: 682, text, size: 24, height: 54, padX: 24, fill: isUrl ? 'none' : C.card, color: isUrl ? C.lime : C.white, stroke: isUrl ? C.lime : undefined })
  }
  const widths = await Promise.all(labels.map(async (text) => (await chip(0, text)).width))
  let x = cx - (widths.reduce((sum, v) => sum + v, 0) + 14 * (labels.length - 1)) / 2
  let chips = ''
  const chipBoxes = []
  for (const [i, text] of labels.entries()) {
    const made = await chip(x, text)
    chips += made.svg
    chipBoxes.push(boxOfPill(made, 682, text))
    x += widths[i] + 14
  }

  check('youtube-banner', [...head.boxes, await box(tagline), boxOfPill(price, 584, PRICE), ...chipBoxes], safe)
  // Phones sit outside the mobile crop and fit whole inside the desktop strip (y 407-745).
  const left = await phoneAt('home', 148, 190, 414, h)
  const right = await phoneAt('splitbill', 148, w - 190 - 148, 414, h)
  await save(await canvas(w, h, [layer(w, h, head.text + textElement(tagline) + price.svg + chips), head.image, left, right]), 'youtube-banner.png')
}

// ---------- highlight covers ----------

const HIGHLIGHTS = [
  ['01-fitur', 'Fitur', 'LayoutGrid'],
  ['02-harga', 'Harga', 'Tag'],
  ['03-cara-bayar', 'Cara Bayar', 'QrCode'],
  ['04-split-bill', 'Split Bill', 'Users'],
  ['05-tanya', 'Tanya', 'MessageCircleQuestion'],
]

async function highlights() {
  const size = 1080
  for (const [file, label, name] of HIGHLIGHTS) {
    if (!icons[name]) throw new Error(`Missing lucide icon ${name}`)
    const icon = Buffer.from(renderToStaticMarkup(React.createElement(icons[name], { size: 300, color: C.lime, strokeWidth: 1.75 })))
    const item = { x: size / 2, y: 748, text: label, size: 80, weight: 800, anchor: 'middle', tracking: -1 }
    const b = await box(item)
    // Instagram shows the centre circle: both bottom corners of the label must be inside it.
    const reach = Math.hypot(Math.max(size / 2 - b.left, b.right - size / 2), b.bottom - size / 2)
    if (reach > size * 0.36) throw new Error(`Highlight label "${label}" leaves the safe circle (${Math.round(reach)}px)`)
    const input = await sharp(icon).png().toBuffer()
    await save(await canvas(size, size, [{ input, left: 390, top: 300 }, layer(size, size, textElement(item))]), `highlights/${file}.png`)
  }
}

// ---------- platform previews ----------

// Neutral colours that approximate each platform's own UI (not SaquIn tokens).
const UI = { bg: '#000000', surface: '#101010', line: '#2F3336', text: '#F2F2F2', dim: '#8B8F94', link: '#4DA3FF' }

async function wrap(text, size, max, weight = 500) {
  const lines = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (line && (await measure({ text: next, size, weight })) > max) {
        lines.push(line)
        line = word
      } else line = next
    }
    lines.push(line)
  }
  return lines
}

/** Wrapped paragraph; returns the SVG and the baseline for whatever follows. */
async function paragraph(text, { x, y, size = 24, max, fill = UI.text, weight = 500, leading = 1.45, anchor = 'start' }) {
  // The preview renderer draws emoji as blobs, so they are left out of the mockups.
  const lines = await wrap(text.replace(/\p{Extended_Pictographic}/gu, '').trim(), size, max, weight)
  const step = Math.round(size * leading)
  return {
    svg: lines.map((line, i) => textElement({ x, y: y + i * step, text: line, size, weight, fill, anchor })).join(''),
    next: y + lines.length * step,
  }
}

const t = (x, y, text, size, extra = {}) => textElement({ x, y, text, size, fill: UI.text, ...extra })
const line = (x1, y, x2) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${UI.line}" stroke-width="1"/>`

async function circle(file, size, left, top, ring = UI.bg, border = 6) {
  const art = await sharp(path.join(OUT, file)).resize(size, size).ensureAlpha().png().toBuffer()
  const input = await sharp(art)
    .composite([{ input: svg(size, size, `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/>`), blend: 'dest-in' }])
    .png()
    .toBuffer()
  const outer = size + border * 2
  const back = svg(outer, outer, `<circle cx="${outer / 2}" cy="${outer / 2}" r="${outer / 2}" fill="${ring}"/>`)
  return [
    { input: back, left: left - border, top: top - border },
    { input, left, top },
  ]
}

async function picture(input, width, height, radius = 0) {
  const resized = await sharp(input).resize(width, height).ensureAlpha().png().toBuffer()
  if (!radius) return resized
  return sharp(resized)
    .composite([{ input: svg(width, height, `<rect width="${width}" height="${height}" rx="${radius}" fill="#fff"/>`), blend: 'dest-in' }])
    .png()
    .toBuffer()
}

const blank = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: UI.bg } })

async function previewX() {
  const [w, h] = [1200, 700]
  const bio = await paragraph(block('X (Twitter)', 'Bio'), { x: 40, y: 570, size: 23, max: 1120 })
  const body =
    t(40, 508, block('X (Twitter)', 'Nama tampilan'), 34, { weight: 800 }) +
    t(40, 540, HANDLE, 22, { fill: UI.dim }) +
    bio.svg +
    t(40, bio.next + 10, `Indonesia  ·  ${DOMAIN}`, 22, { fill: UI.link }) +
    `<rect x="1010" y="420" width="150" height="48" rx="24" fill="${UI.text}"/>` +
    t(1085, 452, 'Ikuti', 22, { weight: 700, fill: UI.bg, anchor: 'middle' })
  if (bio.next + 20 > h) throw new Error('preview-x: bio runs off the canvas')
  const banner = await picture(path.join(OUT, 'x-banner.png'), 1200, 400)
  await save(blank(w, h).composite([{ input: banner, left: 0, top: 0 }, layer(w, h, body), ...(await circle('avatar-512.png', 190, 40, 270))]), 'preview-x.png')
}

async function previewThreads() {
  const [w, h] = [1200, 700]
  const x = 240
  const bio = await paragraph(block('Threads', 'Bio'), { x, y: 150, size: 22, max: 560 })
  const linkY = bio.next + 8
  const tabY = linkY + 58
  const postY = tabY + 48
  const imageTop = postY + 14
  if (imageTop + 240 > h - 8) throw new Error('preview-threads: pinned post runs off the canvas')
  const tabs = ['Threads', 'Balasan', 'Media', 'Repost']
    .map((label, i) => t(x + 90 + i * 180, tabY, label, 21, { weight: 700, fill: i ? UI.dim : UI.text, anchor: 'middle' }))
    .join('')
  const body =
    t(x, 72, block('Threads', 'Nama tampilan'), 34, { weight: 800 }) +
    t(x, 108, HANDLE.slice(1), 22) +
    bio.svg +
    t(x, linkY, DOMAIN, 22, { fill: UI.link }) +
    tabs +
    line(x, tabY + 16, x + 720) +
    `<line x1="${x}" y1="${tabY + 16}" x2="${x + 180}" y2="${tabY + 16}" stroke="${UI.text}" stroke-width="2"/>` +
    t(x, postY, 'Disematkan · Gajian kemarin, kok tinggal segini?', 21)
  const banner = await picture(path.join(OUT, 'threads-banner.png'), 720, 240, 16)
  await save(blank(w, h).composite([layer(w, h, body), ...(await circle('avatar-512.png', 120, 840, 44)), { input: banner, left: x, top: imageTop }]), 'preview-threads.png')
}

async function previewYoutube() {
  const [w, h] = [1200, 800]
  const source = path.join(OUT, 'youtube-banner.png')
  const desktop = await picture(await sharp(source).extract({ left: 0, top: 407, width: 2048, height: 338 }).png().toBuffer(), 1152, 190, 16)
  const mobile = await picture(await sharp(source).extract({ left: 407, top: 407, width: 1235, height: 338 }).png().toBuffer(), 640, 175, 12)
  const description = block('YouTube', 'Deskripsi')
  const intro = await paragraph(description.split('\n\n')[1].split('. Di channel')[0] + '.', { x: 236, y: 344, size: 21, max: 920, fill: UI.dim })
  const body =
    t(236, 272, block('YouTube', 'Nama channel'), 40, { weight: 800 }) +
    t(236, 308, `${HANDLE}  ·  ${DOMAIN}`, 21, { fill: UI.dim }) +
    intro.svg +
    `<rect x="236" y="${intro.next - 4}" width="160" height="46" rx="23" fill="${UI.text}"/>` +
    t(316, intro.next + 26, 'Subscribe', 21, { weight: 700, fill: UI.bg, anchor: 'middle' }) +
    ['Beranda', 'Video', 'Shorts', 'Playlist'].map((label, i) => t(24 + i * 130, 500, label, 22, { weight: 700, fill: i ? UI.dim : UI.text })).join('') +
    line(24, 520, 1176) +
    t(600, 566, 'Potongan banner di HP (area aman 1235×338)', 20, { fill: UI.dim, anchor: 'middle' })
  if (intro.next + 46 > 470) throw new Error('preview-youtube: description collides with tabs')
  await save(
    blank(w, h).composite([
      { input: desktop, left: 24, top: 24 },
      layer(w, h, body),
      ...(await circle('avatar-512.png', 176, 32, 236)),
      { input: mobile, left: 280, top: 590 },
    ]),
    'preview-youtube.png'
  )
}

async function previewInstagram() {
  const [w, h] = [1200, 800]
  const bio = await paragraph(block('Instagram', 'Bio'), { x: 250, y: 108, size: 21, max: 700 })
  const linkY = bio.next + 4
  if (linkY > 262) throw new Error('preview-ig: bio collides with highlights')
  let labels = ''
  const rings = []
  for (const [i, [file, label]] of HIGHLIGHTS.entries()) {
    const left = 260 + i * 144
    rings.push(...(await circle(`highlights/${file}.png`, 96, left, 290, UI.line, 4)))
    labels += t(left + 48, 416, label, 18, { anchor: 'middle' })
  }
  const body =
    t(250, 56, HANDLE.slice(1), 28, { weight: 700 }) +
    t(250, 84, block('Instagram', 'Nama tampilan'), 20, { weight: 700 }) +
    bio.svg +
    t(250, linkY, DOMAIN, 21, { fill: UI.link }) +
    labels +
    line(100, 440, 1100)
  const grid = []
  for (const [i, file] of ['01-hook.png', '03-dashboard.png', '04-splitbill.png'].entries()) {
    const input = await picture(path.join(MARKETING, 'slides', file), 264, 330)
    grid.push({ input, left: 200 + i * 268, top: 454 })
  }
  await save(blank(w, h).composite([layer(w, h, body), ...(await circle('avatar-512.png', 150, 64, 48, UI.line, 4)), ...rings, ...grid]), 'preview-ig.png')
}

async function main() {
  if (!fs.existsSync(path.join(ASSETS, 'logo.svg'))) throw new Error('marketing/assets/logo.svg is missing')
  await avatars()
  await xBanner()
  await threadsBanner()
  await youtubeBanner()
  await highlights()
  await previewX()
  await previewThreads()
  await previewYoutube()
  await previewInstagram()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
