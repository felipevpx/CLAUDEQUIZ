// Gera public/og-image.png (1200×630) a partir de public/og-image.svg.
// Redes sociais (LinkedIn, WhatsApp, X, Facebook) não aceitam SVG em og:image.
//   npm run build:og
import sharp from 'sharp'

const svg = new URL('../public/og-image.svg', import.meta.url)
const png = new URL('../public/og-image.png', import.meta.url)

const info = await sharp(svg.pathname.replace(/^\/([A-Za-z]:)/, '$1'), { density: 144 })
  .resize(1200, 630)
  .png({ compressionLevel: 9 })
  .toFile(png.pathname.replace(/^\/([A-Za-z]:)/, '$1'))
console.log(`public/og-image.png: ${info.width}×${info.height}, ${info.size} bytes`)
