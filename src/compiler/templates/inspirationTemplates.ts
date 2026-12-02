import { STACKED_COLUMN_PX } from '../../config/constants'
import { isStacking } from '../../config/templateCapabilities'
import { hasBlock, onlyBlocks, renderEnabledBlocks, withoutBlocks } from '../blocks'
import { renderBannerBlock } from '../blocks/banner'
import { renderIdentityBlock } from '../blocks/identity'
import { renderSocialBlock } from '../blocks/social'
import type { CompileContext } from '../context'
import { renderDecorationImg } from '../decorations'
import { besideHeadshot, renderHeadshot } from '../headshot'
import { renderLogo } from '../logo'
import { renderStackingColumns, wrapOuterSignature } from '../layout/flowTable'
import { centred, gap, shortBar } from './parts'
import { escapeHtml, inlineStyle, presentationTable } from '../utils/html'
import { normalizeDisplayUrl, normalizeHref, resolveDecorationUrl } from '../utils/urls'

function renderPanelWebsiteFooter(ctx: CompileContext): string {
  const website = ctx.state.identity.website
  if (!website.trim()) return ''
  const href = normalizeHref(website)
  const display = normalizeDisplayUrl(website)
  const style = inlineStyle({
    'font-family': ctx.fontFamily,
    'font-size': '12px',
    color: ctx.palette.primary,
    'text-decoration': 'none',
  })
  return `<tr><td align="center" style="${inlineStyle({ padding: '12px 0 0 0' })}">
    <a href="${escapeHtml(href)}" style="${style}"><span style="${style}">${escapeHtml(display)}</span></a>
  </td></tr>`
}

export function renderPanelSplit(ctx: CompileContext): string {
  const identity = renderIdentityBlock(ctx)
  const logo = renderLogo(ctx)
  const head = renderHeadshot(ctx, 'center')
  const panelFile = ctx.brand.decorations?.panelLeft
  const panelUrl = panelFile ? resolveDecorationUrl(ctx.assetBaseUrl, ctx.brand.id, panelFile) : ''
  const panelBg = panelUrl
    ? ` background="${escapeHtml(panelUrl)}"`
    : ''
  // CTA buttons use the brand's buttonBg/buttonText, which can match the colored left panel
  // (e.g. when buttonBg === primary) — render them in the white right panel instead so they
  // stay visible regardless of brand palette.
  const ctaBlock = renderEnabledBlocks(onlyBlocks(ctx, 'cta'))
  const cta = ctaBlock ? `<tr><td align="center">${ctaBlock}</td></tr>` : ''
  // Social, banner and legal are too wide for the columns, so they sit under the panel.
  const below = renderEnabledBlocks(onlyBlocks(ctx, 'social', 'banner', 'legal'))

  const inner = `${presentationTable('width="100%"')}<tr>
    <td width="58%" valign="top"${panelBg} bgcolor="${ctx.palette.primary}" style="${inlineStyle({
      'background-color': ctx.palette.primary,
      padding: '16px 20px',
      'vertical-align': 'top',
    })}">${identity}</td>
    <td width="42%" valign="middle" bgcolor="#ffffff" style="${inlineStyle({
      'background-color': '#ffffff',
      padding: '16px',
      'vertical-align': 'middle',
    })}">${presentationTable('width="100%"')}${head ? `<tr><td align="center">${head}</td></tr>` : ''}<tr><td align="center">${logo}</td></tr>${renderPanelWebsiteFooter(ctx)}${cta}</table></td>
  </tr></table>${below}`

  return wrapOuterSignature(ctx, inner)
}

export function renderHeadshotAffiliate(ctx: CompileContext): string {
  const identity = renderIdentityBlock(ctx)
  const cta = renderEnabledBlocks(onlyBlocks(ctx, 'cta'))
  const social = hasBlock(ctx, 'social') ? renderSocialBlock(ctx) : ''
  const banner = hasBlock(ctx, 'banner') ? renderBannerBlock(ctx) : ''
  const legal = renderEnabledBlocks(onlyBlocks(ctx, 'legal'))
  const cardPad = inlineStyle({ padding: '12px', 'border-top': '3px solid ' + ctx.palette.accent })

  // without a photo there is only one column, which should keep the full width
  const head = renderHeadshot(ctx)
  const profileRow =
    isStacking(ctx.state) && head
      ? renderStackingColumns(ctx, head, identity, { sideGap: 4, bodyGap: 0, bodyWidth: STACKED_COLUMN_PX - 30 })
      : besideHeadshot(ctx, identity)

  const inner = `${presentationTable('width="100%"')}<tr><td style="${cardPad}">
    ${profileRow}
    ${cta}
    ${social}
    ${banner}
    ${legal}
  </td></tr></table>`

  return wrapOuterSignature(ctx, inner)
}

export function renderLogoPromoStack(ctx: CompileContext): string {
  const logo = renderLogo(ctx)
  const identity = renderIdentityBlock(ctx)
  const rest = renderEnabledBlocks(withoutBlocks(ctx, 'identity'))
  if (isStacking(ctx.state)) {
    // a photo beside the details would be too wide for a phone, so it joins the logo's column
    const columns = renderStackingColumns(ctx, `${renderHeadshot(ctx)}${logo}`, identity, {
      rule: `3px solid ${ctx.palette.accent}`,
      sideGap: 12,
      bodyGap: 14,
    })
    return wrapOuterSignature(ctx, `${columns}${rest}`)
  }
  const inner = `${presentationTable('width="100%"')}<tr>
    <td width="120" valign="top" style="${inlineStyle({ 'vertical-align': 'top', padding: '0 12px 0 0' })}">${logo}</td>
    <td valign="top" style="${inlineStyle({ 'vertical-align': 'top', 'border-left': `3px solid ${ctx.palette.accent}`, padding: '0 0 0 14px' })}">${besideHeadshot(ctx, identity)}</td>
  </tr>
  <tr><td colspan="2">${rest}</td></tr></table>`
  return wrapOuterSignature(ctx, inner)
}

export function renderConferenceHero(ctx: CompileContext): string {
  const heroFile = ctx.brand.decorations?.hero
  const bannerIsHero = !heroFile && hasBlock(ctx, 'banner')
  let hero = ''
  if (heroFile) {
    const heroImg = renderDecorationImg(ctx, heroFile, { width: 600, height: 180, alt: 'Conference', block: true })
    hero = `${presentationTable('width="100%"')}<tr><td>${heroImg}</td></tr></table>`
  } else if (bannerIsHero) {
    hero = renderBannerBlock(ctx)
  }

  const identity = renderIdentityBlock(ctx)
  // A chosen banner is only left out below when it has already been used as the hero.
  const rest = renderEnabledBlocks(
    bannerIsHero ? withoutBlocks(ctx, 'identity', 'banner') : withoutBlocks(ctx, 'identity'),
  )

  const heading = hero ? `${centred(hero)}${gap(10)}${centred(shortBar(ctx.palette.accent, 72, 4, 'center'))}${gap(8)}` : ''
  const inner = `${heading}${besideHeadshot(ctx, identity)}${rest}`
  return wrapOuterSignature(ctx, inner)
}

