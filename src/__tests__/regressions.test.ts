import { describe, expect, it } from 'vitest'
import { compileSignatureHtml } from '../compiler/compileSignature'
import { getBrandById } from '../config/brands'
import { applyTemplateToState, createDefaultState } from '../config/defaults'
import { applyShareableSlice, decodeShareHash, encodeShareHash, toShareableSlice } from '../lib/shareState'
import type { SignatureFormState, TemplateId } from '../types/signature'

const brand = getBrandById('uxi-creative')!
const make = (t: TemplateId = 'classic-split') => applyTemplateToState(createDefaultState(brand), t)
const html = (s: SignatureFormState, b = brand) => compileSignatureHtml(s, b, { assetBaseUrl: 'https://x.test' }).html
const count = (h: string, n: string) => h.split(n).length - 1

/** One test per bug found in review; each failed before its fix. */
describe('regressions', () => {
  it('outer padding yields a valid style', () => {
    const s = make(); s.spacing.outerPaddingPx = 20
    expect(html(s)).toMatch(/Helvetica, sans-serif; padding: 20px/)
  })
  it('panel split shows email text once', () => {
    expect(count(html(make('panel-split')), '>email@example.com<')).toBe(1)
  })
  it('header strip keeps contact details', () => {
    const h = html(make('header-strip'))
    expect(h).toContain('email@example.com'); expect(h).toContain('+1 555 0100')
  })
  it('header strip escapes name', () => {
    const s = make('header-strip'); s.identity.fullName = '<img src=x onerror=alert(1)>'
    expect(html(s)).not.toContain('<img src=x')
  })
  it('hostile share link cannot inject markup', () => {
    const slice = toShareableSlice(make()) as any
    slice.spacing.columnGapPx = '1"><img src=x onerror=alert(1)>'
    const out = applyShareableSlice(make(), decodeShareHash(encodeShareHash(slice))!)!
    expect(html(out)).not.toContain('<img src=x')
  })
  it('share link for another brand does not keep old legal text', () => {
    const other = getBrandById('partner-alpha')!
    const out = applyShareableSlice(make(), toShareableSlice(createDefaultState(other)))!
    expect(out.legal.text).toBe(other.legalDisclaimer.text)
  })
  it('legal divider draws a line', () => {
    const s = make(); const before = count(html(s), 'border-top'); s.legal.showDivider = true
    expect(count(html(s), 'border-top')).toBeGreaterThan(before)
  })
})
