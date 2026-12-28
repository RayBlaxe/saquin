// Renders every app icon from public/icons/icon.svg. Run: bun run gen-icons
const path = require('node:path')
const sharp = require('sharp')

const root = path.join(__dirname, '..')
const source = path.join(root, 'public/icons/icon.svg')
const BRAND_BG = '#0F3D3E'

// `fullBleed` fills the rounded corners: maskable and iOS icons are cropped by the OS.
const OUTPUTS = [
  { file: 'public/icons/app-icon.png', size: 512 },
  { file: 'public/icons/icon-192x192.png', size: 192 },
  { file: 'public/icons/icon-512x512.png', size: 512 },
  { file: 'public/icons/icon-maskable-512x512.png', size: 512, fullBleed: true },
  { file: 'public/icons/apple-touch-icon.png', size: 180, fullBleed: true },
  { file: 'app/icon.png', size: 256 },
]

async function main() {
  for (const { file, size, fullBleed } of OUTPUTS) {
    let image = sharp(source, { density: 288 }).resize(size, size)
    if (fullBleed) image = image.flatten({ background: BRAND_BG })
    await image.png().toFile(path.join(root, file))
    console.log(`${file} (${size}x${size})`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
