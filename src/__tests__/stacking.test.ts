import { describe, expect, it } from 'vitest'
import { compileSignatureHtml } from '../compiler/compileSignature'
import { getBrandById } from '../config/brands'
import { STACKED_COLUMN_PX } from '../config/constants'
import { applyTemplateToState, createDefaultState } from '../config/defaults'
import { isStacking } from '../config/templateCapabilities'
import { sanitizeState } from '../lib/sanitizeState'
import type { PrimaryFlow, SignatureFormState } from '../types/signature'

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

  it('only applies to Classic Split with the logo on the left', () => {
    expect(isStacking(stacked())).toBe(true)
    for (const flow of ['row-reverse', 'column', 'column-reverse'] as const) expect(isStacking(stacked(flow))).toBe(false)
    expect(isStacking({ ...stacked(), templateId: 'compact-stacked' })).toBe(false)
  })

  it('survives saving and sharing, and is dropped when a template is picked again', () => {
    expect(sanitizeState(stacked())!.layout.stackOnNarrow).toBe(true)
    const bad = { ...classic(), layout: { primaryFlow: 'row', blockAlign: 'top', stackOnNarrow: '"><x' } }
    expect(sanitizeState(bad)!.layout.stackOnNarrow).toBeUndefined()
    expect(applyTemplateToState(stacked(), 'classic-split').layout.stackOnNarrow).toBeUndefined()
  })
})
