import { getBrandById } from './brands'
import { NO_BANNER_ID } from './constants'
import type { BrandConfig } from '../types/brand'
import type { SignatureFormState, TemplateId } from '../types/signature'
import {
  blocksFromPreset,
  defaultCtaLayoutForPreset,
  defaultSocialPresentationForPreset,
  getTemplatePreset,
} from './templatePresets'

export function applyStructuralPreset(
  state: SignatureFormState,
  brand: BrandConfig,
  templateId: TemplateId,
): SignatureFormState {
  const preset = getTemplatePreset(templateId)
  const blocks = blocksFromPreset(preset)
  const bannerBlockOn = preset.blocks.banner

  let banner = { ...state.banner }
  if (preset.banner === 'first' && bannerBlockOn && brand.banners[0]) {
    const first = brand.banners[0]!
    banner = {
      ...banner,
      bannerId: first.id,
      url: first.defaultUrl,
      appendUtm: true,
      utmCampaign: brand.id,
    }
  } else if (!bannerBlockOn || preset.banner === 'off') {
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

  const logoConfig = brand.logos.find((l) => l.id === state.logoId) ?? brand.logos[0]
  const templateLogoDefaults = {
    maxWidthPx: logoConfig?.width ?? 140,
    maxHeightPx: 80,
    backingMode: 'brand-default' as const,
  }
  const logoRender = {
    ...state.logoRender,
    maxWidthPx: preset.logoRender?.maxWidthPx ?? templateLogoDefaults.maxWidthPx,
    maxHeightPx: preset.logoRender?.maxHeightPx ?? templateLogoDefaults.maxHeightPx,
    backingMode: preset.logoRender?.backingMode ?? templateLogoDefaults.backingMode,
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