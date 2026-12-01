import type { SocialIconVariant } from '../types/signature'

export const SOCIAL_ICON_VARIANTS: { id: SocialIconVariant; label: string }[] = [
  { id: 'brand', label: 'Network colours' },
  { id: 'palette-primary', label: 'Brand palette: primary colour' },
  { id: 'palette-accent', label: 'Brand palette: accent colour' },
  { id: 'monochrome', label: 'Grey (B&W)' },
]

export function normalizeSocialIconVariant(value: unknown): SocialIconVariant {
  const known = SOCIAL_ICON_VARIANTS.find((v) => v.id === value)
  if (known) return known.id
  if (value === 'circle-filled') return 'brand'
  if (value === 'neutral') return 'monochrome'
  return 'brand'
}