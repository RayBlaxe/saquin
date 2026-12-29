// The film, station by station. Coordinates are screen pixels at rest; `place` puts them in the world.
// Rule of the house: one lead motion per station (named in the comment), at most two quiet helpers.
const { W, C, clamp, EASE, DUR, TYPE } = require('./theme')
const { SAY, Y, TRAVEL, HIT } = require('./timeline')
const { text, shape, el, ramp, between, rise, leave, breathe } = require('./engine')
const { MID, GROUND, HOME, R, camera } = require('./world')
const art = require('./art')

const LEAD = 0.08 // type starts to move this long before the word, so it has landed when it is heard

/** Moves a list of elements to a station (or to wherever `y(t)` says, for things that travel along). */
const place = (y, list) =>
  list.map((e) => (t) => {
    const p = e(t)
    if (!p) return null
    const oy = typeof y === 'function' ? y(t) : y
    return { ...p, y: p.y + oy, clip: p.clip && [p.clip[0] + oy, p.clip[1] + oy] }
  })

/** World offset that keeps an element fixed on the lens. */
const onLens = (t) => camera(t).cy - 960

/** Objects that ride in with the camera lag a little and settle: parallax, not a separate entrance. */
const arrive = (name, { dist = 90, from = 0.94 } = {}) => {
  const m = TRAVEL.find((k) => k.to === name)
  return (t) => {
    const p = ramp(t, m.from + 0.25, m.end - m.from + 0.15, EASE.enter)
    return { dy: dist * (1 - p), s: from + (1 - from) * p }
  }
}
const landing = (name) => TRAVEL.find((k) => k.to === name).end

/** The title grammar: each word rises out of a mask on its own syllable, and leaves upwards, faster. */
const masked = (y, size, at, out = Infinity) => (t) => {
  if (t < at || t >= out + DUR.out) return null
  const p = ramp(t, at, DUR.word, EASE.enter)
  const q = ramp(t, out, DUR.out, EASE.exit)
  return {
    dy: size * 1.05 * (1 - p) - size * 1.05 * q,
    s: 0.94 + 0.06 * p,
    o: clamp((t - at) / 0.1) * (1 - q * 0.6),
    clip: [y - size * 0.62, y + size * 0.62],
  }
}

/** One headline row: [[word, time, colour], ...], fitted to the lockup width. Returns elements plus word boxes. */
async function row(words, y, size, { fill = C.white, out, max = TYPE.max } = {}) {
  const build = (s) => Promise.all(words.map(([w, , colour]) => text(w, s, { fill: colour ?? fill, max: 2400 })))
  const width = (sps, s) => sps.reduce((n, sp) => n + sp.w, 0) + (sps.length - 1) * s * TYPE.leading
  let sps = await build(size)
  if (width(sps, size) > max) {
    size = Math.floor(size * (max / width(sps, size)) * 0.995)
    sps = await build(size)
  }
  let left = MID - width(sps, size) / 2
  const boxes = []
  const items = sps.map((sp, i) => {
    const x = left + sp.w / 2
    left += sp.w + size * TYPE.leading
    boxes.push({ x, w: sp.w, y, size })
    return el(sp, { x, y }, masked(y, size, words[i][1] === null ? -9 : words[i][1] - LEAD, out))
  })
  return { items, boxes, size }
}
const rows = async (...list) => (await Promise.all(list)).flatMap((r) => r.items)

const tag = async (value, at) => el(await art.tagPill(value), { y: TYPE.tagY }, rise(at, { dist: 40, from: 0.8 }))

/** Koin standing: x and y are the middle of the coin. */
const stand = (sp, x, y, s, ...motions) => el(sp, { x, y: y - art.KOIN.middle * s, s }, ...motions)

