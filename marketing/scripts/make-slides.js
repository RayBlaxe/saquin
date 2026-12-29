// Builds the 7-slide carousel (1080x1350). Run: node marketing/scripts/make-slides.js
const path = require('node:path')
const { MARKETING, ASSETS, C, sharp, measure, emoji, textLayer, pill, background, phone, card, devices, logo, place, ensureDir } = require('./lib')

const W = 1080
const H = 1350
const PAD = 72
const CONTENT_BOTTOM = 1235
const OUT = path.join(MARKETING, 'slides')

const eyebrow = (text) => ({ x: PAD, y: 104, text, size: 28, weight: 700, fill: C.lime, tracking: 3, max: 760 })

const headline = (lines, { y = 210, size = 84, x = PAD, anchor = 'start' } = {}) =>
  lines.map((text, i) => ({ x, y: y + i * Math.round(size * 1.13), text, size, weight: 800, tracking: -2, anchor }))

const sub = (text, y, extra = {}) => ({ x: PAD, y, text, size: 33, weight: 500, fill: C.muted, ...extra })

const footerItems = (page) => [
  { x: PAD + 64, y: 1298, text: 'SaquIn', size: 30, weight: 700, max: 200 },
  { x: W - PAD, y: 1298, text: 'saquin.rapikan.id', size: 30, weight: 600, fill: C.lime, anchor: 'end', max: 400 },
  { x: W - PAD, y: 104, text: `${page}/7`, size: 26, weight: 600, fill: C.muted, anchor: 'end', max: 80 },
]
const footerLine = `<line x1="${PAD}" y1="1236" x2="${W - PAD}" y2="1236" stroke="#FFFFFF" stroke-opacity="0.12" stroke-width="2"/>`

const centred = (image, top) => place(image, (W - image.width) / 2, top, CONTENT_BOTTOM)

