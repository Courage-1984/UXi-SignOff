import type { BrandConfig, BrandPalette } from '../types/brand'
import type { SignatureFormState, TemplateId } from '../types/signature'

/** Templates whose character depends on a typeface. Only fonts that email apps already have. */
const TEMPLATE_FONTS: Partial<Record<TemplateId, string>> = {
  'executive-card': "Georgia, 'Times New Roman', serif",
  editorial: "Georgia, 'Times New Roman', serif",
  'mono-tech': "Consolas, 'Courier New', monospace",
}

export interface CompileContext {
  brand: BrandConfig
  state: SignatureFormState
  palette: BrandPalette
  fontFamily: string
  assetBaseUrl: string
}

export function resolvePalette(state: SignatureFormState, brand: BrandConfig): BrandPalette {
  if (state.paletteOverride.enabled && state.paletteOverride.palette) {
    return { ...brand.palette, ...state.paletteOverride.palette }
  }
  return brand.palette
}

export function createContext(
  state: SignatureFormState,
  brand: BrandConfig,
  assetBaseUrl: string,
): CompileContext {
  return {
    brand,
    state,
    palette: resolvePalette(state, brand),
    fontFamily: TEMPLATE_FONTS[state.templateId] ?? brand.fontFamily,
    assetBaseUrl,
  }
}