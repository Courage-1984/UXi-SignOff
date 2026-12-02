import { NO_BANNER_ID, PLACEHOLDER_HEADSHOT } from './constants'
import { isBannerEnded } from '../lib/bannerDates'
import type { BrandConfig } from '../types/brand'
import type { SignatureFormState, TemplateId } from '../types/signature'
import {
  blocksFromPreset,
  defaultCtaLayoutForPreset,
  defaultSocialPresentationForPreset,
  getTemplatePreset,
} from './templatePresets'

const DEFAULT_LOGO_MAX_HEIGHT = 80
const MIN_SQUARE_LOGO_PX = 72

/** Size caps for a logo in a layout. Tall and square logos need more height than the usual 80px. */
export function logoSizeFor(brand: BrandConfig, logoId: string, templateId: TemplateId) {
  const logo = brand.logos.find((l) => l.id === logoId) ?? brand.logos[0]
  const preset = getTemplatePreset(templateId)
  const maxWidthPx = preset.logoRender?.maxWidthPx ?? logo?.width ?? 140
  const maxHeightPx = preset.logoRender?.maxHeightPx ?? Math.max(DEFAULT_LOGO_MAX_HEIGHT, logo?.height ?? 0)
  // compact layouts cap the height, which would leave the lettering in a square logo unreadable
  const squarish = logo !== undefined && logo.width < logo.height * 1.25
  return {
    maxWidthPx,
    maxHeightPx: squarish ? Math.max(maxHeightPx, Math.min(MIN_SQUARE_LOGO_PX, maxWidthPx)) : maxHeightPx,
  }
}

export function applyStructuralPreset(
  state: SignatureFormState,
  brand: BrandConfig,
  templateId: TemplateId,
  today = new Date(),
): SignatureFormState {
  const preset = getTemplatePreset(templateId)
  const blocks = blocksFromPreset(preset)
  const bannerBlockOn = preset.blocks.banner

  let banner = { ...state.banner }
  // a campaign that has ended is never put on a signature for the person
  const first = brand.banners.find((b) => !isBannerEnded(b, today))
  if (preset.banner === 'first' && bannerBlockOn && first) {
    banner = {
      ...banner,
      bannerId: first.id,
      url: first.defaultUrl,
      appendUtm: true,
      utmCampaign: brand.id,
    }
  } else if (!bannerBlockOn || preset.banner === 'off' || preset.banner === 'first') {
    banner = {
      ...banner,
      bannerId: NO_BANNER_ID,
      url: '',
      utmCampaign: brand.id,
    }
  }

  const socialPresentation = defaultSocialPresentationForPreset(preset)
  const ctaLayout = defaultCtaLayoutForPreset(preset)
  const headshotEnabled = preset.headshot?.enabled ?? false
  const headshotSize = preset.headshot?.sizePx ?? state.headshot.sizePx

  const brandSecondCta = Boolean(brand.defaults.ctas[1])
  const buttons = state.cta.buttons.map((btn, i) => {
    if (i !== 1) return btn
    const enabled =
      preset.cta?.enableSecondButton !== undefined ? preset.cta.enableSecondButton : brandSecondCta
    return { ...btn, enabled }
  })

  const legal = {
    ...state.legal,
    fontSizePx: preset.legal?.fontSizePx ?? 10,
    showDivider: preset.legal?.showDivider ?? false,
  }

  const logoRender = {
    ...state.logoRender,
    ...logoSizeFor(brand, state.logoId, templateId),
    backingMode: preset.logoRender?.backingMode ?? ('brand-default' as const),
  }

  return {
    ...state,
    templateId,
    layout: { ...preset.layout },
    spacing: JSON.parse(JSON.stringify(preset.spacing)),
    blocks,
    headshot: {
      ...state.headshot,
      enabled: headshotEnabled,
      sizePx: headshotSize,
      // a layout built around a photo should not open with a hole in it
      url: state.headshot.url || (headshotEnabled ? PLACEHOLDER_HEADSHOT : ''),
    },
    banner,
    social: {
      ...state.social,
      displayMode: socialPresentation.displayMode,
      iconVariant: socialPresentation.iconVariant,
      separator: socialPresentation.separator,
      layout: { ...socialPresentation.layout },
    },
    cta: {
      buttons,
      layout: { ...ctaLayout },
    },
    legal,
    logoRender,
  }
}