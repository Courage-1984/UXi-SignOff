/** Things that matter once signatures are installed on other people's computers. */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { compileSignatureHtml } from '../compiler/compileSignature'
import { brands, getBrandById } from '../config/brands'
import { NO_BANNER_ID, PLACEHOLDER_HEADSHOT } from '../config/constants'
import { applyStructuralPreset } from '../config/applyTemplatePreset'
import { applyTemplateToState, createDefaultState } from '../config/defaults'
import { SOCIAL_LABELS } from '../config/socialIcons'
import { TEMPLATE_LAYOUT_PRESETS } from '../config/templatePresets'
import { formatEndDate, isBannerEnded } from '../lib/bannerDates'
import { signatureDocument, signatureFileName } from '../lib/download'
import { getReadinessWarnings } from '../lib/readiness'
import type { SignatureFormState, SocialIconVariant, TemplateId } from '../types/signature'
import publishedAssets from './publishedAssets.json'

const BASE = 'https://assets.test'
const TEMPLATES = Object.keys(TEMPLATE_LAYOUT_PRESETS) as TemplateId[]
const amc = getBrandById('amc')!
const awards = amc.banners.find((b) => b.id === 'awards-2026')!
const compile = (state: SignatureFormState, brand = amc) =>
  compileSignatureHtml(state, brand, { assetBaseUrl: BASE }).html
const pick = (templateId: TemplateId) => applyTemplateToState(createDefaultState(amc), templateId)

afterEach(() => {
  vi.useRealTimers()
})
const setToday = (date: Date) => vi.useFakeTimers({ toFake: ['Date'], now: date })

describe('default photos', () => {
  it('no brand puts a particular person on new signatures', () => {
    for (const brand of brands) expect(brand.defaults.headshot, brand.id).toBeUndefined()
  })

  it('AMC photo layouts show the silhouette and say so', () => {
    const photoLayouts = TEMPLATES.filter((id) => TEMPLATE_LAYOUT_PRESETS[id].headshot?.enabled)
    expect(photoLayouts.length).toBeGreaterThan(0)
    for (const id of photoLayouts) {
      const state = pick(id)
      expect(state.headshot.url, id).toBe(PLACEHOLDER_HEADSHOT)
      const html = compile(state)
      expect(html, id).not.toContain('/people/')
      expect(getReadinessWarnings(state, html).join(), id).toContain('headshot is still the placeholder')
    }
  })
})

describe('banner end dates', () => {
  const lastDay = new Date(2026, 8, 25, 23, 59)
  const dayAfter = new Date(2026, 8, 26, 0, 1)

  it('counts the last day as still running', () => {
    expect(isBannerEnded(awards, lastDay)).toBe(false)
    expect(isBannerEnded(awards, dayAfter)).toBe(true)
    expect(isBannerEnded({ ...awards, endsOn: undefined }, new Date(2100, 0, 1))).toBe(false)
    expect(formatEndDate('2026-09-25')).toBe('25 September 2026')
  })

  it('campaign layouts pick it while it runs, and the next running banner afterwards', () => {
    setToday(lastDay)
    expect(pick('conference-hero').banner.bannerId).toBe('awards-2026')
    setToday(dayAfter)
    const state = pick('conference-hero')
    expect(state.banner.bannerId).not.toBe('awards-2026')
    expect(compile(state)).not.toContain('amc-awards-2026')
  })

  it('a campaign layout never picks up a banner that has ended', () => {
    const onlyEnded = { ...amc, banners: [awards] }
    setToday(dayAfter)
    const state = applyStructuralPreset(createDefaultState(onlyEnded), onlyEnded, 'conference-hero')
    expect(state.banner.bannerId).toBe(NO_BANNER_ID)
    // and the one it had before does not follow the person to another campaign layout
    setToday(lastDay)
    const running = applyStructuralPreset(createDefaultState(onlyEnded), onlyEnded, 'conference-hero')
    expect(running.banner.bannerId).toBe('awards-2026')
    setToday(dayAfter)
    expect(applyStructuralPreset(running, onlyEnded, 'logo-promo-stack').banner.bannerId).toBe(NO_BANNER_ID)
  })

  it('can still be chosen by hand, with a warning', () => {
    const state = pick('classic-split')
    state.blocks = state.blocks.map((b) => (b.id === 'banner' ? { ...b, enabled: true } : b))
    state.banner = { ...state.banner, bannerId: 'awards-2026' }
    const html = compile(state)
    expect(html).toContain('amc-awards')
    expect(getReadinessWarnings(state, html, lastDay).join()).not.toContain('banner ended')
    expect(getReadinessWarnings(state, html, dayAfter).join()).toContain(
      'The "2026 AMC Awards" banner ended on 25 September 2026.',
    )
    state.blocks = state.blocks.map((b) => (b.id === 'banner' ? { ...b, enabled: false } : b))
    expect(getReadinessWarnings(state, compile(state), dayAfter).join()).not.toContain('banner ended')
  })
})

describe('downloaded signature file', () => {
  it('holds exactly the signature, with its character set declared', () => {
    const html = compile(pick('classic-split'))
    const file = signatureDocument(html, 'AMC <email> signature')
    expect(file).toContain(`<body>\n${html}\n</body>`)
    expect(file).toContain('<meta charset="utf-8">')
    expect(file).toContain('<title>AMC &lt;email&gt; signature</title>')
  })

  it('has a file name that is safe anywhere', () => {
    expect(signatureFileName('amc', 'Zoë van der Merwe')).toBe('signature-amc-zoe-van-der-merwe.htm')
    expect(signatureFileName('amc', '../../<evil>:"name"')).toBe('signature-amc-evil-name.htm')
    expect(signatureFileName('amc', '  ')).toBe('signature-amc.htm')
  })
})

describe('published images', () => {
  // Signatures already installed go on requesting these addresses, long after the builder changes.
  // Never remove a line from publishedAssets.json to make this pass: put the file back instead.
  it('every path that has been published still exists', () => {
    const missing = publishedAssets.filter((path) => !existsSync(join(process.cwd(), 'public', path)))
    expect(missing).toEqual([])
  })

  it('every image a signature can use is on the list, so that it stays protected', () => {
    const used = new Set<string>()
    const collect = (html: string) => {
      for (const match of html.matchAll(/(?:src|background)="https:\/\/assets\.test\/([^"]+)"/g)) used.add(decodeURIComponent(match[1]!))
    }
    const variants: SocialIconVariant[] = ['brand', 'monochrome', 'palette-primary', 'palette-accent']
    for (const brand of brands) {
      for (const templateId of TEMPLATES) {
        const state = applyTemplateToState(createDefaultState(brand), templateId)
        state.blocks = state.blocks.map((b) => ({ ...b, enabled: true }))
        collect(compile(state, brand))
        for (const logo of brand.logos) collect(compile({ ...state, logoId: logo.id }, brand))
        for (const banner of brand.banners) {
          collect(compile({ ...state, banner: { ...state.banner, bannerId: banner.id } }, brand))
        }
      }
      const every = createDefaultState(brand)
      for (const key of Object.keys(SOCIAL_LABELS)) {
        const network = (key === 'website' ? 'websiteGlobe' : key) as 'linkedin'
        every.social[network] = { enabled: true, url: 'https://example.org' }
      }
      for (const iconVariant of variants) {
        collect(compile({ ...every, social: { ...every.social, displayMode: 'icons', iconVariant } }, brand))
      }
    }
    expect(used.size).toBeGreaterThan(40)
    expect([...used].filter((path) => !publishedAssets.includes(path))).toEqual([])
  })
})
