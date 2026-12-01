/** Alt text for logos, banners and headshots: what the user types is what gets exported. */
import { describe, expect, it } from 'vitest'
import { compileSignatureHtml } from '../compiler/compileSignature'
import { brands } from '../config/brands'
import { applyTemplateToState, createDefaultState, CUSTOM_BANNER_ID } from '../config/defaults'
import { TEMPLATE_LAYOUT_PRESETS } from '../config/templatePresets'
import { showsHeadshotControls, showsLogo } from '../config/templateCapabilities'
import type { SignatureFormState, TemplateId } from '../types/signature'

const templates = Object.keys(TEMPLATE_LAYOUT_PRESETS) as TemplateId[]

describe('alt text', () => {
  for (const brand of brands) {
    for (const id of templates) {
      it(`${brand.id} / ${id} exports the typed alt text`, () => {
        const state = applyTemplateToState(createDefaultState(brand), id)
        state.blocks = state.blocks.map((b) => ({ ...b, enabled: true }))
        state.logoRender.altOverride = 'My logo words'
        state.banner = { ...state.banner, bannerId: CUSTOM_BANNER_ID, customImageUrl: 'https://img.test/b.png', imageAlt: 'My banner words' }
        if (showsHeadshotControls(id)) state.headshot = { ...state.headshot, enabled: true, url: 'https://img.test/h.png', alt: 'My face words' }
        const html = compileSignatureHtml(state, brand, { assetBaseUrl: 'https://assets.test' }).html
        expect(html.includes('alt="My logo words"'), 'logo alt').toBe(showsLogo(id))
        expect(html.includes(`/brands/${brand.id}/logo`), 'logo drawn').toBe(showsLogo(id))
        expect(html).toContain('alt="My banner words"')
        if (showsHeadshotControls(id)) expect(html).toContain('alt="My face words"')
      })
    }
  }

  const brand = brands[0]!
  const withBanner = (): SignatureFormState => {
    const state = applyTemplateToState(createDefaultState(brand), 'logo-promo-stack')
    state.banner.imageAlt = 'My banner words'
    return state
  }

  it('keeps banner alt text when a template change keeps the same banner', () => {
    expect(applyTemplateToState(withBanner(), 'conference-hero').banner.imageAlt).toBe('My banner words')
  })

  it('drops banner alt text when a template change swaps the banner', () => {
    expect(applyTemplateToState(withBanner(), 'classic-split').banner.imageAlt).toBe('')
  })
})
