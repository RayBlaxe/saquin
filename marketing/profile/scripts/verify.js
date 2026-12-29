// Checks the profile kit and content copy. Run from the repo root: node marketing/profile/scripts/verify.js
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const { blocks } = require('./read-bios')

const PROFILE = path.join(__dirname, '..')
const CONTENT = path.join(PROFILE, '..', 'content')

const IMAGES = {
  'avatar-1024.png': [1024, 1024],
  'avatar-512.png': [512, 512],
  'avatar-256.png': [256, 256],
  'x-banner.png': [1500, 500],
  'threads-banner.png': [1500, 500],
  'youtube-banner.png': [2048, 1152],
  'highlights/01-fitur.png': [1080, 1080],
  'highlights/02-harga.png': [1080, 1080],
  'highlights/03-cara-bayar.png': [1080, 1080],
  'highlights/04-split-bill.png': [1080, 1080],
  'highlights/05-tanya.png': [1080, 1080],
  'preview-x.png': [1200, 700],
  'preview-threads.png': [1200, 700],
  'preview-youtube.png': [1200, 800],
  'preview-ig.png': [1200, 800],
}
const MAX_BYTES = 2 * 1024 * 1024

const failures = []

/** X counts any link as 23 characters and an emoji as 2. */
const xLength = (text) =>
  [...text.replace(/(https:\/\/)?saquin\.rapikan\.id/g, 'x'.repeat(23))].reduce((n, c) => n + (/\p{Extended_Pictographic}/u.test(c) ? 2 : 1), 0)

async function main() {
  for (const [file, [width, height]] of Object.entries(IMAGES)) {
    const target = path.join(PROFILE, file)
    const meta = await sharp(target).metadata()
    const { size } = fs.statSync(target)
    if (meta.width !== width || meta.height !== height) failures.push(`${file}: ${meta.width}x${meta.height}, expected ${width}x${height}`)
    if (size > MAX_BYTES) failures.push(`${file}: ${size} bytes is over 2 MB`)
    console.log(`${file.padEnd(30)} ${meta.width}x${meta.height} ${(size / 1024).toFixed(0)} KB`)
  }

  const documents = [
    ...['bios.md', 'posts.md', 'README.md'].map((f) => path.join(PROFILE, f)),
    ...['calendar-14-hari.md', 'sample-posts.md', 'hashtags.md', 'ideas-more.md'].map((f) => path.join(CONTENT, f)),
  ]
  let counted = 0
  for (const file of documents) {
    const name = path.basename(file)
    const source = fs.readFileSync(file, 'utf8')
    // Indonesian mobile numbers (08…, +62…) and WhatsApp links.
    if (/(?:\+?62|\b0)[\s-]?8\d{1,3}[\s-]?\d{3,4}[\s-]?\d{3,5}|wa\.me/.test(source)) failures.push(`${name}: contains a phone number or wa.me link`)
    for (const email of source.match(/[\w.+-]+@[\w-]+\.[\w.]*\w/g) ?? []) {
      if (email !== 'saquin@rapikan.id') failures.push(`${name}: unexpected email ${email}`)
    }
    for (const b of blocks(file)) {
      if (!b.limit) continue
      const length = b.limit === 280 ? xLength(b.text) : [...b.text].length
      counted += 1
      if (length > b.limit) failures.push(`${name} › ${b.platform} › ${b.field}: ${length}/${b.limit}`)
    }
  }
  console.log(`\n${counted} copy blocks checked against their limits in ${documents.length} files`)

  if (failures.length) {
    console.error(`\n${failures.join('\n')}`)
    process.exit(1)
  }
  console.log('All checks passed')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