// 0 ---------- "Uangmu nggak hilang. Cuma pergi nggak bilang."
// Lead: one letter. H lets go, B drops into the gap. Koin bolting is what starts the camera.
async function hook() {
  const SIZE = 236
  const TOP = 690
  const [full, h, b, rest] = await Promise.all([
    text('HILANG', SIZE), text('H', SIZE), text('B', SIZE, { fill: C.lime }), text('ILANG', SIZE),
  ])
  const left = MID - full.w / 2
  const walk = await art.walkCycle({ arms: ['sneak', 'sneak', 0], look: 1, mouth: 'shush' })
  const freeze = await art.koin({ arms: ['sneak', 'sneak', 0], look: -1, mouth: 'shush' })
  const S = 0.75
  const base = GROUND - (art.KOIN.ground - art.KOIN.middle) * S
  const step = (t) => ramp(t, 0.1, 1.15, EASE.breath)
  const koinX = (t) => 290 + 270 * step(t)
  const LET_GO = 1.8
  const LAND = SAY.bilang - 0.04
  return place(Y.hook, [
    ...(await rows(
      row([['UANGMU', null], ['NGGAK', null]], 486, 126, { out: 1.04 }),
      row([['CUMA', SAY.cuma], ['PERGI', SAY.pergi], ['NGGAK', 1.86]], 486, 126)
    )),
    el(rest, { x: left + full.w - rest.w / 2, y: TOP }),
    el(h, { x: left + h.w / 2, y: TOP }, (t) => {
      const lean = ramp(t, LET_GO - 0.16, 0.18)
      const fall = ramp(t, LET_GO, 0.44, EASE.fall)
      return fall >= 1 ? null : { r: -0.12 * lean - 0.5 * fall, dy: 760 * fall, dx: -24 * fall, o: 1 - clamp((fall - 0.55) / 0.4) }
    }),
    el(b, { x: left + h.w - b.w / 2, y: TOP }, (t) => {
      if (t < LAND - 0.1) return null
      const p = ramp(t, LAND - 0.1, 0.32, EASE.settle)
      return { dy: -230 * (1 - p), s: 1.12 - 0.12 * clamp(p), o: clamp((t - LAND + 0.1) / 0.08) }
    }),
    stand(freeze, 0, base, S, between(0, 1.68), (t) => {
      const moving = t > 0.1 && t < 1.22
      const crouch = ramp(t, 1.44, 0.2) // the only tell before he bolts
      return { dx: koinX(t), sp: moving ? walk[Math.floor(step(t) * 28) % 12] : freeze, dy: moving ? -7 * Math.abs(Math.sin(step(t) * 28 * Math.PI / 6)) : 26 * crouch, sy: 1 - 0.09 * crouch, sx: 1 + 0.05 * crouch }
    }),
    el(await art.bubble('ssst…', 52), { x: 0, y: base - 178 }, rise(0.3, { dist: 30, from: 0.7, dur: 0.35 }), leave(1.3), (t) => ({ dx: koinX(t) + 74 })),
  ])
}

// 1 ---------- "Kenalin, SaquIn. Sekarang uangmu wajib lapor."
// Lead: the app icon opens into the app. Then Koin steps out and reports.
async function lapor() {
  const ICON = 360
  const PW = 580
  const kit = await art.phoneKit(PW)
  const px = 688
  const py = 622 + kit.height / 2
  const open = (t) => ramp(t, 4.42, 0.52)
  const at = (t) => ({ dx: (px - MID) * open(t), dy: (py - 950) * open(t) })
  const S = 0.75
  const KX = 205
  const KY = 1212
  const walk = await art.walkCycle({ look: -1 })
  const salute = await art.armMove('rest', 'salute', { look: 0.4 })
  const enter = (t) => ramp(t, 4.66, 0.58, EASE.camera)
  return place(Y.lapor, [
    ...(await rows(
      row([['KENALIN,', SAY.kenalin + 0.06]], TYPE.y1, TYPE.size1, { out: 4.22 }),
      row([['SaquIn.', SAY.saquin, C.lime]], TYPE.y2 + 14, 210, { out: 4.25 }),
      row([['SEKARANG', SAY.sekarang + 0.04], ['UANGMU', SAY.uangmu2]], TYPE.y1, TYPE.size1),
      row([['WAJIB', SAY.wajib, C.lime], ['LAPOR.', SAY.lapor, C.lime]], TYPE.y2, TYPE.size2)
    )),
    stand(walk[0], KX, KY, S, between(4.66, 5.78), (t) => ({
      dx: 330 * (1 - enter(t)),
      sp: t < 5.2 ? walk[Math.floor(enter(t) * 26) % 12] : art.pick(salute, ramp(t, 5.24, 0.2, EASE.enter)),
      sy: 1 - 0.05 * Math.sin(Math.PI * clamp((t - 5.2) / 0.18)),
    })),
    el(kit.empty, { y: 950 }, (t) => (t < 4.42 ? null : { ...at(t), s: ICON / PW + (1 - ICON / PW) * open(t), sy: PW / kit.height + (1 - PW / kit.height) * open(t), o: clamp((open(t) - 0.04) / 0.36) })),
    el(await art.appIcon(ICON), { y: 950 }, arrive('lapor'), (t) => {
      const k = open(t)
      if (k > 0.6) return null
      const nod = 0.07 * Math.sin(Math.PI * clamp((t - SAY.saquin + 0.04) / 0.36))
      return { ...at(t), s: (1 + nod) * (1 + (PW / ICON - 1) * k), sy: 1 + (kit.height / PW - 1) * k, o: 1 - clamp((k - 0.15) / 0.4) }
    }),
    ...kit.pieces.map((p, i) => el(p.sp, { x: px + p.dx, y: py + p.dy }, rise(4.8 + i * DUR.stagger * 0.8, { dist: 70, from: 0.95, dur: 0.45 }))),
    el(await art.bubble('Siap, lapor!', 48), { x: 208, y: 1046 }, rise(5.42, { dist: 24, from: 0.7, dur: 0.3 }), leave(5.84)),
  ])
}

