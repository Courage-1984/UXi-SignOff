import { compileSignatureHtml } from '../compiler/compileSignature'
import { getDefaultAssetBaseUrl } from '../lib/assetBaseUrl'
import { getBrandById } from '../config/brands'
import { applyTemplateToState, createDefaultState } from '../config/defaults'
import type { BrandConfig } from '../types/brand'
import type { SignatureFormState, TemplateId } from '../types/signature'

export type TemplatePreviewBrandContext = Pick<
  SignatureFormState,
  'brandId' | 'logoId' | 'paletteOverride'
>

function previewCacheKey(templateId: TemplateId, ctx: TemplatePreviewBrandContext): string {
  return `${templateId}|${ctx.brandId}|${ctx.logoId}|${ctx.paletteOverride.enabled}|${JSON.stringify(ctx.paletteOverride.palette ?? {})}`
}

function applyGenericPreviewContent(state: SignatureFormState, brand: BrandConfig): SignatureFormState {
  const logo = brand.logos.find((l) => l.id === state.logoId) ?? brand.logos[0]
  const logoAsset = logo ? `assets/brands/${brand.id}/${logo.file}` : ''
  return {
    ...state,
    identity: {
      fullName: 'Your name',
      jobTitle: 'Job title',
      department: '',
      mobile: '',
      email: 'email@example.com',
      website: brand.defaults.website || 'example.com',
      address: '',
      tagline: '',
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
      linkedin: { enabled: state.blocks.some((b) => b.id === 'social' && b.enabled), url: '#' },
      facebook: { enabled: false, url: '' },
      instagram: { enabled: false, url: '' },
      whatsapp: { enabled: false, url: '' },
      x: { enabled: false, url: '' },
      youtube: { enabled: false, url: '' },
      tiktok: { enabled: false, url: '' },
      websiteGlobe: { enabled: false, url: '' },
    },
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
  const state = applyGenericPreviewContent(withTemplate, brand)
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