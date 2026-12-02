/** Files dropped into a brand folder show up in the builder without editing brands.json. */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { brands } from '../config/brands'

const SCRIPT = join(process.cwd(), 'scripts', 'sync-brand-assets.mjs')

const png = (width: number, height: number) => {
  const bytes = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes)
  bytes.writeUInt32BE(13, 8)
  bytes.write('IHDR', 12, 'ascii')
  bytes.writeUInt32BE(width, 16)
  bytes.writeUInt32BE(height, 20)
  return bytes
}
const jpeg = (width: number, height: number) => {
  const app0 = Buffer.concat([Buffer.from([0xff, 0xe0, 0x00, 0x10]), Buffer.alloc(14)])
  const frame = Buffer.from([0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 255, width >> 8, width & 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, frame])
}
const gif = (width: number, height: number) => {
  const bytes = Buffer.alloc(13)
  bytes.write('GIF89a', 0, 'ascii')
  bytes.writeUInt16LE(width, 6)
  bytes.writeUInt16LE(height, 8)
  return bytes
}

const folders: string[] = []
afterEach(() => {
  while (folders.length) rmSync(folders.pop()!, { recursive: true, force: true })
})

/** A small copy of the project, with one brand and the files given. */
function project(files: Record<string, Buffer | string>, brandExtras: object = {}) {
  const root = mkdtempSync(join(tmpdir(), 'signoff-assets-'))
  folders.push(root)
  const put = (path: string, content: Buffer | string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  put(
    'src/config/brands.json',
    JSON.stringify([
      {
        id: 'demo',
        name: 'Demo Brand',
        defaults: { website: 'https://demo.test' },
        logos: [{ id: 'main', file: 'logos/listed.png' }],
        banners: [],
        ...brandExtras,
      },
    ]),
  )
  put('src/__tests__/publishedAssets.json', JSON.stringify(['assets/brands/demo/old/gone.png']))
  for (const [path, content] of Object.entries(files)) put(`public/assets/brands/demo/${path}`, content)
  return root
}

const run = (root: string, ...flags: string[]) => {
  try {
    const out = execFileSync(process.execPath, [SCRIPT, '--root', root, ...flags], { encoding: 'utf8', stdio: 'pipe' })
    return { code: 0, out }
  } catch (error) {
    const failure = error as { status: number; stdout: string; stderr: string }
    return { code: failure.status, out: failure.stdout + failure.stderr }
  }
}
const generated = (root: string) => JSON.parse(readFileSync(join(root, 'src/config/brandAssets.generated.json'), 'utf8'))
const published = (root: string): string[] => JSON.parse(readFileSync(join(root, 'src/__tests__/publishedAssets.json'), 'utf8'))

describe('finding assets in brand folders', () => {
  it('turns files into logos, banners and photos, reading sizes from the files', () => {
    const root = project({
      'logos/listed.png': png(100, 100),
      'logos/wide.png': png(640, 336),
      'logos/Brand_white-logo.jpg': jpeg(1080, 474),
      'logos/tall-card.png': png(571, 761),
      'banners/Spring sale 1120 x 200 ends 2027-03-31.png': png(1120, 200),
      'banners/small.gif': gif(400, 100),
      'people/jane doe.jpg': jpeg(320, 320),
    })
    expect(run(root).code).toBe(0)
    const demo = generated(root).demo

    const byLabel = (items: { label: string }[], label: string) => items.find((i) => i.label === label)
    expect(demo.logos.map((l: { file: string }) => l.file)).not.toContain('logos/listed.png') // already written in brands.json
    expect(byLabel(demo.logos, 'Wide')).toMatchObject({ width: 160, height: 84, naturalWidth: 640, naturalHeight: 336, alt: 'Demo Brand' })
    expect(byLabel(demo.logos, 'Brand white logo (for dark backgrounds)')).toBeDefined()
    expect(byLabel(demo.logos, 'Tall card')).toMatchObject({ hasBackground: true })
    expect(byLabel(demo.logos, 'Wide')).not.toHaveProperty('hasBackground')

    expect(byLabel(demo.banners, 'Spring sale')).toMatchObject({
      file: 'banners/Spring sale 1120 x 200 ends 2027-03-31.png',
      width: 560,
      height: 100,
      endsOn: '2027-03-31',
      defaultUrl: 'https://demo.test',
      alt: 'Spring sale',
    })
    expect(byLabel(demo.banners, 'Small')).toMatchObject({ width: 400, height: 100 })
    expect(demo.photos).toEqual([{ id: 'jane-doe', label: 'Jane doe', file: 'people/jane doe.jpg', alt: '' }])
  })

  it('skips what email apps cannot show, what is hidden and what cannot be read, and says why', () => {
    const root = project({
      'banners/art.webp': Buffer.from('webp'),
      'banners/vector.svg': '<svg/>',
      'banners/broken.png': Buffer.from('not an image'),
      'banners/.hidden.png': png(1120, 200),
      'banners/fine.png': png(1120, 200),
    })
    const { out } = run(root)
    expect(generated(root).demo.banners.map((b: { label: string }) => b.label)).toEqual(['Fine'])
    expect(out).toContain('art.webp: skipped')
    expect(out).toContain('vector.svg: skipped')
    expect(out).toContain('broken.png: skipped')
  })

  it('applies overrides: a better label, alt text, destination and end date, or ignoring a file', () => {
    const root = project(
      { 'banners/campaign.png': png(1120, 200), 'logos/old.png': png(640, 336), 'logos/new.png': png(640, 336) },
      {
        assetOverrides: {
          'banners/campaign.png': { label: 'Spring 2027', alt: 'Spring offer', defaultUrl: 'https://demo.test/spring', endsOn: '2027-05-01' },
          'logos/old.png': { ignore: true },
        },
      },
    )
    run(root)
    const demo = generated(root).demo
    expect(demo.banners[0]).toMatchObject({ id: 'spring-2027', label: 'Spring 2027', alt: 'Spring offer', defaultUrl: 'https://demo.test/spring', endsOn: '2027-05-01' })
    expect(demo.logos.map((l: { label: string }) => l.label)).toEqual(['New'])
  })

  it('gives files with the same name different ids', () => {
    const root = project({ 'banners/promo.png': png(1120, 200), 'banners/promo.jpg': jpeg(1120, 200) })
    run(root)
    const ids = generated(root).demo.banners.map((b: { id: string }) => b.id)
    expect(new Set(ids).size).toBe(2)
  })

  it('only ever adds to the list of published images, and the result is stable', () => {
    const root = project({ 'banners/new.png': png(1120, 200) })
    run(root)
    expect(published(root)).toEqual(['assets/brands/demo/banners/new.png', 'assets/brands/demo/old/gone.png'])
    const first = readFileSync(join(root, 'src/config/brandAssets.generated.json'), 'utf8')
    rmSync(join(root, 'public/assets/brands/demo/banners/new.png'))
    run(root)
    expect(published(root)).toContain('assets/brands/demo/banners/new.png') // never removed
    run(root)
    expect(readFileSync(join(root, 'src/config/brandAssets.generated.json'), 'utf8')).not.toBe(first)
  })

  it('--check passes when up to date, fails with advice when a file was added, and changes nothing', () => {
    const root = project({ 'banners/one.png': png(1120, 200) })
    run(root)
    expect(run(root, '--check').code).toBe(0)
    writeFileSync(join(root, 'public/assets/brands/demo/banners/two.png'), png(1120, 200))
    const stale = run(root, '--check')
    expect(stale.code).toBe(1)
    expect(stale.out).toContain('npm run sync:assets')
    expect(generated(root).demo.banners).toHaveLength(1)
  })
})

describe('the real brand folders', () => {
  it('are in step with what the builder lists', () => {
    const check = run(process.cwd(), '--check')
    expect(check.out, check.out).not.toContain('Out of date')
    expect(check.code).toBe(0)
  })

  it('give every logo, banner and photo a file that exists and an id that is only used once', () => {
    for (const brand of brands) {
      for (const [kind, items] of [['logo', brand.logos], ['banner', brand.banners], ['photo', brand.photos ?? []]] as const) {
        const ids = items.map((i) => i.id)
        expect(new Set(ids).size, `${brand.id} ${kind} ids`).toBe(ids.length)
        for (const item of items) {
          expect(existsSync(join(process.cwd(), 'public/assets/brands', brand.id, item.file)), `${brand.id} ${item.file}`).toBe(true)
        }
      }
    }
  })

  it('include the 2027 AMC banner that was dropped into the folder', () => {
    const banner = brands.find((b) => b.id === 'amc')!.banners.find((b) => b.file.startsWith('banners/AMC Awards campaign banner'))
    expect(banner).toMatchObject({ label: '2027 AMC Awards', width: 560, height: 100 })
  })
})