// 2 ---------- "Struk lecek? Jepret. Catatannya cakep."
// Lead: the shutter. The receipt then never leaves the lens: it rides along to the next station.
const RECEIPT = { y: 1012, s: 0.95 }
async function scan() {
  const RY = RECEIPT.y
  const total = await art.lifted(await art.pillPng('Total Rp 85.800', 62, { fill: C.lime, color: C.deep, icon: true }), { blur: 22, dy: 14 })
  const SHOT = HIT.flash
  const items = place(Y.scan, [
    await tag('SCAN STRUK', landing('scan') - 0.2),
    ...(await rows(
      row([['STRUK', SAY.struk + 0.06], ['LECEK?', SAY.lecek + 0.06]], TYPE.y1, TYPE.size1, { out: 7.42 }),
      row([['JEPRET.', SHOT, C.lime]], TYPE.y2, TYPE.size2, { out: 7.45 }),
      row([['CATATANNYA', SAY.catatannya + 0.14]], TYPE.y1, TYPE.size1),
      row([['CAKEP.', SAY.cakep, C.lime]], TYPE.y2, TYPE.size2)
    )),
    el(await art.lifted(await art.receipt({ crumpled: true })), { y: RY, s: RECEIPT.s }, between(5, SHOT), arrive('scan'), breathe({ r: 0.012, period: 2.2 }), () => ({ r: -0.06 })),
    el(await art.viewfinder(704, 836), { y: RY }, between(6.62, 7.62), (t) => {
      const p = ramp(t, 6.62, 0.42)
      const q = ramp(t, 7.42, DUR.out, EASE.exit)
      return { s: 1.22 - 0.22 * p + 0.08 * q, o: clamp((t - 6.62) / 0.12) * (1 - q) }
    }),
    el(await art.scanBar(600), { y: 0 }, between(7.56, 8.2), (t) => {
      const p = ramp(t, 7.56, 0.62)
      return { dy: RY - 420 + 700 * p, o: clamp((t - 7.56) / 0.1) * (1 - clamp((t - 8.06) / 0.14)) }
    }),
  ])
  // Lands exactly on the TOTAL line of the receipt, and rides along with it until the split is announced.
  const stamped = el(total, { y: RY + 210 }, rise(SAY.cakep - 0.02, { dist: 60, from: 0.8, dur: 0.42, curve: EASE.settle }), leave(9.42))
  return [...items, ...place(onLens, [stamped])]
}

/** The clean receipt, alive from the shutter until it is split at the next station. */
async function carriedReceipt() {
  const SHOT = HIT.flash
  return place(onLens, [
    el(await art.lifted(await art.receipt({ crumpled: false })), { y: RECEIPT.y, s: RECEIPT.s }, between(SHOT, SAY.pecah), (t) => ({
      s: 1 + 0.06 * (1 - ramp(t, SHOT, 0.4, EASE.enter)),
      r: 0.012 * Math.sin(clamp((t - 8.6) / 0.9) * Math.PI * 2), // sways once while it travels
    })),
  ])
}

const flash = async () => place(onLens, [
  el(await art.flash(), { y: 960, s: 60 }, between(HIT.flash, HIT.flash + 0.34), (t) => ({ o: 0.94 * (1 - ramp(t, HIT.flash + 0.034, 0.3, EASE.enter)) })),
])

// 3 ---------- "Split bill: yang pecah tagihannya, bukan temenannya."
// Lead: the receipt itself comes apart in three, turns into three shares, and closes up again.
async function split() {
  const CUT = SAY.pecah
  const strips = await art.thirds(await art.receipt({ crumpled: false }))
  const people = [['Kamu', '30.800', 212], ['Budi', '22.000', 540], ['Ani', '33.000', 868]]
  const shares = await Promise.all(people.map(([n, a]) => art.share(n, a)))
  const JOIN = SAY.bukan - 0.02
  const intro = await text('SPLIT BILL:', TYPE.size2 - 24, { fill: C.lime })
  const cards = []
  for (const i of [0, 1, 2]) {
    const x = people[i][2]
    const turn = CUT + 0.36 + i * 0.09
    cards.push(
      el(strips[i].sp, { x: MID + strips[i].dx * RECEIPT.s, y: RECEIPT.y, s: RECEIPT.s }, between(CUT, turn + 0.12), (t) => {
        const p = ramp(t, CUT, 0.42, EASE.enter)
        const q = ramp(t, turn, 0.12, EASE.exit)
        return { dx: (x - MID - strips[i].dx * RECEIPT.s) * p, r: [-0.035, 0, 0.035][i] * p * (1 - q), sx: Math.max(0.01, 1 - q), sy: 1 - 0.45 * q }
      }),
      el(shares[i], { x, y: RECEIPT.y }, between(turn + 0.12, JOIN + 0.3), (t) => {
        const p = ramp(t, turn + 0.12, 0.26, EASE.settle)
        const q = ramp(t, JOIN + 0.02 * Math.abs(i - 1), 0.28)
        return { sx: Math.max(0.01, p), sy: 1.04 - 0.04 * p, dx: (MID - x) * q, dy: -20 * q, s: 1 - 0.14 * q, o: 1 - clamp((q - 0.75) / 0.25) }
      })
    )
  }
  return place(Y.split, [
    // The spoken title shrinks into the feature tag that every station carries.
    el(intro, { y: 410 }, masked(410, 260, SAY.split - LEAD), (t) => {
      const k = ramp(t, 9.6, 0.26)
      return k >= 1 ? null : { dy: (TYPE.tagY - 410) * k, s: 1 - 0.78 * k, o: 1 - clamp((k - 0.6) / 0.4), clip: k > 0 ? [0, 700] : undefined }
    }),
    el(await art.tagPill('SPLIT BILL'), { y: TYPE.tagY }, (t) => (t < 9.72 ? null : { s: 1.25 - 0.25 * ramp(t, 9.72, 0.24, EASE.enter), o: clamp((t - 9.72) / 0.1) })),
    ...(await rows(
      row([['YANG', SAY.yang], ['PECAH', SAY.pecah]], TYPE.y1, TYPE.size1, { out: SAY.bukan - 0.26 }),
      row([['TAGIHANNYA,', SAY.tagihannya, C.lime]], TYPE.y2, TYPE.size2, { out: SAY.bukan - 0.23 }),
      row([['BUKAN', SAY.bukan + 0.04]], TYPE.y1, TYPE.size1),
      row([['TEMENANNYA.', SAY.temenannya, C.lime]], TYPE.y2, TYPE.size2)
    )),
    ...cards,
    el(await art.uiCard('split-bill-phone.webp', [203, 721, 554, 392], 1.66), { y: 1000 }, (t) => {
      const p = ramp(t, JOIN + 0.16, 0.44, EASE.enter)
      return t < JOIN + 0.16 ? null : { s: 0.72 + 0.28 * p, dy: 30 * (1 - p), o: clamp((t - JOIN - 0.16) / 0.12) }
    }),
  ])
}

