/**
 * Brand glyphs from Simple Icons (CC0) + LinkedIn path (removed from upstream SI).
 * Variants: brand (official colors) | monochrome (grey B&W) | palette/<brand>/<primary|accent>.
 * Run again after changing a brand's palette in src/config/brands.json or adding a brand.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-js'
import * as SimpleIcons from 'simple-icons'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..', 'public', 'assets', 'icons')
const SIZE = 48
const INNER = 40
const SCALE = INNER / 24
const OFFSET = (SIZE - INNER) / 2
const MONOCHROME = '5C6370'

/** @type {Record<string, { hex: string, path: string, stroke?: boolean }>} */
const ICONS = {
  linkedin: {
    hex: '0A66C2',
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  },
  facebook: pick(SimpleIcons.siFacebook),
  instagram: pick(SimpleIcons.siInstagram),
  whatsapp: pick(SimpleIcons.siWhatsapp),
  x: pick(SimpleIcons.siX),
  youtube: pick(SimpleIcons.siYoutube),
  tiktok: pick(SimpleIcons.siTiktok),
  // A plain globe: this links to the person's website, not to any particular brand.
  website: {
    hex: '3B5BA5',
    stroke: true,
    path: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM2 12h20M12 2c3 2.7 4.5 6 4.5 10S15 19.3 12 22M12 2C9 4.7 7.5 8 7.5 12S9 19.3 12 22',
  },
}

/** @param {import('simple-icons').SimpleIcon | undefined} icon */
function pick(icon) {
  if (!icon) throw new Error('Missing Simple Icon export')
  return { hex: icon.hex, path: icon.path }
}

function svgMarkup(path, colour, stroke) {
  const paint = stroke
    ? `fill="none" stroke="${colour}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`
    : `fill="${colour}"`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <g transform="translate(${OFFSET},${OFFSET}) scale(${SCALE})">
    <path d="${path}" ${paint}/>
  </g>
</svg>`
}

function toPng(svg) {
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: SIZE } })
  return resvg.render().asPng()
}

/** @param {string} folder @param {(icon: { hex: string }) => string} colourFor */
async function writeSet(folder, colourFor) {
  const dir = join(root, folder)
  await mkdir(dir, { recursive: true })
  for (const [name, icon] of Object.entries(ICONS)) {
    await writeFile(join(dir, `${name}.png`), toPng(svgMarkup(icon.path, colourFor(icon), icon.stroke)))
  }
}

await writeSet('brand', (icon) => `#${icon.hex}`)
await writeSet('monochrome', () => `#${MONOCHROME}`)

const brands = JSON.parse(await readFile(join(__dirname, '..', 'src', 'config', 'brands.json'), 'utf8'))
for (const brand of brands) {
  for (const key of ['primary', 'accent']) await writeSet(join('palette', brand.id, key), () => brand.palette[key])
}

// A neutral silhouette, so that photo layouts are not empty before a photo is added.
const silhouette = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
  <rect width="320" height="320" fill="#d9dee5"/>
  <circle cx="160" cy="128" r="62" fill="#9aa5b4"/>
  <path d="M48 320c0-66 50-112 112-112s112 46 112 112Z" fill="#9aa5b4"/>
</svg>`
await writeFile(join(root, '..', 'placeholder-headshot.png'), new Resvg(silhouette).render().asPng())

console.log('Social icon PNGs and the placeholder headshot written to public/assets/')