import { CUSTOM_BANNER_ID, NO_BANNER_ID } from '../../config/constants'
import { isStacking } from '../../config/templateCapabilities'
import type { CompileContext } from '../context'
import { escapeHtml, inlineStyle, presentationTable } from '../utils/html'
import { appendUtm, normalizeHref, resolveAssetUrl, resolveImageSrc } from '../utils/urls'

/** The widest a banner can be without stretching the 600px signature. */
function maxBannerWidth(ctx: CompileContext): number {
  const { templateId, spacing } = ctx.state
  // these two layouts add 12px of their own padding on each side
  const inset = templateId === 'headshot-affiliate' || templateId === 'header-strip' ? 12 : 0
  return 600 - 2 * (spacing.outerPaddingPx + inset)
}

export function renderBannerBlock(ctx: CompileContext): string {
  const { banner } = ctx.state
  const { brand } = ctx
  if (banner.bannerId === NO_BANNER_ID || !banner.bannerId) return ''

  const isCustom = banner.bannerId === CUSTOM_BANNER_ID
  const config = isCustom ? null : brand.banners.find((b) => b.id === banner.bannerId)
  if (!isCustom && !config) return ''
  if (isCustom && !banner.customImageUrl.trim()) return ''

  let href = normalizeHref(banner.url || config?.defaultUrl || brand.defaults.website)
  if (banner.appendUtm && banner.utmCampaign) {
    href = appendUtm(href, banner.utmCampaign)
  }

  let src: string
  let width: number
  let heightAttr = ''
  let imgStyle: string
  const alt = banner.imageAlt.trim() || config?.alt || 'Campaign banner'

  if (isCustom) {
    src = resolveImageSrc(ctx.assetBaseUrl, banner.customImageUrl)
    if (!src) return ''
    width = Math.min(banner.customWidthPx > 0 ? banner.customWidthPx : 560, maxBannerWidth(ctx))
    imgStyle = inlineStyle({
      display: 'block',
      border: '0',
      outline: 'none',
      width: `${width}px`,
      'max-width': `${width}px`,
      '-ms-interpolation-mode': 'bicubic',
    })
  } else {
    const brandBanner = config!
    src = resolveAssetUrl(ctx.assetBaseUrl, brand.id, brandBanner.file)
    width = Math.min(brandBanner.width, maxBannerWidth(ctx))
    const h = brandBanner.height ? Math.round((brandBanner.height * width) / brandBanner.width) : ''
    heightAttr = h ? ` height="${h}"` : ''
    imgStyle = inlineStyle({
      display: 'block',
      border: '0',
      outline: 'none',
      width: `${width}px`,
      'max-width': `${width}px`,
      ...(h ? { height: `${h}px`, 'max-height': `${h}px` } : {}),
      '-ms-interpolation-mode': 'bicubic',
    })
  }

  // a signature that stacks must be able to get narrower than its banner
  const fluid = isStacking(ctx.state)
  if (fluid) imgStyle = `${imgStyle}; width: 100%; height: auto; max-height: none`

  return `${presentationTable(fluid ? 'width="100%"' : '')}<tr><td style="${inlineStyle({ padding: `${ctx.state.spacing.blockGapPx}px 0 0 0` })}">
  <a href="${escapeHtml(href)}">
    <img src="${escapeHtml(src)}" width="${width}"${heightAttr} alt="${escapeHtml(alt)}" style="${imgStyle}" />
  </a>
</td></tr></table>`
}