// 4 ---------- "Boros di mana? Tanya AI. Dijawab angka, bukan omelan."
// Lead: the number. "38%" leaves its line in the real chat and becomes the biggest thing on screen.
async function advisor() {
  const K = 1.54
  const PY = 860
  const room = (t) => 150 * (1 - ramp(t, 14.22, 0.46)) // the chat moves up to make room for the number
  const mx = (x) => MID + (x - 480) * K
  const my = (y) => PY + (y - 492) * K
  const float = (t) => ({ dy: room(t) })
  const piece = async (r, ...motions) =>
    el(await art.ui('ai-advisor-phone.webp', r, K, r[3] > 60 ? 14 : 0), { x: mx(r[0] + r[2] / 2), y: my(r[1] + r[3] / 2) }, float, ...motions)
  const panel = await art.lifted(await require('./engine').png(940, 490, `<rect width="940" height="490" rx="40" fill="${C.card}"/><rect x="1.5" y="1.5" width="937" height="487" rx="39" fill="none" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="3"/>`))
  const typing = await art.dot(26, C.muted)
  const big = await text('38%', 262, { fill: C.lime })
  const ring = await shape(98, 60, `<rect x="4" y="4" width="90" height="52" rx="18" fill="none" stroke="${C.lime}" stroke-width="7"/>`)
  const second = await row([['BUKAN', SAY.bukan2], ['OMELAN.', SAY.omelan, C.pink]], TYPE.y2 - 8, TYPE.size2)
  const om = second.boxes[1]
  const strikeW = om.w + 20
  const LIFT = SAY.angka + 0.1
  return place(Y.advisor, [
    await tag('AI ADVISOR', landing('advisor') - 0.2),
    ...(await rows(
      row([['BOROS', SAY.boros + 0.14], ['DI', SAY.dimana + 0.04], ['MANA?', 12.6]], TYPE.y1, TYPE.size1, { out: 13.66 }),
      row([['TANYA', SAY.tanya], ['AI.', SAY.ai, C.lime]], TYPE.y2, TYPE.size2, { out: 13.88 }),
      row([['DIJAWAB', SAY.dijawab], ['ANGKA,', SAY.angka, C.lime]], TYPE.y1, TYPE.size1)
    )),
    ...second.items,
    el(await art.bar(strikeW, 18, C.white), { x: om.x, y: om.y + 4, r: -0.035 }, (t) => {
      const p = ramp(t, SAY.omelan + 0.2, 0.22)
      return p <= 0 ? null : { sx: Math.max(0.02, p), dx: (-strikeW / 2) * (1 - p) }
    }),
    el(panel, { y: PY }, arrive('advisor'), float),
    await piece([374, 359, 383, 71], rise(12.4, { dist: 46, from: 0.9 })),
    ...[0, 1, 2].map((i) => el(typing, { x: mx(214) + i * 42, y: my(500) }, float, between(13.2, 13.86), rise(13.2 + i * 0.1, { dist: 20, from: 0.5, dur: 0.25 }), (t) => ({ dy: -12 * Math.max(0, Math.sin((t - 13.3) * 9 - i * 0.9)) }))),
    ...(await Promise.all([468, 508, 548, 588].map((y, i) => piece([196, y, 568, 40], rise(13.9 + i * 0.1, { dist: 26, from: 0.98, dur: 0.4 }))))),
    el(ring, { x: mx(409), y: my(528) }, float, (t) => {
      const p = ramp(t, LIFT - 0.16, 0.26, EASE.enter)
      return t < LIFT - 0.16 ? null : { s: 1.5 - 0.5 * p, o: clamp((t - LIFT + 0.16) / 0.1) }
    }),
    el(big, { x: mx(409), y: my(528) }, float, (t) => {
      if (t < LIFT) return null
      const p = ramp(t, LIFT, 0.52)
      const side = ramp(t, LIFT, 0.52, EASE.enter)
      return { dx: (MID - mx(409)) * side, dy: (1282 - my(528)) * p, s: 0.12 + 0.88 * p, o: clamp((t - LIFT) / 0.1) }
    }),
    el(await text('Makanan & Minuman', 54, { weight: 800, tracking: 0 }), { y: 1440 }, rise(LIFT + 0.42, { dist: 30 })),
  ])
}

