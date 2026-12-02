import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { compileSignatureHtml } from '../compiler/compileSignature'
import { brands, getBrandById } from '../config/brands'
import { CUSTOM_BANNER_ID, MAX_CTA_BUTTONS } from '../config/constants'
import { CUSTOM_FIELD_GROUPS, createPresetField } from '../config/customFieldPresets'
import { applyTemplateToState, createDefaultState } from '../config/defaults'
import { showsLogo } from '../config/templateCapabilities'
import { TEMPLATE_LAYOUT_PRESETS } from '../config/templatePresets'
import { historyReducer, initHistory } from '../lib/history'
import { getReadinessWarnings } from '../lib/readiness'
import { sanitizeState } from '../lib/sanitizeState'
import type { SignatureFormState, TemplateId } from '../types/signature'

const TEMPLATES = Object.keys(TEMPLATE_LAYOUT_PRESETS) as TemplateId[]
const amc = getBrandById('amc')!
const compile = (state: SignatureFormState, brand = amc) =>
  compileSignatureHtml(state, brand, { assetBaseUrl: 'https://assets.test' }).html
const count = (html: string, needle: string) => html.split(needle).length - 1
const stateFor = (templateId: TemplateId = 'classic-split') =>
  applyTemplateToState(createDefaultState(amc), templateId)

describe('headshot', () => {
  for (const templateId of TEMPLATES) {
    it(`${templateId} shows it exactly once, at the chosen size and shape`, () => {
      const state = stateFor(templateId)
      state.headshot = { enabled: true, url: 'https://img.test/face.png', alt: '', sizePx: 90, shape: 'rounded' }
      const html = compile(state)
      expect(count(html, 'img.test/face.png')).toBe(1)
      expect(html).toMatch(/face\.png" width="90" height="90"[^>]*border-radius:\s*12px/)
      state.headshot.enabled = false
      expect(compile(state)).not.toContain('img.test/face.png')
    })
  }

  it('square has no rounding, and unknown shapes become circles', () => {
    const state = stateFor()
    state.headshot = { enabled: true, url: 'https://img.test/face.png', alt: '', sizePx: 72, shape: 'square' }
    expect(compile(state).match(/<img[^>]*face\.png[^>]*>/)![0]).not.toContain('border-radius')
    const bad = { ...state, headshot: { ...state.headshot, shape: '"><x' } }
    expect(sanitizeState(bad)!.headshot.shape).toBe('circle')
  })

  it('warns when it is switched on without an image', () => {
    const state = stateFor()
    state.headshot = { ...state.headshot, enabled: true, url: '' }
    expect(getReadinessWarnings(state, compile(state)).join()).toContain('headshot is hidden')
  })
})

describe('extra CTA buttons', () => {
  const withButtons = (n: number) => {
    const state = stateFor()
    state.cta.buttons = Array.from({ length: n }, (_, i) => ({
      enabled: true,
      label: `Zed button ${i + 1}`,
      url: `https://zed.test/${i + 1}`,
    }))
    return state
  }

  it('survive reload and template changes, up to the limit', () => {
    expect(sanitizeState(JSON.parse(JSON.stringify(withButtons(5))))!.cta.buttons).toHaveLength(5)
    expect(sanitizeState(withButtons(20))!.cta.buttons).toHaveLength(MAX_CTA_BUTTONS)
    const switched = applyTemplateToState(withButtons(4), 'executive-card')
    expect(switched.cta.buttons.map((b) => b.label)).toEqual(withButtons(4).cta.buttons.map((b) => b.label))
  })

  it('all appear, wrapping onto more rows', () => {
    const html = compile(withButtons(6))
    for (let n = 1; n <= 6; n++) expect(count(html, `Zed button ${n}<`)).toBe(1)
    expect(html.split('<tr>').filter((row) => row.includes('Zed button')).length).toBeGreaterThan(1)
  })

  it('adding and removing quickly stay separate undo steps', () => {
    let history = initHistory(withButtons(2))
    history = historyReducer(history, { type: 'set', next: withButtons(3), at: 1000 })
    history = historyReducer(history, { type: 'set', next: withButtons(2), at: 1100 })
    expect(history.past).toHaveLength(2)
  })
})

describe('link custom fields', () => {
  const book = CUSTOM_FIELD_GROUPS.flatMap((g) => g.presets).find((p) => p.button === 'Book')!

  it('never link to the link text itself', () => {
    const state = stateFor()
    state.customFields = [createPresetField(book)]
    const html = compile(state)
    expect(html).toContain('Book a 15-min call')
    expect(html).not.toContain('https://Book')
    expect(getReadinessWarnings(state, html).join()).toContain('"Book" field has no link URL')
  })

  it('link once an address is given, in either box', () => {
    const state = stateFor()
    state.customFields = [{ ...createPresetField(book), href: 'cal.test/zed' }]
    expect(compile(state)).toContain('href="https://cal.test/zed"')
    state.customFields = [{ ...createPresetField(book), value: 'zed.test/book' }]
    expect(compile(state)).toContain('href="https://zed.test/book"')
  })

  it('every preset has its own button name', () => {
    const names = CUSTOM_FIELD_GROUPS.flatMap((g) => g.presets.map((p) => p.button))
    expect(new Set(names).size).toBe(names.length)
  })
})

describe('brand palette icons', () => {
  it('use the selected brand and colour', () => {
    for (const brand of brands) {
      const state = createDefaultState(brand)
      for (const key of ['primary', 'accent'] as const) {
        state.social.iconVariant = `palette-${key}`
        expect(compile(state, brand)).toContain(`/assets/icons/palette/${brand.id}/${key}/website.png`)
        expect(sanitizeState(state)!.social.iconVariant).toBe(`palette-${key}`)
      }
    }
  })
})

describe('banner width', () => {
  for (const templateId of TEMPLATES) {
    it(`${templateId} keeps a full-width banner within the signature`, () => {
      const state = stateFor(templateId)
      state.blocks = state.blocks.map((b) => ({ ...b, enabled: true }))
      state.spacing.outerPaddingPx = 24
      state.banner = {
        ...state.banner,
        bannerId: CUSTOM_BANNER_ID,
        customImageUrl: 'https://img.test/b.png',
        customWidthPx: 600,
      }
      const width = Number(compile(state).match(/b\.png" width="(\d+)"/)![1])
      const inset = templateId === 'headshot-affiliate' || templateId === 'header-strip' ? 12 : 0
      expect(width).toBeLessThanOrEqual(600 - 2 * (24 + inset))
    })
  }
})

describe('UXi logo', () => {
  const uxi = getBrandById('uxi-creative')!
  for (const templateId of TEMPLATES) {
    it(`${templateId} never shrinks the square logo below a readable size`, () => {
      const html = compile(applyTemplateToState(createDefaultState(uxi), templateId), uxi)
      const size = html.match(/logo-uxi\.jpg" width="(\d+)" height="(\d+)"/)
      if (!size) return // layouts without a logo
      expect(Number(size[1])).toBeGreaterThanOrEqual(72)
      expect(size[1]).toBe(size[2])
    })
  }
})

describe('AMC awards banner', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 8, 1) })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  for (const templateId of TEMPLATES) {
    const wanted = TEMPLATE_LAYOUT_PRESETS[templateId].banner === 'first'
    it(`${templateId} ${wanted ? 'selects it' : 'leaves banners off'}`, () => {
      const state = stateFor(templateId)
      expect(state.banner.bannerId).toBe(wanted ? 'awards-2026' : 'none')
      expect(compile(state).includes('/assets/brands/amc/banners/amc-awards-2026-signature.jpg')).toBe(wanted)
    })
  }

  it('is a file that exists', () => {
    for (const banner of amc.banners) expect(existsSync(join(process.cwd(), 'public/assets/brands/amc', banner.file))).toBe(true)
  })
})

