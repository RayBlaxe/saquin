// Shared visual system for the SaquIn promo kit (slides and video frames).
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')

const ROOT = path.join(__dirname, '..', '..')
const MARKETING = path.join(ROOT, 'marketing')
const ASSETS = path.join(MARKETING, 'assets')

const C = {
  deep: '#0C2126',
  teal: '#0F3D3E',
  lime: '#CCFF00',
  white: '#FFFFFF',
  muted: '#B6CBCB',
  card: '#121827',
  pink: '#F07886',
}

const FONT = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"

// The phone frame inside every public/mockups/*-phone.webp (960x1720).
const PHONE_FRAME = { left: 159, top: 146, width: 644, height: 1416 }
const PHONE_RADIUS = 96

const PHONES = {
  home: 'hero-phone.webp',
  splitbill: 'split-bill-phone.webp',
  advisor: 'ai-advisor-phone.webp',
}

// Regions of the mockups that are readable on their own, in mockup pixels.
const CARDS = {
  safeToSpend: { phone: 'home', left: 203, top: 469, width: 554, height: 344 },
  todayBudget: { phone: 'home', left: 203, top: 851, width: 554, height: 382 },
  allocation: { phone: 'home', left: 203, top: 1271, width: 554, height: 160 },
  splitTotal: { phone: 'splitbill', left: 203, top: 373, width: 554, height: 316 },
  splitSend: { phone: 'splitbill', left: 203, top: 721, width: 554, height: 392 },
  chat: { phone: 'advisor', left: 190, top: 340, width: 580, height: 528, border: false },
}

const escapeXml = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const svg = (width, height, body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`)

function textElement({ x, y, text, size, weight = 500, fill = C.white, anchor = 'start', tracking = 0 }) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${tracking}">${escapeXml(text)}</text>`
}

const widthCache = new Map()

/** Rendered width of a line of text, so overflow fails the build instead of shipping. */
async function measure({ text, size, weight = 500, tracking = 0 }) {
  const key = [text, size, weight, tracking].join('|')
  if (!widthCache.has(key)) {
    const body = textElement({ x: 20, y: size * 1.4, text, size, weight, tracking })
    const { info } = await sharp(svg(2600, Math.ceil(size * 2.2), body))
      .trim()
      .png()
      .toBuffer({ resolveWithObject: true })
    widthCache.set(key, info.width)
  }
  return widthCache.get(key)
}

/** Colour emoji. SVG text renders them as flat blobs, so they go through Pango instead. */
async function emoji(char, size) {
  const input = await sharp({ text: { text: char, font: `Apple Color Emoji ${size}`, rgba: true, dpi: 72 } })
    .trim()
    .resize({ height: size })
    .png()
    .toBuffer()
  const { width, height } = await sharp(input).metadata()
  return { input, width, height }
}

/** A full-canvas transparent layer: raw SVG shapes first, then measured text. */
async function textLayer(width, height, items, shapes = '') {
  for (const item of items) {
    const max = item.max ?? width - 144
    const actual = await measure(item)
    if (actual > max) throw new Error(`Text overflows (${actual}px > ${max}px): "${item.text}"`)
  }
  return sharp(svg(width, height, shapes + items.map(textElement).join(''))).png().toBuffer()
}