// 5 ---------- "Tiap hari, ada batas aman."
// Lead: one bar that fills left to right, 50 / 30 / 20. The number itself just sits there, calm.
async function aman() {
  const LEFT = 80
  const parts = [['50%', 'Kebutuhan', 456, C.lime, C.deep], ['30%', 'Keinginan', 272, C.green, C.deep], ['20%', 'Tabungan', 176, C.white, C.deep]]
  const items = []
  let x = LEFT
  for (const [i, [n, label, w, fill, ink]] of parts.entries()) {
    const at = SAY.batas - 0.1 + i * 0.15
    const left = x
    items.push(
      el(await shape(w, 108, `<rect width="${w}" height="108" rx="26" fill="${fill}"/>`), { x: left + w / 2, y: 1296 }, (t) => {
        if (t < at) return null
        const p = ramp(t, at, 0.32, EASE.enter)
        return { sx: 0.04 + 0.96 * p, dx: (-w / 2) * 0.96 * (1 - p), sy: 0.7 + 0.3 * p }
      }),
      el(await text(n, 56, { fill: ink, tracking: -1 }), { x: left + w / 2, y: 1296 }, rise(at + 0.12, { dist: 24, dur: 0.35 }))
    )
    const cap = await text(label, 35, { fill: C.white, weight: 800, tracking: 0 })
    items.push(el(cap, { x: Math.min(left + w / 2, 1004 - cap.w / 2), y: 1396 }, rise(at + 0.16, { dist: 24, dur: 0.35 })))
    x += w + 8
  }
  return place(Y.aman, [
    await tag('ANGGARAN 50/30/20', landing('aman') - 0.2),
    ...(await rows(
      row([['TIAP', SAY.tiap + 0.1], ['HARI,', SAY.hari + 0.12], ['ADA', SAY.ada]], TYPE.y1, TYPE.size1),
      row([['BATAS', SAY.batas, C.lime], ['AMAN.', SAY.aman, C.lime]], TYPE.y2, TYPE.size2)
    )),
    el(await art.uiCard('hero-phone.webp', [203, 469, 554, 344], 1.66), { y: 906 }, arrive('aman')),
    ...items,
  ])
}

