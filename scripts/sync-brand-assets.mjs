/**
 * Finds the logos, banners and photos that have been dropped into a brand's folder, so that they
 * appear in the builder without anyone editing brands.json.
 *
 *   public/assets/brands/<brand-id>/logos/    -> logo options
 *   public/assets/brands/<brand-id>/banners/  -> campaign banners
 *   public/assets/brands/<brand-id>/people/   -> photos to choose from for the headshot
 *
 * Only PNG, JPG and GIF are used: they are the formats email apps display reliably.
 * Anything already listed in brands.json is left as written. Sizes are read from the image files.
 * Details that a file name cannot carry go in a brand's `assetOverrides` in brands.json, keyed by
 * the path inside the brand folder:
 *   { "banners/spring.png": { "label": "…", "alt": "…", "defaultUrl": "…", "endsOn": "2027-03-31" } }
 *   { "logos/old.png": { "ignore": true } }
 *
 * Writes src/config/brandAssets.generated.json, and adds new paths to the list of published images
 * (src/__tests__/publishedAssets.json). That list is only ever added to.
 *
 * Usage: node scripts/sync-brand-assets.mjs [--check] [--root <folder>]
 *   --check  change nothing, and exit with an error if the generated file is out of date.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const check = args.includes('--check')
const rootAt = args.indexOf('--root')
const root = rootAt >= 0 ? args[rootAt + 1] : join(dirname(fileURLToPath(import.meta.url)), '..')

const BRANDS_JSON = join(root, 'src', 'config', 'brands.json')
const GENERATED = join(root, 'src', 'config', 'brandAssets.generated.json')
const PUBLISHED = join(root, 'src', '__tests__', 'publishedAssets.json')
const BRAND_DIR = join(root, 'public', 'assets', 'brands')

const FORMATS = new Set(['.png', '.jpg', '.jpeg', '.gif'])
const FOLDERS = { logos: 'logos', banners: 'banners', people: 'photos', photos: 'photos' }
const MAX_BANNER_PX = 560
const LOGO_BOX = { width: 160, height: 110 }
const HEAVY_BYTES = 150_000

const notes = []
const note = (text) => notes.push(text)

/** Width and height from the start of the file, or null when it cannot be read. */
function imageSize(buffer, extension) {
  try {
    if (extension === '.png') {
      if (buffer.toString('ascii', 1, 4) !== 'PNG') return null
      return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
    }
    if (extension === '.gif') {
      return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) }
    }
    if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return null
    let at = 2
    while (at + 9 < buffer.length) {
      if (buffer[at] !== 0xff) {
        at += 1
        continue
      }
      const marker = buffer[at + 1]
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        at += 2
        continue
      }
      const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)
      if (isFrame) return { height: buffer.readUInt16BE(at + 5), width: buffer.readUInt16BE(at + 7) }
      at += 2 + buffer.readUInt16BE(at + 2)
    }
  } catch {
    // fall through
  }
  return null
}

const slug = (text) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const END_DATE = /[\s_-]*\b(?:ends?|until)[\s_-]*(\d{4}-\d{2}-\d{2})\b/i
const DIMENSIONS = /[\s_-]*\b\d{2,5}\s*[x×]\s*\d{2,5}\b/gi

function endDateIn(name) {
  const match = END_DATE.exec(name)
  return match ? match[1] : undefined
}

