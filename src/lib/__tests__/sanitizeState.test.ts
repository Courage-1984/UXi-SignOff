import { describe, expect, it } from 'vitest'
import { brands, getBrandById } from '../../config/brands'
import { applyTemplateToState, createDefaultState } from '../../config/defaults'
import { TEMPLATE_LAYOUT_PRESETS } from '../../config/templatePresets'
import type { TemplateId } from '../../types/signature'
import { sanitizeState } from '../sanitizeState'

const brand = getBrandById('uxi-creative')!

describe('sanitizeState', () => {
  it('leaves every valid brand and template state unchanged', () => {
    for (const b of brands) {
      for (const id of Object.keys(TEMPLATE_LAYOUT_PRESETS) as TemplateId[]) {
        const state = applyTemplateToState(createDefaultState(b), id)
        expect(sanitizeState(JSON.parse(JSON.stringify(state))), `${b.id}/${id}`).toEqual(state)
      }
    }
  })

  it('rejects non-objects and unknown brands', () => {
    for (const input of [null, 5, 'x', [], {}, { brandId: 'gone' }]) expect(sanitizeState(input)).toBeNull()
  })

  it('replaces wrong types, clamps numbers and drops bad colours', () => {
    const out = sanitizeState({
      brandId: brand.id,
      templateId: 'nope',
      logoId: 'nope',
      spacing: { outerPaddingPx: 9999, blockGapPx: '8"><b>', columnGapPx: Number.NaN },
      banner: { bannerId: 'nope' },
      identity: { fullName: 42 },
      paletteOverride: { enabled: true, palette: { primary: 'red" onload="x', accent: '#abc', extra: '#000000' } },
      customFields: [null, { label: 'a' }, { id: 'same' }, { id: 'same' }],
      blocks: [{ id: 'legal', enabled: false }, { id: 'legal', enabled: true }, { id: 'bogus' }],
    })!
    expect(out.templateId).toBe('classic-split')
    expect(out.logoId).toBe(brand.logos[0]!.id)
    expect(out.spacing.outerPaddingPx).toBe(24)
    expect(out.spacing.blockGapPx).toBe(8)
    expect(out.spacing.columnGapPx).toBe(16)
    expect(out.banner.bannerId).toBe('none')
    expect(out.identity.fullName).toBe('Your name')
    expect(out.paletteOverride.palette).toEqual({ accent: '#abc' })
    expect(new Set(out.customFields.map((f) => f.id)).size).toBe(3)
    expect(out.blocks.map((b) => b.id)).toEqual(['legal', 'identity', 'cta', 'social', 'banner'])
    expect(out.blocks[0]!.enabled).toBe(false)
  })
})
