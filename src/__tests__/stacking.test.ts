import { describe, expect, it } from 'vitest'
import { compileSignatureHtml } from '../compiler/compileSignature'
import { getBrandById } from '../config/brands'
import { STACKED_COLUMN_PX } from '../config/constants'
import { applyTemplateToState, createDefaultState } from '../config/defaults'
import { canStack, isStacking } from '../config/templateCapabilities'
import { TEMPLATE_LAYOUT_PRESETS } from '../config/templatePresets'
import { sanitizeState } from '../lib/sanitizeState'
import type { PrimaryFlow, SignatureFormState, TemplateId } from '../types/signature'

const amc = getBrandById('amc')!
const compile = (state: SignatureFormState) =>
  compileSignatureHtml(state, amc, { assetBaseUrl: 'https://assets.test' }).html
const classic = () => applyTemplateToState(createDefaultState(amc), 'classic-split')
const stacked = (primaryFlow: PrimaryFlow = 'row') => {
  const state = classic()
  state.layout = { ...state.layout, primaryFlow, stackOnNarrow: true }
  return state
}
const columns = (html: string) => html.match(/<table[^>]* align="left"[^>]*>/g) ?? []

describe('stacking columns trial', () => {
  it('is off by default and leaves the usual layout alone', () => {
    const state = classic()
    expect(state.layout.stackOnNarrow).toBeUndefined()
    const off = { ...state, layout: { ...state.layout, stackOnNarrow: false } }
    expect(compile(off)).toBe(compile(state))
  })

  it('builds two wrapping columns without flexbox or a style block', () => {
    const state = stacked()
    const html = compile(state)
    // logo, details, and the social icons table which was already left aligned
    expect(html).toContain(`align="left" width="${STACKED_COLUMN_PX}"`)
    expect(html).toContain(`width:${STACKED_COLUMN_PX}px;max-width:100%`)
    expect(columns(html).length).toBeGreaterThan(columns(compile(classic())).length)
    expect(html).not.toMatch(/display:\s*flex|<style|@media/)
    expect(html.indexOf('/brands/amc/logos/')).toBeLessThan(html.indexOf(state.identity.fullName))
  })

  it('moves the banner and legal text below both columns and lets the banner shrink', () => {
    const state = stacked()
    state.blocks = state.blocks.map((b) => ({ ...b, enabled: true }))
    state.banner = { ...state.banner, bannerId: 'awards-2026' }
    const html = compile(state)
    expect(html.match(/<img[^>]*amc-awards[^>]*>/)![0]).toMatch(/width: 100%; height: auto/)
    expect(html.indexOf('amc-awards')).toBeGreaterThan(html.indexOf(state.identity.fullName))
  })

  it('on Classic Split needs the logo on the left', () => {
    expect(isStacking(stacked())).toBe(true)
    for (const flow of ['row-reverse', 'column', 'column-reverse'] as const) expect(isStacking(stacked(flow))).toBe(false)
    expect(isStacking({ ...stacked(), templateId: 'compact-stacked' })).toBe(false)
  })

  it('is offered on three layouts only', () => {
    const offered = (Object.keys(TEMPLATE_LAYOUT_PRESETS) as TemplateId[]).filter((id) => {
      const state = applyTemplateToState(createDefaultState(amc), id)
      return canStack(state)
    })
    expect(offered.sort()).toEqual(['classic-split', 'headshot-affiliate', 'logo-promo-stack'])
  })

  for (const templateId of ['logo-promo-stack', 'headshot-affiliate'] as const) {
    describe(templateId, () => {
      const pick = () => applyTemplateToState(createDefaultState(amc), templateId)
      const on = () => {
        const state = pick()
        state.banner = { ...state.banner, bannerId: 'awards-2026' }
        state.layout = { ...state.layout, stackOnNarrow: true }
        return state
      }

      it('is off until chosen', () => {
        expect(isStacking(pick())).toBe(false)
        expect(compile(pick())).not.toContain(`width="${STACKED_COLUMN_PX}"`)
      })

      const columnWidth = templateId === 'headshot-affiliate' ? STACKED_COLUMN_PX - 30 : STACKED_COLUMN_PX

      it('wraps its columns and lets the campaign banner shrink', () => {
        const state = on()
        const html = compile(state)
        expect(html).toContain(`align="left" width="${columnWidth}"`)
        expect(html).not.toMatch(/display:\s*flex|<style|@media/)
        expect(html.match(/<img[^>]*amc-awards[^>]*>/)![0]).toMatch(/width: 100%; height: auto/)
        expect(html.split(state.identity.fullName).length).toBe(compile(pick()).split(state.identity.fullName).length)
      })
    })
  }

  it('keeps the full width in Headshot + Affiliate when there is no photo', () => {
    const state = applyTemplateToState(createDefaultState(amc), 'headshot-affiliate')
    state.layout = { ...state.layout, stackOnNarrow: true }
    state.headshot = { ...state.headshot, enabled: false }
    state.banner = { ...state.banner, bannerId: 'awards-2026' }
    expect(compile(state)).not.toContain(`width="${STACKED_COLUMN_PX}"`)
    expect(compile(state).match(/<img[^>]*amc-awards[^>]*>/)![0]).toContain('width: 100%')
  })

  it('survives saving and sharing, and is dropped when a template is picked again', () => {
    expect(sanitizeState(stacked())!.layout.stackOnNarrow).toBe(true)
    const bad = { ...classic(), layout: { primaryFlow: 'row', blockAlign: 'top', stackOnNarrow: '"><x' } }
    expect(sanitizeState(bad)!.layout.stackOnNarrow).toBeUndefined()
    expect(applyTemplateToState(stacked(), 'classic-split').layout.stackOnNarrow).toBeUndefined()
  })
})