// 6 ---------- "Jajan boleh, jebol jangan."
// Lead: the budget bar. It fills politely, pauses at the limit, then bursts through on "jebol".
async function jebol() {
  const M = art.METER
  const CY = 1040
  const left = MID - M.w / 2 + M.x
  const barY = CY - M.h / 2 + M.y + M.thick / 2
  const usable = M.bar - M.thick
  const fill = (t) => {
    if (t < 18.34) return 0
    const calm = 0.8 * ramp(t, 18.34, 0.54, EASE.move)
    const lean = -0.025 * ramp(t, 18.9, HIT.jebol - 18.92)
    const burst = 0.225 * ramp(t, HIT.jebol - 0.04, 0.16, EASE.enter)
    return calm + lean + burst
  }
  const burst = (t) => t >= HIT.jebol
  const caps = { calm: await art.dot(M.thick, C.lime), hot: await art.dot(M.thick, C.pink) }
  const px = { calm: await shape(100, M.thick, `<rect width="100" height="${M.thick}" fill="${C.lime}"/>`), hot: await shape(100, M.thick, `<rect width="100" height="${M.thick}" fill="${C.pink}"/>`) }
  const limitX = left + M.limit
  const budget = await text('Batas Rp 50rb', 38, { weight: 700, tracking: 0, fill: C.muted })
  const over = await art.pill('Lebih Rp 5rb', 38, { fill: C.pink, color: C.deep, h: 74, padX: 26 })
  const edge = MID + M.w / 2 - M.x
  const settle = arrive('jebol')
  return place(Y.jebol, [
    ...(await rows(
      row([['JAJAN', SAY.jajan + 0.04], ['BOLEH,', SAY.boleh]], TYPE.y1, TYPE.size1 + 8),
      row([['JANGAN.', SAY.jangan]], 706, 150)
    )),
    // The word hits on the same frame as the bar.
    el(await text('JEBOL', 236, { fill: C.pink }), { y: 524 }, (t) => {
      if (t < HIT.jebol - 0.07) return null
      const p = ramp(t, HIT.jebol - 0.07, 0.24, EASE.enter)
      return { s: 1.38 - 0.38 * p, o: clamp((t - HIT.jebol + 0.07) / 0.06) }
    }),
    el(await art.meter(), { y: CY }, settle),
    el(caps.calm, { x: left + M.thick / 2, y: barY }, settle, (t) => (fill(t) > 0 ? { sp: burst(t) ? caps.hot : caps.calm } : null)),
    el(px.calm, { x: left + M.thick / 2, y: barY }, settle, (t) => {
      const w = usable * fill(t)
      return w > 0.5 ? { sp: burst(t) ? px.hot : px.calm, sx: w / 100, dx: w / 2 } : null
    }),
    el(caps.calm, { x: left + M.thick / 2, y: barY }, settle, (t) => (fill(t) > 0 ? { sp: burst(t) ? caps.hot : caps.calm, dx: usable * fill(t) } : null)),
    // The limit: a post that gets knocked over, once.
    el(await art.bar(12, 156, C.white), { x: limitX, y: barY }, settle, (t) => {
      const k = ramp(t, HIT.jebol, 0.34, EASE.settle)
      return { r: 0.42 * k, dx: 22 * k, dy: 6 * k }
    }),
    el(budget, { x: edge - budget.w / 2, y: CY - M.h / 2 + 86 }, settle, leave(HIT.jebol, { dist: -30, dur: 0.12 })),
    el(over, { x: edge - over.w / 2, y: CY - M.h / 2 + 86 }, rise(HIT.jebol + 0.1, { dist: 26, from: 0.7, dur: 0.36, curve: EASE.settle })),
    el(await text('Terpakai Rp 55rb dari Rp 50rb', 44, { weight: 700, tracking: 0, fill: C.muted }), { x: 0, y: CY + M.h / 2 - 72 }, rise(HIT.jebol + 0.24, { dist: 24, dur: 0.36 }), () => ({ dx: MID })),
  ])
}

// 7 ---------- "Enam puluh lebih bank dan e-wallet, satu saku."
// Lead: one wave. The logos are dealt in, hold, then all go into a single pocket. Koin goes last.
async function bank() {
  const files = ['bca', 'gopay', 'mandiri', 'ovo', 'bri', 'dana', 'bni', null, 'jago', 'seabank', 'bsi', 'shopee', 'jenius', 'blu', 'cimb', 'permata', 'linkaja', 'btn', 'danamon', 'superbank']
  const SIZE = 164
  const PITCH = 186
  const GO = SAY.satu - 0.16
  const PY = 1206
  const MOUTH = 930
  const seats = await Promise.all(files.map(async (f, i) => {
    const c = i % 5
    const r = Math.floor(i / 5)
    return { sp: f ? await art.logoTile(`${f}.svg`, SIZE) : await art.rollCoin(), koin: !f, x: MID + (c - 2) * PITCH, y: 827 + r * PITCH, c, r, i }
  }))
  // Into the pocket: up over the lip, then down behind the front. Bottom rows leave first; Koin is last.
  const order = (s) => (s.koin ? 1 : ((3 - s.r) * 5 + Math.abs(s.c - 2) * 2) / 22)
  const leaves = (s) => GO + 0.27 * order(s)
  const into = (s) => (t) => {
    const at = leaves(s)
    const up = ramp(t, at, 0.28, EASE.move)
    const down = ramp(t, at + 0.22, 0.16, EASE.fall)
    if (down >= 1) return null
    return { dx: (MID + (s.c - 2) * 34 - s.x) * up, dy: (MOUTH - s.y) * up + 210 * down, s: 1 - 0.52 * up, r: 0.1 * (s.c - 2) * up }
  }
  const dealt = seats.filter((s) => !s.koin).sort((a, b) => a.r * 5 + a.c - (b.r * 5 + b.c))
  const OVER = 0.21
  const tiles = dealt.map((s, n) => (...when) => el(s.sp, { x: s.x, y: s.y }, rise(20.32 + 0.6 * (n / 18) ** 0.72, { dist: 90, from: 0.72, dur: 0.4 }), into(s), ...when))
  const outside = tiles.map((e, n) => e(between(0, leaves(dealt[n]) + OVER)))
  const inside = tiles.map((e, n) => e(between(leaves(dealt[n]) + OVER, 40)))
  const k = seats.find((s) => s.koin)
  const cheer = await art.armMove('rest', 'cheer', { mouth: 'open' })
  const pocketIn = (t) => {
    if (t < GO + 0.03) return null
    const p = ramp(t, GO + 0.03, 0.4, EASE.enter)
    const gulp = Math.sin(Math.PI * clamp((t - 22.26) / 0.24))
    return { dy: 620 * (1 - p), s: 0.94 + 0.06 * p, sy: 1 - 0.04 * gulp, sx: 1 + 0.025 * gulp }
  }
  const POP = 22.32
  const guest = (when) => el(k.sp, { x: k.x, y: k.y, s: R / 130 }, when, (t) => {
    const m = into(k)(t)
    return m && { ...m, s: 1 - 0.2 * ramp(t, leaves(k), 0.28) }
  })
  return place(Y.bank, [
    el(await text('60+', 330, { fill: C.lime }), { y: 400 }, (t) => {
      const at = SAY.enam + 0.1
      if (t < at) return null
      const p = ramp(t, at, 0.4, EASE.enter)
      return { s: 0.7 + 0.3 * p, dy: 110 * (1 - p), o: clamp((t - at) / 0.1) }
    }, leave(GO - 0.18)),
    ...(await rows(
      row([['BANK', SAY.bank], ['&', 21.0], ['E-WALLET,', SAY.ewallet + 0.02]], 616, 110, { out: GO - 0.15 }),
      row([['SATU', SAY.satu], ['SAKU.', SAY.saku, C.lime]], 392, 200)
    )),
    el(await text('Semua dompet, satu catatan.', 54, { weight: 800, tracking: 0 }), { y: 560 }, rise(22.3, { dist: 36, dur: 0.4 })),
    el(await art.pocketBack(), { y: PY - 178 }, pocketIn),
    ...inside,
    guest(between(leaves(k) + OVER, 40)),
    stand(cheer[0], MID, 0, 0.84, between(POP, 40), (t) => {
      const p = ramp(t, POP, 0.36, EASE.settle)
      return { dy: PY - 60 - 250 * p, sp: art.pick(cheer, ramp(t, POP + 0.06, 0.24, EASE.enter)) }
    }),
    el(await art.pocketFront(), { y: PY }, pocketIn),
    ...outside,
    guest(between(20.4, leaves(k) + OVER)),
  ])
}