describe('AMC logos in dark mode', () => {
  // Email apps darken coloured cells behind a logo but leave images alone, so dark lettering needs
  // its white background inside the image file.
  it('every colour logo has its own opaque background', () => {
    for (const logo of amc.logos.filter((l) => !l.id.includes('white'))) expect(logo.file).toMatch(/-card\.png$/)
  })

  it('no template puts a backing cell behind a logo that has its own background', () => {
    for (const logo of amc.logos.filter((l) => l.hasBackground)) {
      for (const templateId of TEMPLATES) {
        const html = compile(applyTemplateToState({ ...createDefaultState(amc), logoId: logo.id }, templateId))
        const behind = html.match(new RegExp(`<td[^>]*><img src="[^"]*${logo.file}`))
        expect(behind !== null, `${templateId} ${logo.id} shows the logo`).toBe(showsLogo(templateId))
        expect(behind?.[0] ?? '', `${templateId} ${logo.id}`).not.toMatch(/bgcolor|background-color/)
      }
    }
    expect(amc.logos.filter((l) => l.hasBackground)).toHaveLength(3)
  })

  it('a custom logo can still have a backing', () => {
    const state = stateFor('midnight-card')
    state.logoRender.customImageUrl = 'https://img.test/own.png'
    expect(compile(state)).toMatch(/<td bgcolor="#ffffff"[^>]*><img src="https:\/\/img\.test\/own\.png"/)
  })

  it('each logo file matches the size recorded for it', () => {
    for (const logo of amc.logos.filter((l) => l.file.endsWith('.png'))) {
      const png = readFileSync(join(process.cwd(), 'public/assets/brands/amc', logo.file))
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], logo.file).toEqual([logo.naturalWidth, logo.naturalHeight])
    }
  })
})
