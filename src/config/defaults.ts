import type { BrandConfig } from '../types/brand'
import type { BlockConfig, SignatureFormState, TemplateId } from '../types/signature'
import { applyStructuralPreset, logoSizeFor } from './applyTemplatePreset'
import { getBrandById } from './brands'
import { NO_BANNER_ID, DEFAULT_TEMPLATE } from './constants'
import { getTemplatePreset } from './templatePresets'

export { NO_BANNER_ID, CUSTOM_BANNER_ID } from './constants'

/** Re-applies full template defaults while keeping user identity, copy, and asset overrides. */
export function applyTemplateToState(state: SignatureFormState, templateId: TemplateId): SignatureFormState {
  const brand = getBrandById(state.brandId)
  if (!brand) return { ...state, templateId }

  const defaults = createDefaultState(brand, templateId)

  return {
    ...defaults,
    identity: state.identity,
    customFields: state.customFields,
    paletteOverride: state.paletteOverride,
    logoId: state.logoId,
    logoRender: {
      ...defaults.logoRender,
      ...logoSizeFor(brand, state.logoId, templateId),
      altOverride: state.logoRender.altOverride,
      customImageUrl: state.logoRender.customImageUrl,
    },
    headshot: {
      ...defaults.headshot,
      url: state.headshot.url || defaults.headshot.url,
      alt: state.headshot.alt,
      shape: state.headshot.shape,
    },
    cta: {
      buttons: [
        ...defaults.cta.buttons.map((defBtn, i) => {
          const prev = state.cta.buttons[i]
          if (!prev) return defBtn
          return { enabled: defBtn.enabled, label: prev.label, url: prev.url }
        }),
        // buttons the person added themselves stay as they are
        ...state.cta.buttons.slice(defaults.cta.buttons.length),
      ],
      layout: defaults.cta.layout,
    },
    social: {
      ...defaults.social,
      linkedin: state.social.linkedin,
      facebook: state.social.facebook,
      instagram: state.social.instagram,
      whatsapp: state.social.whatsapp,
      x: state.social.x,
      youtube: state.social.youtube,
      tiktok: state.social.tiktok,
      websiteGlobe: state.social.websiteGlobe,
    },
    legal: {
      ...defaults.legal,
      text: state.legal.text,
      unlockedOverride: state.legal.unlockedOverride,
    },
    banner: {
      ...defaults.banner,
      appendUtm: state.banner.appendUtm,
      imageAlt: defaults.banner.bannerId === state.banner.bannerId ? state.banner.imageAlt : '',
      customImageUrl: state.banner.customImageUrl,
      customWidthPx: state.banner.customWidthPx,
    },
  }
}

export const DEFAULT_BLOCKS: BlockConfig[] = [
  { id: 'identity', enabled: true },
  { id: 'cta', enabled: true },
  { id: 'social', enabled: true },
  { id: 'banner', enabled: false },
  { id: 'legal', enabled: true },
]

export { DEFAULT_TEMPLATE }

function defaultSocialFields(brand: BrandConfig) {
  const social = brand.defaults.social
  return {
    linkedin: { enabled: Boolean(social.linkedin), url: social.linkedin ?? '' },
    facebook: { enabled: Boolean(social.facebook), url: social.facebook ?? '' },
    instagram: { enabled: Boolean(social.instagram), url: social.instagram ?? '' },
    whatsapp: { enabled: Boolean(social.whatsapp), url: social.whatsapp ?? '' },
    x: { enabled: Boolean(social.x), url: social.x ?? '' },
    youtube: { enabled: Boolean(social.youtube), url: social.youtube ?? '' },
    tiktok: { enabled: false, url: '' },
    websiteGlobe: { enabled: true, url: brand.defaults.website },
    displayMode: 'icons' as const,
    separator: 'pipe' as const,
    iconVariant: 'brand' as const,
    layout: { direction: 'row' as const, align: 'left' as const },
  }
}

export function createDefaultState(brand: BrandConfig, templateId: TemplateId = DEFAULT_TEMPLATE): SignatureFormState {
  const ctas = brand.defaults.ctas
  const logo = brand.logos[0]
  const base: SignatureFormState = {
    brandId: brand.id,
    templateId,
    blocks: DEFAULT_BLOCKS.map((b) => ({ ...b })),
    logoId: logo?.id ?? 'primary',
    layout: getTemplatePreset(templateId).layout,
    spacing: JSON.parse(JSON.stringify(getTemplatePreset(templateId).spacing)),
    logoRender: {
      maxWidthPx: logo?.width ?? 140,
      maxHeightPx: 80, // applyStructuralPreset sizes this for the chosen logo
      backingMode: 'brand-default',
      altOverride: '',
      customImageUrl: '',
    },
    headshot: brand.defaults.headshot
      ? { enabled: true, url: brand.defaults.headshot.url, sizePx: 72, alt: brand.defaults.headshot.alt, shape: 'circle' }
      : { enabled: false, url: '', sizePx: 72, alt: '', shape: 'circle' },
    identity: {
      fullName: 'Your name',
      jobTitle: 'Job title',
      department: brand.name,
      mobile: '+1 555 0100',
      email: 'email@example.com',
      website: brand.defaults.website,
      address: brand.defaults.address || '123 Example Street',
      tagline: brand.defaults.tagline || 'A short tagline.',
    },
    customFields: [],
    cta: {
      buttons: [
        {
          label: ctas[0]?.label ?? 'Learn More',
          url: ctas[0]?.url ?? brand.defaults.website,
          enabled: true,
        },
        {
          label: ctas[1]?.label ?? 'Visit Website',
          url: ctas[1]?.url ?? brand.defaults.website,
          enabled: Boolean(ctas[1]),
        },
      ],
      layout: { direction: 'row', align: 'left' },
    },
    social: defaultSocialFields(brand),
    banner: {
      bannerId: NO_BANNER_ID,
      url: '',
      appendUtm: true,
      utmCampaign: brand.id,
      imageAlt: '',
      customImageUrl: '',
      customWidthPx: 560,
    },
    legal: {
      text: brand.legalDisclaimer.text,
      fontSizePx: 10,
      showDivider: false,
      unlockedOverride: false,
    },
    paletteOverride: { enabled: false, palette: {} },
  }

  return applyStructuralPreset(base, brand, templateId)
}