// 8 ---------- "Langganan cukup sama tukang bakso."
// Lead: colour. The only lime screen of the film, and the calmest: a bowl, steam, one hop, one ting.
async function bakso() {
  const steam = await art.steam()
  const small = await art.meatball(150)
  const large = await art.meatball(178)
  const HOP = SAY.tukang - 0.06
  const settle = arrive('bakso', { dist: 130 })
  return place(Y.bakso, [
    ...(await rows(
      row([['LANGGANAN', SAY.langganan + 0.1], ['CUKUP', SAY.cukup]], TYPE.y1, TYPE.size1, { fill: C.deep }),
      row([['SAMA', SAY.sama], ['TUKANG', SAY.tukang]], TYPE.y2 - 16, TYPE.size1 + 6, { fill: C.deep }),
      row([['BAKSO.', SAY.bakso]], 652, 230, { fill: C.deep })
    )),
    ...[430, 545, 656].map((x, i) => el(steam, { x, y: 930 }, settle, breathe({ dy: 12, period: 2.4, phase: i * 0.3 }), (t) => ({ o: 0.75 + 0.25 * Math.sin(t * 2.4 + i * 2) }))),
    ...[[400, 1118, small], [682, 1118, small], [540, 1100, large]].map(([x, y, sp], i) =>
      el(sp, { x, y }, settle, (t) => {
        const u = clamp((t - HOP) / 0.42)
        return i === 2 ? { dy: -110 * 4 * u * (1 - u), r: 0.5 * EASE.breath(u) } : {}
      })
    ),
    el(await art.bowl(), { y: 1262 }, settle, (t) => {
      const u = clamp((t - HOP - 0.42) / 0.2)
      return { sy: 1 - 0.025 * Math.sin(Math.PI * u) }
    }),
    el(await art.bubble('ting!', 56, { fill: C.deep, color: C.lime }), { x: 850, y: 944, r: 0.06 }, rise(HOP + 0.4, { dist: 26, from: 0.6, dur: 0.3 })),
  ])
}

// 9 ---------- "Ini sekali bayar: lima belas ribu, selamanya."
// Lead: one slam, then nothing moves for a full second.
const PILL = { harga: 1200, pamit: 1290 }
async function harga() {
  const SLAM = HIT.price
  const old = await text('Rp 25.000', 104, { fill: C.muted, weight: 800 })
  const sw = old.w + 50
  return place(Y.harga, [
    el(await art.glow(1500, C.lime, 0.2), { y: 756 }, (t) => (t < SLAM - 0.05 ? null : { s: 0.7 + 0.3 * ramp(t, SLAM - 0.05, 0.5, EASE.enter), o: ramp(t, SLAM - 0.05, 0.25, EASE.enter) })),
    ...(await rows(
      row([['INI', SAY.ini + 0.2], ['SEKALI', SAY.sekali], ['BAYAR:', SAY.bayar]], 360, TYPE.size1),
      row([['SELAMANYA.', SAY.selamanya]], 966, 148)
    )),
    el(old, { y: 536 }, rise(25.56, { dist: 40 })),
    el(await art.bar(sw, 14, C.pink), { y: 540, r: -0.04 }, (t) => {
      const p = ramp(t, 25.92, 0.2)
      return p <= 0 ? null : { sx: Math.max(0.02, p), dx: (-sw / 2) * (1 - p) }
    }),
    el(await text('Rp 15.000', 180, { fill: C.lime }), { y: 756 }, (t) => {
      if (t < SLAM - 0.1) return null
      const p = ramp(t, SLAM - 0.1, 0.22, EASE.enter)
      return { s: 1.55 - 0.55 * p, o: clamp((t - SLAM + 0.1) / 0.07) }
    }),
  ])
}