/** "AMC Awards campaign banner 1120 x 200 ends 2026-12-31" becomes "AMC Awards campaign banner". */
function labelFrom(name) {
  const words = name.replace(END_DATE, '').replace(DIMENSIONS, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
  return words ? words[0].toUpperCase() + words.slice(1) : name
}

const fit = (size, box) => {
  const scale = Math.min(box.width / size.width, box.height / size.height, 0.5)
  return { width: Math.max(1, Math.round(size.width * scale)), height: Math.max(1, Math.round(size.height * scale)) }
}

function readFolder(brand, folder, kind, overrides, taken) {
  const dir = join(BRAND_DIR, brand.id, folder)
  if (!existsSync(dir)) return []
  const listed = new Set([...brand.logos, ...brand.banners].map((item) => item.file))
  const found = []
  for (const name of readdirSync(dir).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    const path = `${folder}/${name}`
    const extension = extname(name).toLowerCase()
    if (!statSync(join(dir, name)).isFile() || name.startsWith('.')) continue
    if (listed.has(path) || overrides[path]?.ignore) continue
    if (!FORMATS.has(extension)) {
      note(`${brand.id}/${path}: skipped, because email apps cannot show ${extension || 'this'} files. Use PNG, JPG or GIF.`)
      continue
    }
    const buffer = readFileSync(join(dir, name))
    const size = imageSize(buffer, extension)
    if (!size || !size.width || !size.height) {
      note(`${brand.id}/${path}: skipped, because its size could not be read.`)
      continue
    }
    const base = basename(name, extname(name))
    const custom = overrides[path] ?? {}
    const label = custom.label ?? labelFrom(base)
    let id = slug(custom.label ?? labelFrom(base)) || slug(base) || 'asset'
    for (let n = 2; taken.has(`${kind}:${id}`); n += 1) id = `${slug(label)}-${n}`
    taken.add(`${kind}:${id}`)
    if (buffer.length > HEAVY_BYTES) note(`${brand.id}/${path}: ${Math.round(buffer.length / 1024)} KB is heavy for email. Under about 150 KB loads faster.`)

    if (kind === 'logo') {
      const shown = fit(size, LOGO_BOX)
      const dark = /white/i.test(base)
      found.push({
        id,
        label: custom.label ?? (dark ? `${label} (for dark backgrounds)` : label),
        file: path,
        ...(custom.hasBackground ?? /-card$/i.test(base) ? { hasBackground: true } : {}),
        width: shown.width,
        height: shown.height,
        naturalWidth: size.width,
        naturalHeight: size.height,
        alt: custom.alt ?? brand.name,
      })
    } else if (kind === 'banner') {
      if (size.width < 1120) note(`${brand.id}/${path}: ${size.width}px wide. 1120px keeps it sharp on high-resolution screens.`)
      const width = Math.min(MAX_BANNER_PX, size.width >= 1120 ? Math.round(size.width / 2) : size.width)
      const endsOn = custom.endsOn ?? endDateIn(base)
      found.push({
        id,
        label,
        file: path,
        width,
        height: Math.round((size.height * width) / size.width),
        defaultUrl: custom.defaultUrl ?? brand.defaults.website,
        alt: custom.alt ?? label,
        ...(endsOn ? { endsOn } : {}),
      })
    } else {
      found.push({ id, label, file: path, alt: custom.alt ?? '' })
    }
  }
  return found
}

const brands = JSON.parse(readFileSync(BRANDS_JSON, 'utf8'))
const generated = {}
const published = []

for (const brand of brands) {
  const overrides = brand.assetOverrides ?? {}
  const taken = new Set()
  for (const item of brand.logos) taken.add(`logo:${item.id}`)
  for (const item of brand.banners) taken.add(`banner:${item.id}`)
  const result = { logos: [], banners: [], photos: [] }
  for (const [folder, group] of Object.entries(FOLDERS)) {
    const kind = group === 'logos' ? 'logo' : group === 'banners' ? 'banner' : 'photo'
    const target = kind === 'logo' ? 'logos' : kind === 'banner' ? 'banners' : 'photos'
    result[target].push(...readFolder(brand, folder, kind, overrides, taken))
  }
  if (result.logos.length || result.banners.length || result.photos.length) generated[brand.id] = result
  for (const item of [...result.logos, ...result.banners, ...result.photos]) {
    published.push(`assets/brands/${brand.id}/${item.file}`)
  }
}

const generatedText = `${JSON.stringify(generated, null, 2)}\n`
const stored = existsSync(PUBLISHED) ? JSON.parse(readFileSync(PUBLISHED, 'utf8')) : []
const publishedAll = [...new Set([...stored, ...published])].sort()
const publishedText = `${JSON.stringify(publishedAll, null, 2)}\n`

const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8').replace(/\r\n/g, '\n') : '')
const outOfDate = [
  read(GENERATED) !== generatedText && 'src/config/brandAssets.generated.json',
  read(PUBLISHED) !== publishedText && 'src/__tests__/publishedAssets.json',
].filter(Boolean)

if (check) {
  if (outOfDate.length) {
    console.error(`Out of date: ${outOfDate.join(', ')}. Run: npm run sync:assets`)
    process.exit(1)
  }
} else {
  if (outOfDate.includes('src/config/brandAssets.generated.json')) writeFileSync(GENERATED, generatedText)
  if (outOfDate.includes('src/__tests__/publishedAssets.json')) writeFileSync(PUBLISHED, publishedText)
  const count = Object.values(generated).reduce((n, r) => n + r.logos.length + r.banners.length + r.photos.length, 0)
  console.log(`Brand assets: ${count} found in folders${outOfDate.length ? ` (updated ${outOfDate.join(', ')})` : ''}.`)
}
for (const text of notes) console.log(`  note: ${text}`)
