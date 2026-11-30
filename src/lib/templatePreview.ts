import { compileSignatureHtml } from '../compiler/compileSignature'
import { getDefaultAssetBaseUrl } from '../lib/assetBaseUrl'
import { getBrandById } from '../config/brands'
import { applyTemplateToState, createDefaultState, CUSTOM_BANNER_ID, NO_BANNER_ID } from '../config/defaults'
import { getTemplatePreset } from '../config/templatePresets'
import type { BrandConfig } from '../types/brand'
import type { SignatureFormState, TemplateId } from '../types/signature'

/** Flat-color SVG data URI — safe as an in-app thumbnail placeholder; never used in exported HTML. */
function placeholderBannerDataUri(color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="100"><rect width="100%" height="100%" fill="${color}"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export type TemplatePreviewBrandContext = Pick<
  SignatureFormState,
  'brandId' | 'logoId' | 'paletteOverride'
>

function previewCacheKey(templateId: TemplateId, ctx: TemplatePreviewBrandContext): string {
  return `${templateId}|${ctx.brandId}|${ctx.logoId}|${ctx.paletteOverride.enabled}|${JSON.stringify(ctx.paletteOverride.palette ?? {})}`
}

function applyGenericPreviewContent(
  state: SignatureFormState,
  brand: BrandConfig,
  templateId: TemplateId,
): SignatureFormState {
  const logo = brand.logos.find((l) => l.id === state.logoId) ?? brand.logos[0]
  const logoAsset = logo ? `assets/brands/${brand.id}/${logo.file}` : ''
  const socialOn = state.blocks.some((b) => b.id === 'social' && b.enabled)

  const bannerWanted = getTemplatePreset(templateId).banner === 'first'
  const needsPlaceholderBanner = bannerWanted && state.banner.bannerId === NO_BANNER_ID

  return {
    ...state,
    identity: {
      fullName: 'Your name',
      jobTitle: 'Job title',
      department: 'Department',
      mobile: '+1 555 0100',
      email: 'email@example.com',
      website: brand.defaults.website || 'example.com',
      address: '123 Example Street',
      tagline: 'A short tagline.',
    },
    customFields: [],
    legal: {
      ...state.legal,
      text: 'Legal disclaimer.',
      unlockedOverride: false,
    },
    cta: {
      ...state.cta,
      buttons: state.cta.buttons.map((btn, i) => ({
        ...btn,
        label: i === 0 ? 'Primary' : 'Secondary',
        url: brand.defaults.website || '#',
        enabled: i === 0 ? true : btn.enabled,
      })),
    },
    social: {
      ...state.social,
      linkedin: { enabled: socialOn, url: '#' },
      facebook: { enabled: false, url: '' },
      instagram: { enabled: socialOn, url: '#' },
      whatsapp: { enabled: false, url: '' },
      x: { enabled: socialOn, url: '#' },
      youtube: { enabled: false, url: '' },
      tiktok: { enabled: false, url: '' },
      websiteGlobe: { enabled: false, url: '' },
    },
    banner: needsPlaceholderBanner
      ? {
          ...state.banner,
          bannerId: CUSTOM_BANNER_ID,
          customImageUrl: placeholderBannerDataUri(brand.palette.accent),
          customWidthPx: 560,
          url: '#',
          appendUtm: false,
        }
      : state.banner,
    headshot: state.headshot.enabled
      ? { ...state.headshot, url: logoAsset, alt: 'Photo placeholder' }
      : state.headshot,
  }
}

export function buildTemplatePreviewState(
  templateId: TemplateId,
  ctx: TemplatePreviewBrandContext,
): { state: SignatureFormState; brand: BrandConfig } {
  const brand = getBrandById(ctx.brandId)
  if (!brand) throw new Error(`Unknown brand: ${ctx.brandId}`)

  const shell = createDefaultState(brand, 'classic-split')
  shell.logoId = ctx.logoId
  shell.paletteOverride = {
    enabled: ctx.paletteOverride.enabled,
    palette: { ...(ctx.paletteOverride.palette ?? {}) },
  }

  const withTemplate = applyTemplateToState(shell, templateId)
  const state = applyGenericPreviewContent(withTemplate, brand, templateId)
  return { state, brand }
}

const previewHtmlCache = new Map<string, string>()

export function getTemplatePreviewHtml(templateId: TemplateId, ctx: TemplatePreviewBrandContext): string {
  const key = previewCacheKey(templateId, ctx)
  const cached = previewHtmlCache.get(key)
  if (cached) return cached

  const { state, brand } = buildTemplatePreviewState(templateId, ctx)
  const { html } = compileSignatureHtml(state, brand, { assetBaseUrl: getDefaultAssetBaseUrl() })
  previewHtmlCache.set(key, html)
  return html
}