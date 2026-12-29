// The film. Each scene: global start second, how it cuts in (`via`), and a build() of timed layers.
// Times inside a scene are local seconds. Key content stays inside y 180-1500 (platform UI safe area).
const { text, layer, sprite, clamp, ease } = require('./engine')
const art = require('./art')
const { C } = art

const MID = 540

/** A headline line whose words land one by one: [[word, time, colour], ...]. Shrinks to fit 960px. */
async function line(words, y, size, { fill = C.white, enter = 'slam', dur = 0.2, max = 960, ...rest } = {}) {
  const build = (s) => Promise.all(words.map(([w, , colour]) => text(w, s, { fill: colour ?? fill, max: 2200 })))
  const width = (sps, s) => sps.reduce((n, sp) => n + sp.w, 0) + (sps.length - 1) * s * 0.26
  let sps = await build(size)
  if (width(sps, size) > max) {
    size *= (max / width(sps, size)) * 0.995
    sps = await build(size)
  }
  let left = MID - width(sps, size) / 2
  return sps.map((sp, i) => {
    const x = left + sp.w / 2
    left += sp.w + size * 0.26
    return layer(sp, { x, y, from: words[i][1], enter, dur, ...rest })
  })
}

const tag = async (value, y = 212, from = null) =>
  layer(await art.pill(value, 32, { fill: C.teal, color: C.lime, stroke: C.lime }), { y, from })

const wobble = (amp, speed) => (t) => ({ dr: amp * Math.sin(t * speed) })