/** A pill-shaped label centred or left-aligned on (x, y = top). Returns SVG plus its width. */
async function pill({ x, y, text, size = 32, weight = 700, fill = C.lime, color = C.deep, anchor = 'start', padX = 32, height, stroke, max = 936 }) {
  const textWidth = await measure({ text, size, weight })
  const width = textWidth + padX * 2
  if (width > max) throw new Error(`Pill overflows (${width}px > ${max}px): "${text}"`)
  const h = height ?? Math.round(size * 2.1)
  const left = anchor === 'middle' ? x - width / 2 : x
  const shape = `<rect x="${left}" y="${y}" width="${width}" height="${h}" rx="${h / 2}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="2"` : ''}/>`
  const label = textElement({ x: left + width / 2, y: y + h / 2 + size * 0.35, text, size, weight, fill: color, anchor: 'middle' })
  return { svg: shape + label, width, height: h, left }
}

function background(width, height) {
  return sharp(
    svg(
      width,
      height,
      `<defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stop-color="${C.deep}"/><stop offset="1" stop-color="${C.teal}"/>
        </linearGradient>
        <radialGradient id="glow" cx="0.85" cy="0.08" r="0.65">
          <stop offset="0" stop-color="${C.lime}" stop-opacity="0.10"/><stop offset="1" stop-color="${C.lime}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg)"/><rect width="100%" height="100%" fill="url(#glow)"/>`
    )
  )
    .png()
    .toBuffer()
}

const roundedMask = (width, height, radius) =>
  svg(width, height, `<rect width="${width}" height="${height}" rx="${radius}" fill="#fff"/>`)

const rim = (width, height, radius) =>
  svg(
    width,
    height,
    `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${radius - 1}" fill="none" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="2"/>`
  )

/** The real-UI phone mockup cut out of its backdrop, at the requested width. */
async function phone(name, width) {
  const scale = width / PHONE_FRAME.width
  const height = Math.round(PHONE_FRAME.height * scale)
  const radius = Math.round(PHONE_RADIUS * scale)
  const screen = await sharp(path.join(ROOT, 'public/mockups', PHONES[name]))
    .extract(PHONE_FRAME)
    .resize(width, height)
    .ensureAlpha()
    .png()
    .toBuffer()
  const input = await sharp(screen)
    .composite([
      { input: roundedMask(width, height, radius), blend: 'dest-in' },
      { input: rim(width, height, radius), blend: 'over' },
    ])
    .png()
    .toBuffer()
  return { input, width, height }
}

/** A zoomed piece of real UI with rounded corners. */
async function card(name, width) {
  const { phone: source, border = true, ...region } = CARDS[name]
  const height = Math.round((region.height * width) / region.width)
  const radius = Math.round((24 * width) / region.width)
  const crop = await sharp(path.join(ROOT, 'public/mockups', PHONES[source]))
    .extract(region)
    .resize(width, height, { kernel: 'lanczos3' })
    .ensureAlpha()
    .png()
    .toBuffer()
  const layers = [{ input: roundedMask(width, height, radius), blend: 'dest-in' }]
  if (border) layers.push({ input: rim(width, height, radius), blend: 'over' })
  return { input: await sharp(crop).composite(layers).png().toBuffer(), width, height }
}

/** The laptop + tablet + phone shot, trimmed of its empty margins. */
async function devices(width) {
  const region = { left: 16, top: 84, width: 1424, height: 704 }
  const height = Math.round((region.height * width) / region.width)
  const crop = await sharp(path.join(ROOT, 'public/mockups/devices.webp'))
    .extract(region)
    .resize(width, height)
    .ensureAlpha()
    .png()
    .toBuffer()
  const input = await sharp(crop)
    .composite([
      { input: roundedMask(width, height, 28), blend: 'dest-in' },
      { input: rim(width, height, 28), blend: 'over' },
    ])
    .png()
    .toBuffer()
  return { input, width, height }
}

async function logo(size) {
  const input = await sharp(path.join(ASSETS, 'logo.svg'), { density: 288 }).resize(size, size).png().toBuffer()
  return { input, width: size, height: size }
}

/** Places an image, cutting off whatever falls below `bottom`. */
async function place(image, left, top, bottom) {
  const visible = Math.min(image.height, bottom - top)
  const input =
    visible < image.height
      ? await sharp(image.input).extract({ left: 0, top: 0, width: image.width, height: visible }).png().toBuffer()
      : image.input
  return { input, left: Math.round(left), top: Math.round(top) }
}

const ensureDir = (dir) => fs.mkdirSync(dir, { recursive: true })

module.exports = {
  ROOT,
  MARKETING,
  ASSETS,
  C,
  sharp,
  svg,
  textElement,
  measure,
  emoji,
  textLayer,
  pill,
  background,
  phone,
  card,
  devices,
  logo,
  place,
  ensureDir,
}
