/** Every brand in every template: well-formed output, and each filled field shown exactly once. */
import { describe, expect, it } from 'vitest'
import { brands } from '../../config/brands'
import { applyTemplateToState, createDefaultState, CUSTOM_BANNER_ID } from '../../config/defaults'
import { hiddenIdentityFields } from '../../config/templateCapabilities'
import { TEMPLATE_LAYOUT_PRESETS } from '../../config/templatePresets'
import type { BrandConfig } from '../../types/brand'
import type { IdentityFields, SignatureFormState, TemplateId } from '../../types/signature'
import { compileSignatureHtml } from '../compileSignature'

const TEMPLATES = Object.keys(TEMPLATE_LAYOUT_PRESETS) as TemplateId[]

const IDENTITY: IdentityFields = {
  fullName: 'Zed Fullname',
  jobTitle: 'Zed Jobtitle',
  department: 'Zed Department',
  mobile: '+27 11 000 9999',
  email: 'zed@zedmail.test',
  website: 'https://zedsite.test',
  address: 'Zed Address 1',
  tagline: 'Zed Tagline',
}

function compile(state: SignatureFormState, brand: BrandConfig) {
  return compileSignatureHtml(state, brand, { assetBaseUrl: 'https://assets.test' }).html
}

function filled(brand: BrandConfig, templateId: TemplateId, blocksOn: boolean) {
  const state = applyTemplateToState(createDefaultState(brand), templateId)
  state.identity = { ...IDENTITY }
  state.blocks = state.blocks.map((b) => ({ ...b, enabled: b.id === 'identity' || blocksOn }))
  state.social.websiteGlobe.enabled = false
  state.social.linkedin = { enabled: true, url: 'https://linkedin.com/in/zed' }
  state.legal.text = 'Zed Legal.'
  state.customFields = [{ id: 'a', label: 'Zed Label', value: 'Zed Custom', type: 'text', visible: true }]
  state.banner = { ...state.banner, bannerId: CUSTOM_BANNER_ID, customImageUrl: 'https://img.test/banner.png', url: 'https://banner.test' }
  state.cta.buttons = [
    { enabled: true, label: 'Zed Button One', url: 'https://one.test' },
    { enabled: true, label: 'Zed Button Two', url: 'https://two.test' },
  ]
  return state
}

/** Text a reader sees: tags (and so all attributes) removed. */
const visible = (html: string) => html.replace(/<[^>]+>/g, '\n')
const times = (haystack: string, needle: string) => haystack.split(needle).length - 1

function assertWellFormed(html: string) {
  expect(html).not.toMatch(/undefined|NaN|\[object|null/)
  for (const tag of ['table', 'tr', 'td', 'a', 'span', 'em']) {
    const open = html.match(new RegExp(`<${tag}(?![a-z0-9-])`, 'g'))?.length ?? 0
    const close = html.match(new RegExp(`</${tag}>`, 'g'))?.length ?? 0
    expect(open, `<${tag}> balance`).toBe(close)
  }
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const names = [...tag.matchAll(/\s([a-z-]+)="[^"]*"/gi)].map((m) => m[1])
    expect(new Set(names).size, `duplicate attribute in ${tag.slice(0, 120)}`).toBe(names.length)
    // every quoted attribute accounted for: nothing left dangling between them
    expect(tag.replace(/\s[a-z-]+="[^"]*"/gi, ''), tag.slice(0, 160)).toMatch(/^<[a-z0-9]+\s*\/?>$/i)
  }
  for (const [, style] of html.matchAll(/style="([^"]*)"/g)) {
    for (const declaration of style!.split(';').filter((d) => d.trim())) {
      expect(declaration, `bad style: ${style}`).toMatch(/^\s*-?[a-z-]+\s*:[^:]+$/)
    }
  }
}

describe('output matrix', () => {
  for (const brand of brands) {
    for (const templateId of TEMPLATES) {
      it(`${brand.id} / ${templateId}: everything on`, () => {
        const state = filled(brand, templateId, true)
        state.spacing.outerPaddingPx = 12
        state.legal.showDivider = true
        const html = compile(state, brand)
        assertWellFormed(html)
        const text = visible(html)
        const hidden = hiddenIdentityFields(templateId)
        for (const [field, value] of Object.entries(IDENTITY)) {
          const shown = field === 'website' ? 'zedsite.test' : value
          const expected = hidden.includes(field as keyof IdentityFields) ? 0 : 1
          expect(times(text, shown), field).toBe(expected)
        }
        for (const value of ['Zed Custom', 'Zed Legal.', 'Zed Button One', 'Zed Button Two']) {
          expect(times(text, value), value).toBe(1)
        }
        expect(times(html, 'img.test/banner.png'), 'banner').toBe(1)
        expect(times(html, '/linkedin.png'), 'social').toBe(1)
      })

      it(`${brand.id} / ${templateId}: optional blocks off`, () => {
        const html = compile(filled(brand, templateId, false), brand)
        assertWellFormed(html)
        expect(html).not.toMatch(/Zed Button|Zed Legal|img\.test\/banner|assets\/icons/)
      })

      it(`${brand.id} / ${templateId}: hostile input is escaped`, () => {
        const evil = '"><img src=x onerror=alert(1)><a b="'
        const state = filled(brand, templateId, true)
        for (const key of Object.keys(state.identity) as (keyof IdentityFields)[]) state.identity[key] = evil
        state.customFields = (['text', 'url', 'phone', 'email'] as const).map((type) => ({
          id: type, type, label: evil, value: evil, href: evil, visible: true,
        }))
        state.legal.text = evil
        state.cta.buttons = [{ enabled: true, label: evil, url: evil }, { enabled: false, label: '', url: '' }]
        state.social.linkedin = { enabled: true, url: evil }
        state.banner = { ...state.banner, url: evil, imageAlt: evil, customImageUrl: evil }
        state.logoRender = { ...state.logoRender, altOverride: evil }
        state.headshot = { ...state.headshot, enabled: true, url: evil, alt: evil }
        expect(compile(state, brand)).not.toContain('<img src=x')
      })
    }
  }
})
