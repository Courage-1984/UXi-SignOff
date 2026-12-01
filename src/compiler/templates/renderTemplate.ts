import { hasBlock, onlyBlocks, renderEnabledBlocks } from '../blocks'
import { renderBannerBlock } from '../blocks/banner'
import type { CompileContext } from '../context'
import { renderHeadshot } from '../headshot'
import { renderLogo } from '../logo'
import { renderPrimaryLayout, wrapOuterSignature } from '../layout/flowTable'
import { readableTextOn } from '../utils/colour'
import { escapeHtml, inlineStyle, presentationTable } from '../utils/html'
import type { TemplateId } from '../../types/signature'
import {
  renderConferenceHero,
  renderHeadshotAffiliate,
  renderLogoPromoStack,
  renderPanelSplit,
  renderPartnerShowcase,
} from './inspirationTemplates'

function renderLogoSlot(ctx: CompileContext): string {
  const head = renderHeadshot(ctx)
  const logo = renderLogo(ctx)
  if ((ctx.state.templateId === 'dual-visual' || ctx.state.templateId === 'headshot-affiliate') && head) {
    return `${presentationTable()}<tr><td valign="middle" style="vertical-align:middle;">${head}</td><td valign="middle" style="vertical-align:middle;">${logo}</td></tr></table>`
  }
  return head + logo
}

function renderHeaderStripBand(ctx: CompileContext): string {
  const { identity } = ctx.state
  const logo = renderLogo(ctx)
  const title = [identity.fullName, identity.jobTitle].filter(Boolean).map(escapeHtml).join(' — ')
  const textColour = readableTextOn(ctx.palette.primary)
  return `${presentationTable('width="100%"')}<tr>
    <td bgcolor="${ctx.palette.primary}" style="${inlineStyle({
      'background-color': ctx.palette.primary,
      padding: '12px',
    })}">
      ${presentationTable('width="100%"')}<tr>
        <td valign="middle" style="${inlineStyle({ 'font-family': ctx.fontFamily, 'font-size': '14px', color: textColour, 'font-weight': 'bold' })}">${title}</td>
        <td align="right" valign="middle">${logo}</td>
      </tr></table>
    </td>
  </tr></table>`
}

/** The band shows name and title; everything else about the person goes underneath it. */
function belowHeaderStrip(ctx: CompileContext): CompileContext {
  return { ...ctx, state: { ...ctx.state, identity: { ...ctx.state.identity, fullName: '', jobTitle: '' } } }
}

export function renderTemplate(ctx: CompileContext, templateId: TemplateId): string {
  if (templateId === 'panel-split') return renderPanelSplit(ctx)
  if (templateId === 'headshot-affiliate') return renderHeadshotAffiliate(ctx)
  if (templateId === 'logo-promo-stack') return renderLogoPromoStack(ctx)
  if (templateId === 'conference-hero') return renderConferenceHero(ctx)
  if (templateId === 'partner-showcase') return renderPartnerShowcase(ctx)

  if (templateId === 'executive-card') {
    const identityOnly = renderEnabledBlocks(onlyBlocks(ctx, 'identity'))
    const actionRow = renderEnabledBlocks(onlyBlocks(ctx, 'cta', 'social'))
    const bannerOnly = hasBlock(ctx, 'banner') ? renderBannerBlock(ctx) : ''
    const legalOnly = renderEnabledBlocks(onlyBlocks(ctx, 'legal'))
    const logo = renderLogo(ctx)
    const inner = `${presentationTable('width="100%"')}<tr><td>${logo}</td></tr>
      <tr><td>${identityOnly}</td></tr>
      ${actionRow ? `<tr><td>${actionRow}</td></tr>` : ''}
      ${bannerOnly ? `<tr><td>${bannerOnly}</td></tr>` : ''}
      ${legalOnly ? `<tr><td>${legalOnly}</td></tr>` : ''}
    </table>`
    return wrapOuterSignature(ctx, inner)
  }

  if (templateId === 'header-strip') {
    const band = renderHeaderStripBand(ctx)
    const rest = renderEnabledBlocks(belowHeaderStrip(ctx))
    const gap = inlineStyle({ padding: `${Math.max(ctx.state.spacing.blockGapPx, 10)}px 12px 0 12px` })
    const inner = `${band}${presentationTable('width="100%"')}<tr><td style="${gap}">${rest}</td></tr></table>`
    return wrapOuterSignature(ctx, inner)
  }

  if (templateId === 'modern-minimal') {
    const logo = renderLogo(ctx)
    const minimalBody = renderEnabledBlocks(ctx)
    const inner = renderPrimaryLayout(ctx, logo, minimalBody)
    return wrapOuterSignature(ctx, inner)
  }

  const body = renderEnabledBlocks(ctx)
  const logoSlot = renderLogoSlot(ctx)
  const accent = templateId === 'accent-sidebar'
  const inner = renderPrimaryLayout(ctx, logoSlot, body, { accentSidebarBorder: accent })
  return wrapOuterSignature(ctx, inner)
}