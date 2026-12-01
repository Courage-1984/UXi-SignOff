import { getBrandById } from '../config/brands'
import { applyTemplateToState, createDefaultState } from '../config/defaults'
import { isKnownTemplateId } from '../config/templatePresets'
import type { ShareableTemplateSlice, SignatureFormState } from '../types/signature'
import { isDict, sanitizeState } from './sanitizeState'

export function toShareableSlice(state: SignatureFormState): ShareableTemplateSlice {
  return {
    brandId: state.brandId,
    templateId: state.templateId,
    layout: state.layout,
    spacing: state.spacing,
    logoId: state.logoId,
    logoRender: state.logoRender,
    blocks: state.blocks,
    banner: { ...state.banner },
    social: {
      displayMode: state.social.displayMode,
      separator: state.social.separator,
      iconVariant: state.social.iconVariant,
      layout: state.social.layout,
    },
  }
}

export function encodeShareHash(slice: ShareableTemplateSlice): string {
  const json = JSON.stringify(slice)
  const b64 = btoa(unescape(encodeURIComponent(json)))
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** The result is untrusted: applyShareableSlice sanitises it. */
export function decodeShareHash(hash: string): ShareableTemplateSlice | null {
  try {
    let b64 = hash.replace(/-/g, '+').replace(/_/g, '/')
    while (b64.length % 4) b64 += '='
    const parsed: unknown = JSON.parse(decodeURIComponent(escape(atob(b64))))
    return isDict(parsed) && typeof parsed.brandId === 'string' ? (parsed as unknown as ShareableTemplateSlice) : null
  } catch {
    return null
  }
}

/**
 * Starting point when a link is for a different brand: that brand's defaults (legal text, CTAs,
 * social links), keeping only what the person typed about themselves.
 */
function moveToBrand(state: SignatureFormState, brandId: string): SignatureFormState {
  const oldBrand = getBrandById(state.brandId)
  const next = createDefaultState(getBrandById(brandId)!)
  const oldDefaults = oldBrand ? createDefaultState(oldBrand).identity : null
  const identity = { ...next.identity }
  for (const key of Object.keys(identity) as (keyof typeof identity)[]) {
    // A value still equal to the old brand's default belongs to the old brand, not the person.
    if (state.identity[key] !== oldDefaults?.[key]) identity[key] = state.identity[key]
  }
  return { ...next, identity, customFields: state.customFields }
}

/** Returns null when the link is for a brand this builder does not have. */
export function applyShareableSlice(
  state: SignatureFormState,
  slice: ShareableTemplateSlice,
): SignatureFormState | null {
  if (!getBrandById(slice.brandId)) return null
  let base = slice.brandId === state.brandId ? state : moveToBrand(state, slice.brandId)
  if (isKnownTemplateId(slice.templateId) && slice.templateId !== base.templateId) {
    base = applyTemplateToState(base, slice.templateId)
  }
  return sanitizeState({
    ...base,
    templateId: slice.templateId,
    layout: slice.layout,
    spacing: slice.spacing,
    logoId: slice.logoId,
    logoRender: slice.logoRender,
    blocks: slice.blocks,
    banner: slice.banner,
    social: { ...base.social, ...(isDict(slice.social) ? slice.social : {}) },
  })
}
