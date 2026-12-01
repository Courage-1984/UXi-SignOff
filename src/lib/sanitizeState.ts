/**
 * Every state that enters the app from outside the UI (share link, localStorage, saved or imported
 * profile) goes through here. The compiler writes state straight into HTML that the preview renders
 * with dangerouslySetInnerHTML, so numbers must really be numbers, enums must be known values and
 * colours must be hex.
 */
import { getBrandById } from '../config/brands'
import { CUSTOM_BANNER_ID, DEFAULT_TEMPLATE, MAX_CTA_BUTTONS, NO_BANNER_ID } from '../config/constants'
import { MAX_CUSTOM_FIELDS } from '../config/customFieldPresets'
import { createDefaultState } from '../config/defaults'
import { normalizeSocialIconVariant } from '../config/socialIconVariants'
import { isKnownTemplateId } from '../config/templatePresets'
import type { BrandConfig, BrandPalette } from '../types/brand'
import type { CustomField, SignatureFormState } from '../types/signature'

const MAX_TEXT = 2000
const MAX_URL = 200_000 // pasted data: URIs are legitimate image sources

const PALETTE_KEYS: (keyof BrandPalette)[] = [
  'primary',
  'accent',
  'divider',
  'textPrimary',
  'textMuted',
  'buttonBg',
  'buttonText',
]

type Dict = Record<string, unknown>

export function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const dict = (value: unknown): Dict => (isDict(value) ? value : {})

const str = (value: unknown, fallback: string, max = MAX_TEXT): string =>
  typeof value === 'string' ? value.slice(0, max) : fallback

const bool = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback)