const slides = [
  {
    file: '01-hook.png',
    async build() {
      const badge = await pill({ x: PAD, y: 480, text: 'Sekali bayar Rp 15.000', size: 36, height: 78 })
      return {
        images: [await centred(await phone('home', 540), 608)],
        shapes: badge.svg,
        text: [eyebrow('PROMO PELUNCURAN'), ...headline(['Catatan keuangan', 'rapi, tanpa', 'langganan.'], { y: 222, size: 94 })],
      }
    },
  },
  {
    file: '02-relate.png',
    async build() {
      const pains = ['Jajan kecil lupa dicatat', 'Budget bocor, sadarnya telat', 'Split bill ribet ngitungnya']
      const marks = pains
        .map((_, i) => {
          const cy = 420 + i * 70
          return `<path d="M${PAD + 4} ${cy - 12}l24 24M${PAD + 28} ${cy - 12}l-24 24" stroke="${C.pink}" stroke-width="7" stroke-linecap="round"/>`
        })
        .join('')
      const lines = headline(['Uang habis ke', 'mana aja?'], { y: 222, size: 94 })
      const face = await emoji('🤔', 92)
      const faceLeft = PAD + (await measure(lines[1])) + 28
      return {
        images: [
          await centred(await card('todayBudget', 800), 640),
          { input: face.input, left: faceLeft, top: lines[1].y - 80 },
        ],
        shapes: marks,
        text: [
          eyebrow('RELATE NGGAK?'),
          ...lines,
          ...pains.map((text, i) => ({ x: PAD + 58, y: 434 + i * 70, text, size: 40, weight: 600, max: 870 })),
        ],
      }
    },
  },
  {
    file: '03-dashboard.png',
    async build() {
      const top = await card('safeToSpend', 800)
      const bottom = await card('allocation', 800)
      return {
        images: [await centred(top, 440), await centred(bottom, 440 + top.height + 24)],
        text: [
          eyebrow('ANGGARAN HARIAN'),
          ...headline(['Tahu batas jajan', 'hari ini.']),
          sub('Dihitung dari sisa anggaranmu, plus metode 50/30/20.', 390),
        ],
      }
    },
  },
  {
    file: '04-splitbill.png',
    async build() {
      let x = PAD
      let shapes = ''
      for (const [i, text] of ['1  Foto struk', '2  Pilih pesanan', '3  Kirim tagihan'].entries()) {
        const chip = await pill({
          x,
          y: 372,
          text,
          size: 30,
          height: 68,
          padX: 28,
          fill: i === 2 ? C.lime : C.card,
          color: i === 2 ? C.deep : C.white,
        })
        shapes += chip.svg
        x += chip.width + 18
      }
      if (x - 18 > W - PAD) throw new Error('Split bill steps overflow the row')
      return {
        images: [await centred(await card('splitSend', 860), 556)],
        shapes,
        text: [
          eyebrow('SPLIT BILL'),
          ...headline(['Patungan tanpa', 'drama hitungan.']),
          sub('Tagihannya dikirim lewat WhatsApp atau email.', 510),
        ],
      }
    },
  },
  {
    file: '05-advisor.png',
    async build() {
      return {
        images: [await centred(await card('chat', 760), 476)],
        text: [
          eyebrow('AI ADVISOR + SCAN STRUK'),
          ...headline(['Boros di mana?', 'Tanya aja.']),
          sub('Dijawab dari catatanmu sendiri. Bisa catat lewat chat,', 390),
          sub('dan foto struk bisa jadi transaksi.', 434),
          { x: W / 2, y: 1212, text: 'AI Advisor didukung Google Gemini', size: 23, fill: C.muted, anchor: 'middle' },
        ],
      }
    },
  },
  {
    file: '06-wallets.png',
    async build() {
      const rows = [
        ['BCA', 'Mandiri', 'BNI', 'BRI', 'SeaBank', 'Bank Jago'],
        ['GoPay', 'OVO', 'DANA', 'ShopeePay', '+ lainnya'],
      ]
      let shapes = ''
      for (const [row, names] of rows.entries()) {
        let x = PAD
        for (const text of names) {
          const last = text === '+ lainnya'
          const chip = await pill({
            x,
            y: 362 + row * 80,
            text,
            size: 29,
            height: 64,
            padX: 25,
            fill: last ? C.lime : C.card,
            color: last ? C.deep : C.white,
          })
          shapes += chip.svg
          x += chip.width + 14
        }
        if (x - 14 > W - PAD) throw new Error(`Bank chip row ${row + 1} overflows`)
      }
      return {
        images: [await centred(await devices(936), 700)],
        shapes,
        text: [
          eyebrow('SEMUA DOMPET'),
          ...headline(['60+ bank & e-wallet,', 'satu catatan.']),
          { x: PAD, y: 602, text: 'Install di HP, tablet, atau laptop.', size: 44, weight: 700 },
          sub('Langsung dari browser, jadi aplikasi (PWA).', 656),
        ],
      }
    },
  },
  {
    file: '07-cta.png',
    async build() {
      const mid = W / 2
      const url = await pill({ x: mid, y: 882, text: 'saquin.rapikan.id', size: 56, height: 116, padX: 64, anchor: 'middle' })
      const promo = await pill({
        x: mid,
        y: 1030,
        text: 'Promo peluncuran · slot terbatas',
        size: 30,
        height: 66,
        fill: 'none',
        color: C.lime,
        stroke: C.lime,
        anchor: 'middle',
      })
      const at = (y, text, size, extra = {}) => ({ x: mid, y, text, size, weight: 800, anchor: 'middle', tracking: -2, ...extra })
      const small = { weight: 500, fill: C.muted, tracking: 0 }
      // Only the old price is struck through, not the words in front of it.
      const normal = at(784, 'Harga normal Rp 25.000', 34, small)
      const right = mid + (await measure(normal)) / 2
      const left = right - (await measure({ ...normal, text: 'Rp 25.000' }))
      const strike = `<line x1="${left - 4}" y1="772" x2="${right + 4}" y2="772" stroke="${C.pink}" stroke-width="4"/>`
      return {
        images: [await centred(await logo(136), 150)],
        shapes: url.svg + promo.svg,
        over: strike,
        text: [
          at(410, 'Sekali bayar', 80),
          at(590, 'Rp 15.000', 188, { fill: C.lime, tracking: -6 }),
          at(702, 'Akses selamanya.', 80),
          normal,
          at(1166, 'Bayar via QRIS · tanpa langganan bulanan', 30, small),
        ],
      }
    },
  },
]

async function main() {
  ensureDir(OUT)
  ensureDir(path.join(ASSETS, 'screenshots'))
  const bg = await background(W, H)
  const mark = await logo(48)

  for (const [index, slide] of slides.entries()) {
    const { images, shapes = '', over, text } = await slide.build()
    // Shapes and text sit under the images so an emoji or card is never painted over.
    const overlay = await textLayer(W, H, [...text, ...footerItems(index + 1)], shapes + footerLine)
    const top = over ? [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${over}</svg>`), left: 0, top: 0 }] : []
    await sharp(bg)
      .composite([{ input: overlay, left: 0, top: 0 }, ...images, ...top, { input: mark.input, left: PAD, top: 1264 }])
      .removeAlpha()
      .png({ compressionLevel: 9 })
      .toFile(path.join(OUT, slide.file))
    console.log(`slides/${slide.file}`)
  }

  // Stand-alone copies of the UI shots, handy for video tools and extra posts.
  const exports = {
    'phone-home.png': await phone('home', 644),
    'phone-splitbill.png': await phone('splitbill', 644),
    'phone-advisor.png': await phone('advisor', 644),
    'devices.png': await devices(1424),
  }
  for (const [file, image] of Object.entries(exports)) {
    await sharp(image.input).png({ compressionLevel: 9, palette: true, quality: 92 }).toFile(path.join(ASSETS, 'screenshots', file))
    console.log(`assets/screenshots/${file}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
