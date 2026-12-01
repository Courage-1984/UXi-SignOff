import { describe, expect, it } from 'vitest'
import { compileSignatureHtml } from '../../compiler/compileSignature'
import { getBrandById } from '../../config/brands'
import { createDefaultState } from '../../config/defaults'
import type { SignatureFormState } from '../../types/signature'
import { getReadinessWarnings } from '../readiness'

const brand = getBrandById('amc')!
const check = (state: SignatureFormState) =>
  getReadinessWarnings(state, compileSignatureHtml(state, brand, { assetBaseUrl: 'https://assets.test' }).html).join('\n')

function realState() {
  const state = createDefaultState(brand)
  state.identity = {
    ...state.identity,
    fullName: 'Zed Person',
    jobTitle: 'Designer',
    mobile: '+27 11 000 0000',
    email: 'zed@zed.test',
    address: '1 Real Road',
    tagline: 'Real words.',
  }
  return state
}

describe('getReadinessWarnings', () => {
  it('is quiet for a finished signature', () => expect(check(realState())).toBe(''))

  it('flags left-over placeholders', () => expect(check(createDefaultState(brand))).toContain('Placeholder text'))

  it('flags bad addresses and incomplete buttons or networks', () => {
    const state = realState()
    state.identity.email = 'zed@'
    state.identity.website = 'not a site'
    state.cta.buttons[0] = { enabled: true, label: '', url: '' }
    state.social.linkedin = { enabled: true, url: '' }
    const text = check(state)
    for (const part of ['email address', 'website address', 'CTA button 1', 'LinkedIn is hidden']) expect(text).toContain(part)
  })
})
