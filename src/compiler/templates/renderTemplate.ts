import { hasBlock, renderEnabledBlocks, withoutBlocks } from '../blocks'
import { renderBannerBlock } from '../blocks/banner'
import type { CompileContext } from '../context'
import { renderHeadshot } from '../headshot'
import { renderLogo } from '../logo'
import { renderPrimaryLayout, renderStackingLayout, wrapOuterSignature } from '../layout/flowTable'
import { isStacking } from '../../config/templateCapabilities'
import type { TemplateId } from '../../types/signature'
import * as designed from './designedTemplates'
import {
  renderConferenceHero,
  renderHeadshotAffiliate,
  renderLogoPromoStack,
  renderPanelSplit,
} from './inspirationTemplates'
import { tail } from './parts'

/** Logo and details arranged by the person's flow, alignment and divider settings. */
function renderFlow(ctx: CompileContext): string {
  // Beside the logo there is no room for a banner: it would stretch the signature past 600px. When
  // there is one, it goes underneath both columns, followed by the legal text.
  // Stacking columns are narrow, so the banner and legal text always go under them.
  const stacking = isStacking(ctx.state)
  const tailBelow =
    stacking ||
    (ctx.state.layout.primaryFlow.startsWith('row') && hasBlock(ctx, 'banner') && renderBannerBlock(ctx) !== '')
  const body = renderEnabledBlocks(tailBelow ? withoutBlocks(ctx, 'banner', 'legal') : ctx)
  const below = tailBelow ? tail(ctx) : ''
  const logoSlot = renderHeadshot(ctx) + renderLogo(ctx)
  const arrange = stacking ? renderStackingLayout : renderPrimaryLayout
  return wrapOuterSignature(ctx, `${arrange(ctx, logoSlot, body)}${below}`)
}

const RENDERERS: Record<TemplateId, (ctx: CompileContext) => string> = {
  'classic-split': renderFlow,
  'compact-stacked': renderFlow,
  'modern-minimal': renderFlow,
  'executive-card': designed.renderExecutiveCard,
  'accent-sidebar': designed.renderAccentSidebar,
  'header-strip': designed.renderHeaderStrip,
  'dual-visual': designed.renderDualVisual,
  'panel-split': renderPanelSplit,
  'headshot-affiliate': renderHeadshotAffiliate,
  'logo-promo-stack': renderLogoPromoStack,
  'conference-hero': renderConferenceHero,
  'partner-showcase': designed.renderPartnerShowcase,
  centered: designed.renderCentred,
  'top-line': designed.renderTopLine,
  'contact-grid': designed.renderContactGrid,
  'midnight-card': designed.renderMidnightCard,
  'name-badge': designed.renderNameBadge,
  monogram: designed.renderMonogram,
  editorial: designed.renderEditorial,
  'mono-tech': designed.renderMonoTech,
  'quick-reply': designed.renderQuickReply,
  'profile-card': designed.renderProfileCard,
  'bold-type': designed.renderBoldType,
}

export function renderTemplate(ctx: CompileContext, templateId: TemplateId): string {
  return RENDERERS[templateId](ctx)
}