const int = (value: unknown, fallback: number, min: number, max: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

const ALIGN = ['left', 'center', 'right'] as const
const DIRECTION = ['row', 'column'] as const

function sanitizeCustomFields(value: unknown): CustomField[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  return value
    .filter(isDict)
    .slice(0, MAX_CUSTOM_FIELDS)
    .map((f, i) => {
      let id = str(f.id, '', 80)
      if (!id || seen.has(id)) id = `cf-restored-${i}-${seen.size}`
      seen.add(id)
      const field: CustomField = {
        id,
        label: str(f.label, ''),
        value: str(f.value, ''),
        type: oneOf(f.type, ['text', 'url', 'phone', 'email'] as const, 'text'),
        visible: bool(f.visible, true),
      }
      if (typeof f.href === 'string') field.href = str(f.href, '', MAX_URL)
      return field
    })
}

function sanitizeBlocks(value: unknown, base: SignatureFormState['blocks']): SignatureFormState['blocks'] {
  const result: SignatureFormState['blocks'] = []
  if (Array.isArray(value)) {
    for (const item of value.filter(isDict)) {
      const match = base.find((b) => b.id === item.id)
      if (match && !result.some((b) => b.id === match.id)) {
        result.push({ id: match.id, enabled: bool(item.enabled, match.enabled) })
      }
    }
  }
  for (const block of base) if (!result.some((b) => b.id === block.id)) result.push({ ...block })
  return result
}

function sanitizePalette(value: unknown): Partial<BrandPalette> {
  const input = dict(value)
  const palette: Partial<BrandPalette> = {}
  for (const key of PALETTE_KEYS) {
    const colour = input[key]
    if (typeof colour === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(colour)) palette[key] = colour
  }
  return palette
}

function sanitizeForBrand(input: Dict, brand: BrandConfig): SignatureFormState {
  const rawTemplate = str(input.templateId, DEFAULT_TEMPLATE)
  const templateId = isKnownTemplateId(rawTemplate) ? rawTemplate : DEFAULT_TEMPLATE
  const base = createDefaultState(brand, templateId)

  const layout = dict(input.layout)
  const spacing = dict(input.spacing)
  const divider = dict(spacing.divider)
  const logoRender = dict(input.logoRender)
  const headshot = dict(input.headshot)
  const identity = dict(input.identity)
  const cta = dict(input.cta)
  const ctaLayout = dict(cta.layout)
  const ctaButtons = Array.isArray(cta.buttons) ? cta.buttons : []
  const social = dict(input.social)
  const socialLayout = dict(social.layout)
  const banner = dict(input.banner)
  const legal = dict(input.legal)
  const override = dict(input.paletteOverride)

  const logoId = brand.logos.some((l) => l.id === input.logoId) ? (input.logoId as string) : base.logoId

  const network = (key: 'linkedin' | 'facebook' | 'instagram' | 'whatsapp' | 'x' | 'youtube' | 'tiktok' | 'websiteGlobe') => {
    const item = dict(social[key])
    return { enabled: bool(item.enabled, base.social[key].enabled), url: str(item.url, base.social[key].url, MAX_URL) }
  }

  const bannerIds = [NO_BANNER_ID, CUSTOM_BANNER_ID, ...brand.banners.map((b) => b.id)]

  const identityOut = { ...base.identity }
  for (const key of Object.keys(identityOut) as (keyof typeof identityOut)[]) {
    identityOut[key] = str(identity[key], identityOut[key])
  }

  return {
    brandId: brand.id,
    templateId,
    blocks: sanitizeBlocks(input.blocks, base.blocks),
    logoId,
    layout: {
      primaryFlow: oneOf(
        layout.primaryFlow,
        ['row', 'row-reverse', 'column', 'column-reverse'] as const,
        base.layout.primaryFlow,
      ),
      blockAlign: oneOf(layout.blockAlign, ['top', 'middle', 'bottom'] as const, base.layout.blockAlign),
      ...(layout.stackOnNarrow === true ? { stackOnNarrow: true } : {}),
    },
    spacing: {
      outerPaddingPx: int(spacing.outerPaddingPx, base.spacing.outerPaddingPx, 0, 24),
      columnGapPx: int(spacing.columnGapPx, base.spacing.columnGapPx, 0, 32),
      blockGapPx: int(spacing.blockGapPx, base.spacing.blockGapPx, 0, 24),
      density: oneOf(spacing.density, ['tight', 'normal', 'relaxed'] as const, base.spacing.density),
      divider: {
        visible: bool(divider.visible, base.spacing.divider.visible),
        thicknessPx: int(divider.thicknessPx, base.spacing.divider.thicknessPx, 0, 4),
        style: oneOf(divider.style, ['solid', 'dashed', 'dotted'] as const, base.spacing.divider.style),
      },
    },
    logoRender: {
      maxWidthPx: int(logoRender.maxWidthPx, base.logoRender.maxWidthPx, 20, 600),
      maxHeightPx: int(logoRender.maxHeightPx, base.logoRender.maxHeightPx, 20, 400),
      backingMode: oneOf(
        logoRender.backingMode,
        ['none', 'white-card', 'rounded-box', 'brand-default'] as const,
        base.logoRender.backingMode,
      ),
      altOverride: str(logoRender.altOverride, base.logoRender.altOverride),
      customImageUrl: str(logoRender.customImageUrl, base.logoRender.customImageUrl, MAX_URL),
    },
    headshot: {
      enabled: bool(headshot.enabled, base.headshot.enabled),
      url: str(headshot.url, base.headshot.url, MAX_URL),
      sizePx: int(headshot.sizePx, base.headshot.sizePx, 32, 200),
      alt: str(headshot.alt, base.headshot.alt),
      shape: oneOf(headshot.shape, ['circle', 'rounded', 'square'] as const, 'circle'),
    },
    identity: identityOut,
    customFields: sanitizeCustomFields(input.customFields),
    cta: {
      buttons: Array.from({
        length: Math.min(MAX_CTA_BUTTONS, Math.max(base.cta.buttons.length, ctaButtons.length)),
      }).map((_, i) => {
        const button = base.cta.buttons[i] ?? { label: '', url: '', enabled: true }
        const item = dict(ctaButtons[i])
        return {
          label: str(item.label, button.label),
          url: str(item.url, button.url, MAX_URL),
          enabled: bool(item.enabled, button.enabled),
        }
      }),
      layout: {
        direction: oneOf(ctaLayout.direction, DIRECTION, base.cta.layout.direction),
        align: oneOf(ctaLayout.align, ALIGN, base.cta.layout.align),
      },
    },
    social: {
      linkedin: network('linkedin'),
      facebook: network('facebook'),
      instagram: network('instagram'),
      whatsapp: network('whatsapp'),
      x: network('x'),
      youtube: network('youtube'),
      tiktok: network('tiktok'),
      websiteGlobe: network('websiteGlobe'),
      displayMode: oneOf(social.displayMode, ['icons', 'text', 'icon-label'] as const, base.social.displayMode),
      separator: oneOf(social.separator, ['pipe', 'bullet', 'slash'] as const, base.social.separator),
      iconVariant: normalizeSocialIconVariant(social.iconVariant ?? base.social.iconVariant),
      layout: {
        direction: oneOf(socialLayout.direction, DIRECTION, base.social.layout.direction),
        align: oneOf(socialLayout.align, ALIGN, base.social.layout.align),
      },
    },
    banner: {
      bannerId: bannerIds.includes(banner.bannerId as string) ? (banner.bannerId as string) : base.banner.bannerId,
      url: str(banner.url, base.banner.url, MAX_URL),
      appendUtm: bool(banner.appendUtm, base.banner.appendUtm),
      utmCampaign: str(banner.utmCampaign, base.banner.utmCampaign, 200),
      imageAlt: str(banner.imageAlt, base.banner.imageAlt),
      customImageUrl: str(banner.customImageUrl, base.banner.customImageUrl, MAX_URL),
      customWidthPx: int(banner.customWidthPx, base.banner.customWidthPx, 200, 600),
    },
    legal: {
      text: str(legal.text, base.legal.text, 10_000),
      fontSizePx: int(legal.fontSizePx, base.legal.fontSizePx, 8, 16),
      showDivider: bool(legal.showDivider, base.legal.showDivider),
      unlockedOverride: bool(legal.unlockedOverride, base.legal.unlockedOverride),
    },
    paletteOverride: {
      enabled: bool(override.enabled, false),
      palette: sanitizePalette(override.palette),
    },
  }
}

/** Returns a safe, complete state, or null when the input is not a state for a brand we still have. */
export function sanitizeState(input: unknown): SignatureFormState | null {
  if (!isDict(input) || typeof input.brandId !== 'string') return null
  const brand = getBrandById(input.brandId)
  return brand ? sanitizeForBrand(input, brand) : null
}