/** The URL arrives with the price and then never leaves the lens until the last frame. */
async function carriedUrl() {
  const image = await art.pillPng('saquin.rapikan.id', 74, { fill: C.white, color: C.deep, h: 148 })
  return place(onLens, [
    el(await art.lifted(image, { blur: 26, dy: 16 }), { y: PILL.harga }, rise(HIT.price + 0.1, { dist: 60, from: 0.86, dur: 0.4 }), (t) => ({ dy: (PILL.pamit - PILL.harga) * ramp(t, 27.82, 0.68, EASE.camera) })),
    el(await text('Rp 15.000 sekali bayar, akses selamanya', 45, { weight: 800, tracking: 0 }), { y: 1408 }, rise(28.72, { dist: 30 })),
  ])
}

// 10 --------- "SaquIn sekarang. Biar uangmu, kalau pergi, pamit."
// Lead: Koin walks home along the same line he ran away on, stops, and says it.
async function pamit() {
  const S = 0.8
  const base = HOME - (art.KOIN.ground - art.KOIN.middle) * S
  const walk = await art.walkCycle({ bindle: true, look: 1 })
  const wave = await art.armMove('rest', 'wave', { bindle: true, mouth: 'open' })
  const still = await art.koin({ bindle: true })
  const go = (t) => ramp(t, 28.5, 2.1, EASE.breath)
  const SHRINK = 29.1
  return place(Y.pamit, [
    el(await art.appIcon(260), { y: 420 }, between(27.8, 40), arrive('pamit'), (t) => {
      const k = ramp(t, SHRINK, 0.36)
      return { dy: (212 - 420) * k, s: 1 - 0.58 * k }
    }),
    ...(await rows(
      row([['SaquIn', SAY.saquin2 + 0.12], ['sekarang.', SAY.sekarang2 + 0.04]], 664, 132, { out: SHRINK - 0.02 }),
      row([['BIAR', SAY.biar], ['UANGMU,', SAY.uangmu3]], 372, TYPE.size1),
      row([['KALAU', SAY.kalau], ['PERGI,', SAY.pergi2]], 508, TYPE.size1),
      row([['PAMIT.', SAY.pamit, C.lime]], 706, 246)
    )),
    stand(walk[0], 0, base, S, between(28.4, 40), (t) => {
      const k = go(t)
      const sp = k < 1 ? walk[Math.floor(k * 62) % 12] : t < SAY.pamit - 0.12 ? still : art.pick(wave, ramp(t, SAY.pamit - 0.12, 0.24, EASE.enter))
      return { dx: -190 + 610 * k, sp, dy: k < 1 ? -6 * Math.abs(Math.sin((k * 62 * Math.PI) / 6)) : 0 }
    }),
    el(await art.bubble('Pamit ya!', 58), { x: 760, y: 938 }, rise(SAY.pamit + 0.06, { dist: 24, from: 0.7, dur: 0.3 })),
  ])
}

/** Draw order is world order: neighbours never overlap, carried objects sit on top of their stations. */
async function film() {
  const parts = await Promise.all([hook(), lapor(), scan(), split(), advisor(), aman(), jebol(), bank(), bakso(), harga(), pamit(), carriedReceipt(), carriedUrl(), flash()])
  const [a, b, c, d, e, f, g, h, i, j, k, receipt, url, light] = parts
  const tail = c.splice(-2) // scan bar and the total sit on top of the receipt
  const finder = c.splice(-1)
  return [...a, ...b, ...c, ...receipt, ...finder, ...tail, ...d, ...e, ...f, ...g, ...h, ...i, ...j, ...k, ...url, ...light]
}

const rolling = async () => ({ roll: await art.rollCoin(), dot: await art.dot(13, C.white), darkDot: await art.dot(13, C.deep), glowDot: await art.dot(17, C.lime) })

/** Cover: the hook, readable at thumbnail size. */
async function cover() {
  const sp = await art.koin({ step: 0.9, arms: ['sneak', 'sneak', 0], look: 1, mouth: 'shush' })
  return [
    ...(await rows(row([['UANGMU', null], ['NGGAK', null]], 520, 126), row([['HILANG.', null, C.lime]], 700, 240, { max: 940 }))),
    el(await art.pill('Cuma pergi nggak bilang.', 58, { fill: C.white, color: C.deep }), { y: 890 }),
    stand(sp, 560, GROUND - 218 * 0.9, 0.9),
  ]
}

module.exports = { film, rolling, cover }
