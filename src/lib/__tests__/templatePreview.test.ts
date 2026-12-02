import { describe, expect, it, vi } from 'vitest'
import type { TemplateId } from '../../types/signature'
import { brands } from '../../config/brands'
import { createDefaultState } from '../../config/defaults'
import { buildTemplatePreviewState, getTemplatePreviewHtml } from '../templatePreview'

const ALL: TemplateId[] = [
  'classic-split',
  'compact-stacked',
  'executive-card',
  'modern-minimal',
  'accent-sidebar',
  'header-strip',
  'dual-visual',
  'panel-split',
  'headshot-affiliate',
  'logo-promo-stack',
  'conference-hero',
  'partner-showcase',
]

const uxiCtx = () => {
  const state = createDefaultState(brands.find((b) => b.id === 'uxi-creative')!, 'classic-split')
  return { brandId: state.brandId, logoId: state.logoId, paletteOverride: state.paletteOverride }
}

describe('templatePreview', () => {
  for (const templateId of ALL) {
    it(`renders non-empty preview for ${templateId}`, () => {
      const html = getTemplatePreviewHtml(templateId, uxiCtx())
      expect(html.length).toBeGreaterThan(200)
      expect(html).toMatch(/Your name/)
      expect(html).toMatch(/width="600"/)
    })
  }

  it('uses the selected brand, not a reference brand', () => {
    const { state } = buildTemplatePreviewState('panel-split', uxiCtx())
    expect(state.brandId).toBe('uxi-creative')
  })

  it('shows the brand’s own banner in campaign thumbnails', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 8, 1) })
    const state = createDefaultState(brands.find((b) => b.id === 'amc')!, 'classic-split')
    const ctx = { brandId: state.brandId, logoId: state.logoId, paletteOverride: state.paletteOverride }
    const html = getTemplatePreviewHtml('conference-hero', ctx)
    expect(html).toContain('amc-awards-2026-signature.jpg')
    vi.useRealTimers()
  })

  it('reflects palette override in compiled html', () => {
    const ctx = uxiCtx()
    const base = getTemplatePreviewHtml('panel-split', ctx)
    const withOverride = getTemplatePreviewHtml('panel-split', {
      ...ctx,
      paletteOverride: {
        enabled: true,
        palette: { primary: '#ff00aa' },
      },
    })
    expect(withOverride).not.toBe(base)
    expect(withOverride.toLowerCase()).toMatch(/#ff00aa|ff00aa/i)
  })
})