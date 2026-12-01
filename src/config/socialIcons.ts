import type { SocialIconVariant } from '../types/signature'
import { SOCIAL_ICON_VARIANTS } from './socialIconVariants'

export const SOCIAL_NETWORKS = [
  'linkedin',
  'facebook',
  'instagram',
  'whatsapp',
  'x',
  'youtube',
  'tiktok',
  'website',
] as const

export type SocialNetworkId = (typeof SOCIAL_NETWORKS)[number]

export const SOCIAL_LABELS: Record<SocialNetworkId, string> = {
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  x: 'X',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  website: 'Website',
}

export const ICON_DISPLAY_PX = 22
export const ICON_SOURCE_PX = 48

export function iconFileName(network: SocialNetworkId): string {
  return `${network}.png`
}

/** Folder under assets/icons. Email apps cannot recolour images, so every colour is its own PNG set. */
export function iconFolder(variant: SocialIconVariant, brandId: string): string {
  if (variant === 'palette-primary') return `palette/${brandId}/primary`
  if (variant === 'palette-accent') return `palette/${brandId}/accent`
  return variant
}

export const SOCIAL_ICON_CATALOG: Array<{ variant: SocialIconVariant; network: SocialNetworkId }> =
  SOCIAL_NETWORKS.flatMap((network) =>
    SOCIAL_ICON_VARIANTS.map(({ id: variant }) => ({ variant, network })),
  )