const SCENES = [
  {
    name: 'hook', start: 0, bg: 'deep',
    async build() {
      const SIZE = 252
      const [full, h, b, rest] = await Promise.all([
        text('HILANG', SIZE, { max: 1040 }), text('H', SIZE), text('B', SIZE, { fill: C.lime }), text('ILANG', SIZE),
      ])
      const left = MID - full.w / 2
      const walk = [await art.coin({ legs: 'a', arm: 'sneak', look: 1, mouth: 'shush' }), await art.coin({ legs: 'b', arm: 'sneak', look: 1, mouth: 'shush' })]
      const peek = await art.coin({ arm: 'sneak', look: -1, mouth: 'shush' })
      const walkX = (t) => (t < 1.35 ? 250 + 190 * (Math.floor(clamp(t - 0.35, 0, 1) * 5) / 5) : 440 + 1500 * (t - 1.35) ** 1.5)
      return [
        ...(await line([['UANGMU', null]], 372, 150, { to: 1.38, exit: 'up' })),
        ...(await line([['NGGAK', null]], 516, 150, {})),
        ...(await line([['CUMA', 1.45], ['PERGI', 1.7]], 372, 150)),
        layer(rest, { x: left + full.w - rest.w / 2, y: 740 }),
        layer(h, { x: left + h.w / 2, y: 740, fn: (t) => (t < 2.02 ? {} : { dx: -190 * (t - 2.02), dy: 3600 * (t - 2.02) ** 2 - 500 * (t - 2.02), dr: -4 * (t - 2.02) }) }),
        layer(b, { x: left + h.w - b.w / 2, y: 740, from: 2.2, enter: 'down', dur: 0.2 }),
        layer(await art.strike(1000, C.teal, 12), { y: 1372 }),
        layer(peek, {
          x: 0, y: 1180,
          fn: (t) => {
            if (t > 2.4) return null
            const stopped = t < 1.35 && (t < 0.35 || Math.floor((t - 0.35) * 5) % 2 === 0)
            return { dx: walkX(t), sp: stopped ? (t < 0.55 ? peek : walk[1]) : walk[Math.floor(t * 12) % 2], dy: -Math.abs(Math.sin(t * 15)) * 14, dr: t > 1.35 ? 0.16 : 0.03 * Math.sin(t * 12) }
          },
        }),
        layer(await art.bubble('ssst…', 58), { x: 650, y: 990, from: 0.5, to: 1.35, exit: 'shrink', drift: { x: 60 }, fn: wobble(0.04, 14) }),
        layer(await art.ghostCoin(), { y: 1200, from: 2.3, enter: 'pop', fn: wobble(0.1, 9) }),
      ]
    },
    shakes: [[0.02, 10], [2.36, 30]],
    camera: (t) => 1 + 0.006 * t + 0.05 * (1 - ease.out(t / 0.3)),
  },
  {
    name: 'intro', start: 3, bg: 'lime', via: 'circle',
    async build() {
      return [
        ...(await line([['KENALIN,', 0.1]], 560, 150, { fill: C.deep })),
        layer(await art.appIcon(380), { y: 880, from: 0.3, enter: 'pop', dur: 0.3, fn: wobble(0.05, 8) }),
        layer(await text('SaquIn.', 230, { fill: C.deep }), { y: 1230, from: 0.55, enter: 'slam' }),
      ]
    },
    shakes: [[0.6, 20]],
    camera: (t) => 1 + 0.05 * Math.max(0, t),
  },
  {
    name: 'lapor', start: 4.2, bg: 'deep', via: 'up',
    async build() {
      const kit = await art.phoneKit(640)
      const px = 706
      const py = 1240
      const from = [[-900, -200], [900, 0], [-900, 200], [900, 300]]
      return [
        layer(kit.empty, { x: px, y: py }),
        ...kit.pieces.map((p, i) => {
          const at = 0.14 + i * 0.15
          return layer(p.sp, {
            x: px + p.dx, y: py + p.dy, from: at,
            fn: (t) => { const k = 1 - ease.out((t - at) / 0.3); return { dx: from[i][0] * k, dy: from[i][1] * k, dr: (i % 2 ? 0.5 : -0.5) * k } },
          })
        }),
        ...(await line([['SEKARANG', 0.05], ['UANGMU', 0.4]], 262, 130)),
        ...(await line([['WAJIB', 0.8, C.lime], ['LAPOR.', 1.05, C.lime]], 408, 170)),
        layer(await art.coin({ arm: 'salute', mouth: 'smile' }), { x: 192, y: 1270, from: 0.75, enter: 'right', dur: 0.28, fn: (t) => ({ dy: -26 * Math.abs(Math.sin(Math.max(0, t - 1) * 8)) }) }),
        layer(await art.bubble('Siap, lapor!', 52), { x: 214, y: 985, from: 1.1, enter: 'pop', fn: wobble(0.03, 11) }),
      ]
    },
    shakes: [[1.1, 18]],
  },
  {
    name: 'scan', start: 6, bg: 'teal', via: 'left',
    async build() {
      const crumpled = await art.receipt({ crumpled: true })
      const clean = await art.receipt({ crumpled: false })
      const CX = 960
      return [
        layer(crumpled, { y: CX, to: 1.12, fn: (t) => ({ dr: -0.13 + 0.05 * Math.sin(t * 9), s: 0.92 + 0.07 * t }) }),
        layer(clean, { y: CX, from: 1.12, enter: 'cut', fn: (t) => ({ s: 1.02 + 0.1 * (1 - ease.out((t - 1.12) / 0.25)) - 0.05 * (t - 1.12), dr: t > 1.6 ? -0.05 * ease.out((t - 1.6) / 0.3) : 0 }) }),
        layer(await art.viewfinder(760, 900), { y: CX, from: 0.55, to: 1.7, enter: 'slam', exit: 'shrink', fn: (t) => ({ s: t > 1.05 ? 0.96 : 1 + 0.02 * Math.sin(t * 20) }) }),
        layer(await art.scanBar(690), { y: 0, from: 1.18, to: 1.75, enter: 'cut', fn: (t) => ({ dy: 540 + 840 * ease.inOut((t - 1.18) / 0.55) }) }),
        await tag('SCAN STRUK'),
        ...(await line([['STRUK', 0.05], ['LECEK?', 0.36]], 366, 150, { to: 1.02, exit: 'up', out: 0.1 })),
        layer(await text('JEPRET.', 220, { fill: C.lime }), { y: 366, from: 1.1, to: 1.6, enter: 'slam', exit: 'up', out: 0.1 }),
        ...(await line([['CATATANNYA', 1.7]], 326, 140, { enter: 'pop' })),
        ...(await line([['CAKEP.', 2.15, C.lime]], 470, 170)),
        layer(await art.pill('✓ Warung Sate Pak Kumis', 48, { fill: C.deep, color: C.white, stroke: C.lime }), { x: 500, y: 850, from: 1.85, enter: 'left', drift: { x: -14 } }),
        layer(await art.pill('✓ Total Rp 85.800', 60, { fill: C.lime, color: C.deep }), { x: 590, y: 1090, from: 2.15, enter: 'right', drift: { x: 14 } }),
        layer(await art.flash(), { s: 1.12, from: 1.08, to: 1.36, enter: 'cut', fn: (t) => ({ o: 1 - clamp((t - 1.12) / 0.22) }) }),
      ]
    },
    shakes: [[1.1, 24], [2.2, 14]],
  },
  {
    name: 'split', start: 9, bg: 'deep', via: 'zoom',
    async build() {
      const total = await art.cut('split-bill-phone.webp', [203, 373, 554, 316], 1.56)
      const whole = await sprite(total)
      const parts = await art.shards(total)
      const CRACK = 1.02
      const people = [['Kamu', '30.800', 200], ['Budi', '22.000', 540], ['Ani', '33.000', 880]]
      const chips = []
      for (const [i, [name, amount, x]] of people.entries()) {
        chips.push(layer(await art.pill(name, 44, { fill: C.teal, color: C.white }), { x, y: 1290, from: 1.18 + i * 0.1, to: 1.72, exit: 'down', dur: 0.2 }))
        chips.push(layer(await text(amount, 72, { fill: C.lime }), { x, y: 1395, from: 1.24 + i * 0.1, to: 1.72, exit: 'down', dur: 0.2 }))
      }
      return [
        layer(whole, { y: 930, to: CRACK, fn: (t) => ({ s: 0.94 + 0.06 * clamp(t), dr: t > 0.68 ? 0.012 * Math.sin(t * 90) : 0 }) }),
        ...parts.map((sp, i) =>
          layer(sp, {
            y: 930, from: CRACK, to: 1.72, enter: 'cut', exit: 'down', out: 0.2,
            fn: (t) => { const k = ease.out((t - CRACK) / 0.3); return { dx: [-42, 0, 42][i] * k, dy: [16, -46, 30][i] * k + 30 * (t - CRACK), dr: [-0.09, 0.02, 0.1][i] * k } },
          })
        ),
        ...chips,
        await tag('SPLIT BILL', 212, 0.62),
        ...(await line([['SPLIT', 0.05], ['BILL:', 0.25]], 372, 170, { to: 0.6, exit: 'up', out: 0.1 })),
        ...(await line([['YANG', 0.68], ['PECAH', 0.85]], 336, 150, { to: 1.7, exit: 'up', out: 0.1 })),
        ...(await line([['TAGIHANNYA,', 1.12, C.lime]], 484, 170, { to: 1.7, exit: 'up', out: 0.1 })),
        ...(await line([['BUKAN', 1.82]], 336, 150)),
        ...(await line([['TEMENANNYA.', 2.1, C.lime]], 484, 170)),
        layer(await art.ui('split-bill-phone.webp', [203, 721, 554, 392], 1.68), { y: 960, from: 1.76, enter: 'up', dur: 0.26, drift: { s: 0.02 } }),
        layer(await art.ripple(), { x: 806, y: 895, from: 2.35, enter: 'cut', fn: (t) => ({ s: 0.3 + 1.6 * ease.out((t - 2.35) / 0.4), o: 1 - clamp((t - 2.35) / 0.45) }) }),
        layer(await art.bubble('Udah aku transfer ya!', 50, { tail: 'right', fill: C.lime }), { x: 620, y: 1390, from: 2.55, enter: 'pop' }),
      ]
    },
    shakes: [[1.02, 34], [2.14, 14]],
  },
  {
    name: 'advisor', start: 12, bg: 'teal', via: 'left',
    async build() {
      // Pieces of the real chat, placed where the mockup has them, at 1.6x.
      const K = 1.6
      const piece = async (r, from, enter, radius = 0) =>
        layer(await art.ui('ai-advisor-phone.webp', r, K, radius), { x: MID + (r[0] + r[2] / 2 - 480) * K, y: 1060 + (r[1] + r[3] / 2 - 604) * K, from, enter, dur: 0.24 })
      const dot = await art.dot(30)
      const omelan = await text('OMELAN.', 176, { fill: C.pink })
      return [
        layer(await art.panel(980, 900, 40, '#111827'), { y: 1060 }),
        ...[0, 1, 2].map((i) => layer(dot, { x: 130 + i * 46, y: 872, from: 0.85 + i * 0.07, to: 1.52, fn: (t) => ({ dy: -20 * Math.max(0, Math.sin(t * 13 - i * 0.9)) }) })),
        await piece([374, 359, 383, 71], 0.5, 'left', 14),
        await piece([196, 468, 568, 40], 1.55, 'pop'),
        await piece([196, 508, 568, 40], 1.68, 'pop'),
        await piece([196, 548, 568, 40], 1.8, 'pop'),
        await piece([196, 588, 568, 40], 1.92, 'pop'),
        await piece([290, 665, 467, 72], 2.95, 'left', 14),
        await piece([196, 774, 568, 78], 3.3, 'pop'),
        layer(await art.ring(112, 66, 20), { x: MID + (409 - 480) * K, y: 1060 + (528 - 604) * K, from: 2.3, enter: 'slam', fn: (t) => ({ s: 1 + 0.05 * Math.sin(t * 14) }) }),
        await tag('AI ADVISOR'),
        ...(await line([['BOROS', 0.05]], 336, 160, { to: 0.98, exit: 'up', out: 0.1 })),
        ...(await line([['DI', 0.36], ['MANA?', 0.5]], 474, 160, { to: 0.98, exit: 'up', out: 0.1 })),
        ...(await line([['TANYA', 1.06], ['AI.', 1.35, C.lime]], 400, 190, { to: 1.82, exit: 'up', out: 0.1 })),
        ...(await line([['DIJAWAB', 1.92]], 336, 150, { to: 2.72, exit: 'up', out: 0.1 })),
        ...(await line([['ANGKA,', 2.28, C.lime]], 480, 180, { to: 2.72, exit: 'up', out: 0.1 })),
        ...(await line([['BUKAN', 2.82]], 336, 150)),
        layer(omelan, { y: 480, from: 3.05, enter: 'slam', fn: (t) => (t > 3.5 ? { dr: -0.05 * ease.out((t - 3.5) / 0.2) } : {}) }),
        layer(await art.strike(omelan.w + 70, C.white, 20), { y: 484, from: 3.45, enter: 'cut', r: -0.05, fn: (t) => ({ sx: ease.out((t - 3.45) / 0.18) || 0.01 }) }),
      ]
    },
    shakes: [[2.32, 16], [3.5, 18]],
    camera: (t) => 1 + 0.045 * ease.inOut((t - 2.1) / 0.35) - 0.045 * ease.inOut((t - 2.75) / 0.25),
  },
  {
    name: 'aman', start: 16, bg: 'deep', via: 'up',
    async build() {
      const rows = [['50', 'Kebutuhan', 200], ['30', 'Keinginan', 540], ['20', 'Tabungan', 880]]
      const tiles = []
      for (const [i, [n, label, x]] of rows.entries()) {
        const at = 0.95 + i * 0.16
        const lit = i === 2
        tiles.push(layer(await art.panel(310, 270, 36, lit ? C.lime : C.teal), { x, y: 1330, from: at, enter: 'up', dur: 0.24 }))
        tiles.push(layer(await text(n, 150, { fill: lit ? C.deep : C.lime }), { x, y: 1298, from: at + 0.05, enter: 'up', dur: 0.24 }))
        tiles.push(layer(await text(label, 40, { fill: lit ? C.deep : C.white, weight: 800, tracking: 0 }), { x, y: 1418, from: at + 0.05, enter: 'up', dur: 0.24 }))
      }
      return [
        layer(await art.ui('hero-phone.webp', [203, 469, 554, 344], 1.7), { y: 868, drift: { s: 0.02 } }),
        layer(await art.ring(520, 124, 34), { x: 326, y: 733, from: 0.72, enter: 'slam', fn: (t) => ({ s: 1 + 0.025 * Math.sin(t * 16) }) }),
        ...tiles,
        await tag('ANGGARAN 50/30/20'),
        ...(await line([['TIAP', 0.05], ['HARI,', 0.28]], 326, 130)),
        ...(await line([['ADA', 0.72], ['BATAS', 0.92, C.lime], ['AMAN.', 1.25, C.lime]], 454, 140)),
      ]
    },
    shakes: [[1.28, 12]],
  },
  {
    name: 'jebol', start: 17.85, bg: 'duel', via: 'down',
    async build() {
      return [
        ...(await line([['JAJAN', 0.08]], 380, 220, { fill: C.deep })),
        ...(await line([['BOLEH,', 0.42]], 610, 250, { fill: C.deep })),
        ...(await line([['JEBOL', 1.0]], 1180, 250, { fill: C.pink, enter: 'down', dur: 0.18 })),
        ...(await line([['JANGAN.', 1.42]], 1410, 220, { fill: C.white })),
        layer(await art.ui('hero-phone.webp', [212, 932, 536, 112], 1.78, 14), { y: 860, from: 0.62, enter: 'left', dur: 0.26, fn: (t) => ({ dr: t > 1.12 ? -0.055 * ease.back((t - 1.12) / 0.25) : 0, dy: t > 1.12 ? 34 * ease.back((t - 1.12) / 0.25) : 0 }) }),
      ]
    },
    shakes: [[0.46, 12], [1.14, 38], [1.46, 16]],
    camera: (t) => 1 + 0.012 * Math.max(0, t),
  },
  {
    name: 'bank', start: 20, bg: 'teal', via: 'left',
    async build() {
      const files = ['bca', 'gopay', 'mandiri', 'ovo', 'bri', 'dana', 'bni', 'shopee', 'jago', 'seabank', 'bsi', 'linkaja', 'cimb', 'jenius', 'blu', 'permata', 'neo', 'btn', 'danamon', 'allo', 'superbank', 'ocbc', 'maybank', 'raya']
      const tiles = await Promise.all(files.map((f) => art.logoTile(`${f}.svg`, 184)))
      const HUB = 1060
      const SUCK = 1.72
      const grid = tiles.map((sp, i) => {
        const row = Math.floor(i / 6)
        const y = 830 + row * 206
        const dir = row % 2 ? 1 : -1
        const slot = (i % 6) * 206 + 25
        const at = 0.12 + (i % 6) * 0.05 + row * 0.04
        const gone = SUCK + ((i * 7) % 12) * 0.022
        return layer(sp, {
          x: 0, y, from: at, enter: 'pop', dur: 0.22,
          fn: (t) => {
            const x = slot + dir * 70 * (t - 0.9)
            const k = ease.in((t - gone) / 0.26)
            return k >= 1 ? null : { dx: x + (MID - x) * k, dy: (HUB - y) * k, s: 1 - 0.75 * k, dr: 1.6 * k * dir }
          },
        })
      })
      return [
        ...grid,
        layer(await art.coin({ arm: 'wave1', mouth: 'open' }), { y: 1060, s: 0.86, from: 2.25, enter: 'cut', fn: (t) => ({ dy: -250 * ease.back((t - 2.25) / 0.3), dr: 0.07 * Math.sin(t * 14) }) }),
        layer(await art.appIcon(400), { y: HUB, from: SUCK - 0.02, enter: 'pop', dur: 0.25, fn: (t) => ({ s: 1 + 0.09 * Math.abs(Math.sin(clamp(t - SUCK - 0.2, 0, 0.6) * 21)) }) }),
        layer(await text('60+', 400, { fill: C.lime }), { y: 370, from: 0.08, to: 1.72, enter: 'slam', exit: 'up', out: 0.12, drift: { s: 0.03 } }),
        ...(await line([['BANK', 0.95], ['&', 1.2], ['E-WALLET,', 1.3]], 610, 120, { to: 1.72, exit: 'up', out: 0.12 })),
        ...(await line([['SATU', 1.95, C.white], ['SAKU.', 2.22, C.lime]], 420, 200)),
        layer(await text('Semua dompet, satu catatan.', 60, { weight: 800, tracking: 0, fill: C.white }), { y: 590, from: 2.4, enter: 'pop' }),
      ]
    },
    shakes: [[0.1, 26], [2.24, 18]],
  },
  {
    name: 'bakso', start: 23, bg: 'lime', via: 'circle',
    async build() {
      const balls = await Promise.all([150, 176, 150].map(art.meatball))
      const steam = await art.steam()
      const ting = []
      for (const [i, [x, y]] of [[180, 830], [880, 800], [800, 960]].entries()) {
        ting.push(layer(await art.bubble('ting!', 54, { fill: C.deep, color: C.lime, tail: i ? 'left' : 'right' }), { x, y, from: 1.05 + i * 0.27, to: 2.2, enter: 'pop', r: [-0.12, 0.1, 0.04][i], dur: 0.16 }))
      }
      return [
        ...(await line([['LANGGANAN', 0.05]], 330, 165, { fill: C.deep })),
        ...(await line([['CUKUP', 0.75], ['SAMA', 1.0]], 480, 140, { fill: C.deep })),
        ...(await line([['TUKANG', 1.25], ['BAKSO.', 1.6]], 632, 150, { fill: C.deep })),
        ...[430, 545, 655].map((x, i) => layer(steam, { x, y: 860, from: 0.8, fn: (t) => ({ dy: -26 * Math.sin(t * 3 + i), o: 0.6 + 0.4 * Math.sin(t * 6 + i * 2), sx: Math.sin(t * 4 + i) > 0 ? 1 : -1 }) })),
        ...balls.map((sp, i) => layer(sp, { x: [380, 540, 700][i], y: 1080, from: 0.3, enter: 'up', fn: (t) => ({ dy: -120 * Math.abs(Math.sin(t * 5.5 + i * 0.9)), dr: t * (i - 1) }) })),
        layer(await art.bowl(), { y: 1290, from: 0.2, enter: 'up', dur: 0.28, fn: (t) => ({ dr: 0.03 * Math.sin(t * 12) }) }),
        ...ting,
      ]
    },
    shakes: [[0.08, 16], [1.62, 20]],
  },
  {
    name: 'harga', start: 25.3, bg: 'deep', via: 'down',
    async build() {
      const old = await text('Rp 25.000', 150, { fill: C.muted })
      const mini = await art.miniCoin()
      const rain = Array.from({ length: 22 }, (_, i) => {
        const at = 0.95 + (i % 11) * 0.09
        const x = 60 + ((i * 397) % 960)
        const spin = ((i * 37) % 7) - 3
        return layer(mini, { x, y: -80, from: at, enter: 'cut', s: 0.7 + (i % 4) * 0.2, fn: (t) => ({ dy: 500 * (t - at) + 900 * (t - at) ** 2, dr: spin * (t - at), sx: Math.cos((t - at) * 7 + i) || 0.05, o: 0.35 }) })
      })
      return [
        ...rain,
        ...(await line([['INI', 0.05], ['SEKALI', 0.25], ['BAYAR:', 0.5]], 400, 130)),
        layer(old, { y: 700, from: 0.12, to: 0.92, enter: 'pop', exit: 'down', out: 0.35 }),
        layer(await text('harga normal', 46, { fill: C.muted, weight: 700, tracking: 0 }), { y: 585, from: 0.12, to: 0.88 }),
        layer(await art.strike(old.w + 60), { y: 702, from: 0.5, to: 0.92, enter: 'cut', exit: 'down', out: 0.35, r: -0.04, fn: (t) => ({ sx: ease.out((t - 0.5) / 0.18) || 0.01 }) }),
        layer(await text('Rp 15.000', 178, { fill: C.lime }), { y: 700, from: 0.98, enter: 'slam', dur: 0.22, drift: { s: 0.015 } }),
        ...(await line([['SELAMANYA.', 1.92]], 960, 170)),
        layer(await art.pill('Tanpa langganan', 58, { fill: C.lime, color: C.deep }), { y: 1170, from: 2.2, enter: 'pop' }),
      ]
    },
    shakes: [[1.02, 44], [1.96, 20]],
    camera: (t) => 1 + 0.012 * Math.max(0, t),
  },
  {
    name: 'pamit', start: 28, bg: 'teal', via: 'zoom',
    async build() {
      const wave = [await art.coin({ arm: 'wave1', bindle: true, mouth: 'open' }), await art.coin({ arm: 'wave2', bindle: true, mouth: 'open' })]
      const walk = [await art.coin({ legs: 'a', bindle: true, look: 1 }), await art.coin({ legs: 'b', bindle: true, look: 1 })]
      return [
        layer(await art.appIcon(150), { y: 262, from: 0.02, enter: 'pop', fn: wobble(0.05, 7) }),
        layer(await text('SaquIn sekarang.', 104), { y: 408, from: 0.16, enter: 'slam' }),
        ...(await line([['BIAR', 1.2], ['UANGMU,', 1.4]], 556, 120)),
        ...(await line([['KALAU', 1.85], ['PERGI,', 2.08]], 682, 120)),
        layer(await text('PAMIT.', 230, { fill: C.lime }), { y: 862, from: 2.6, enter: 'slam', fn: (t) => ({ s: 1 + 0.02 * Math.sin(Math.max(0, t - 2.9) * 9) }) }),
        layer(walk[0], {
          x: 0, y: 1130, s: 0.82, from: 0.1,
          fn: (t) => {
            const moving = t < 2.4
            const x = moving ? -120 + 560 * ((t - 0.1) / 2.3) : 440
            return { dx: x, sp: (moving ? walk : wave)[Math.floor(t * 8) % 2], dy: -Math.abs(Math.sin(t * 12)) * (moving ? 14 : 8) }
          },
        }),
        layer(await art.bubble('Pamit ya!', 58), { x: 762, y: 1030, from: 2.75, enter: 'pop', fn: wobble(0.05, 9) }),
        layer(await art.pill('saquin.rapikan.id', 76, { fill: C.lime, color: C.deep, h: 150 }), { y: 1370, from: 0.5, enter: 'up', dur: 0.3, fn: (t) => ({ s: 1 + 0.025 * Math.max(0, Math.sin(t * Math.PI * 2)) }) }),
        layer(await art.ripple(), { x: 800, y: 1380, from: 3.2, enter: 'cut', fn: (t) => ({ s: 0.3 + 1.1 * ease.out((t - 3.2) / 0.45), o: 1 - clamp((t - 3.2) / 0.5) }) }),
        layer(await text('Rp 15.000 sekali bayar, akses selamanya', 44, { weight: 800, tracking: 0 }), { y: 1490, from: 0.75, enter: 'pop' }),
      ]
    },
    shakes: [[2.64, 30]],
  },
]

/** Cover frame: the hook, readable at thumbnail size. */
async function coverScene(bg) {
  const peek = await art.coin({ legs: 'a', arm: 'sneak', look: 1, mouth: 'shush' })
  return {
    bg,
    layers: [
      ...(await line([['UANGMU', null]], 420, 190)),
      ...(await line([['NGGAK', null]], 600, 190)),
      ...(await line([['HILANG.', null, C.lime]], 830, 250, { max: 980 })),
      layer(await art.pill('Cuma pergi nggak bilang.', 62, { fill: C.white, color: C.deep }), { y: 1030 }),
      layer(await art.strike(1000, C.teal, 12), { y: 1502 }),
      layer(peek, { x: 540, y: 1310, r: 0.08 }),
    ],
  }
}

module.exports = { SCENES, coverScene }
