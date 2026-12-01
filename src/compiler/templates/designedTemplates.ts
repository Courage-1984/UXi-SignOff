/** Layouts with a fixed arrangement of their own. */
import { detailsOnly, nameOnly } from '../blocks/identity'
import type { CompileContext } from '../context'
import { renderDecorationImg, renderPartnerStrip } from '../decorations'
import { besideHeadshot, renderHeadshot } from '../headshot'
import { wrapOuterSignature } from '../layout/flowTable'
import { renderLogo } from '../logo'
import { readableTextOn } from '../utils/colour'
import { escapeHtml, inlineStyle } from '../utils/html'
import {
  HAIRLINE,
  actions,
  bar,
  cell,
  centred,
  filled,
  gap,
  identity,
  rule,
  shortBar,
  splitRight,
  stack,
  table,
  tail,
  twoToneBar,
} from './parts'

const TINT = '#f4f6f8'

/** Width for a column holding the logo and, perhaps, the photo above it. */
function visualsWidth(ctx: CompileContext): number {
  const { headshot, logoRender } = ctx.state
  const photo = headshot.enabled && headshot.url.trim() ? headshot.sizePx : 0
  return Math.max(logoRender.maxWidthPx, photo) + 8
}

export function renderExecutiveCard(ctx: CompileContext): string {
  const buttons = actions(ctx)
  // with a photo there is no room for the logo as a third column
  const hasPhoto = renderHeadshot(ctx) !== ''
  const top = hasPhoto
    ? stack(besideHeadshot(ctx, identity(ctx)), gap(10), renderLogo(ctx))
    : splitRight(identity(ctx), renderLogo(ctx))
  const footer = buttons
    ? `<tr>${filled(TINT, buttons, { padding: '4px 18px 14px 18px', 'border-top': `1px solid ${HAIRLINE}` })}</tr>`
    : ''
  const card = table(
    `<tr>${cell(top, { padding: '16px 18px', 'border-top': `4px solid ${ctx.palette.primary}` })}</tr>${footer}`,
    `width="100%" style="border: 1px solid ${HAIRLINE}"`,
  )
  return wrapOuterSignature(ctx, `${card}${tail(ctx)}`)
}

export function renderAccentSidebar(ctx: CompileContext): string {
  const { primary, accent } = ctx.palette
  const content = stack(identity(ctx), actions(ctx), rule(HAIRLINE, 10), gap(10), besideHeadshot(ctx, renderLogo(ctx)))
  const edge = (colour: string, width: number) =>
    filled(colour, '&nbsp;', { width: `${width}px`, 'font-size': '0', 'line-height': '0' }, `width="${width}"`)
  const body = table(`<tr>${edge(primary, 10)}${edge(accent, 4)}${cell(content, { padding: '2px 0 2px 16px' })}</tr>`)
  return wrapOuterSignature(ctx, `${body}${tail(ctx)}`)
}

export function renderHeaderStrip(ctx: CompileContext): string {
  const { primary, accent } = ctx.palette
  const heading = splitRight(identity(nameOnly(ctx), { on: primary }), renderLogo(ctx), 'middle')
  const band = table(`<tr>${filled(primary, heading, { padding: '14px 16px' })}</tr>`)
  // the photo sits beside the contact details only: wider blocks need the full width
  const below = `${besideHeadshot(ctx, identity(detailsOnly(ctx)))}${actions(ctx)}${tail(ctx)}`
  const pad = `${Math.max(ctx.state.spacing.blockGapPx, 10)}px 12px 0 12px`
  return wrapOuterSignature(ctx, `${band}${bar(accent, 4)}${table(`<tr>${cell(below, { padding: pad })}</tr>`)}`)
}

export function renderDualVisual(ctx: CompileContext): string {
  const head = renderHeadshot(ctx)
  const details = stack(identity(ctx), actions(ctx), rule(HAIRLINE, 10), gap(10), renderLogo(ctx))
  const photo = head
    ? cell(head, { 'vertical-align': 'middle', padding: '0 10px 0 0' }, `width="${ctx.state.headshot.sizePx + 8}" valign="middle"`)
    : ''
  const body = table(`<tr>${photo}${cell(details, { 'border-left': `2px solid ${ctx.palette.accent}`, padding: '0 0 0 18px' })}</tr>`)
  return wrapOuterSignature(ctx, `${body}${tail(ctx)}`)
}

export function renderPartnerShowcase(ctx: CompileContext): string {
  const { primary, accent } = ctx.palette
  const sideFile = ctx.brand.decorations?.sideAccent
  const sideImg = sideFile ? renderDecorationImg(ctx, sideFile, { width: 140, height: 140, alt: '' }) : ''
  const main = splitRight(besideHeadshot(ctx, identity(ctx)), renderLogo(ctx))
  const top = sideImg
    ? table(`<tr>${cell(sideImg, {}, 'width="140" valign="top"')}${cell(main, { padding: '0 0 0 12px' })}</tr>`)
    : main
  const closing = `${gap(10)}${twoToneBar(primary, accent, 8)}${renderPartnerStrip(ctx)}`
  return wrapOuterSignature(ctx, `${top}${actions(ctx)}${closing}${tail(ctx)}`)
}

export function renderCentred(ctx: CompileContext): string {
  const top = stack(
    centred(renderHeadshot(ctx, 'center')),
    centred(renderLogo(ctx)),
    gap(8),
    centred(shortBar(ctx.palette.accent, 56, 3, 'center')),
    gap(8),
    identity(ctx),
  )
  return wrapOuterSignature(ctx, `${top}${actions(ctx)}${tail(ctx)}`)
}

export function renderTopLine(ctx: CompileContext): string {
  const main = splitRight(besideHeadshot(ctx, identity(ctx)), renderLogo(ctx))
  return wrapOuterSignature(ctx, `${bar(ctx.palette.accent, 6)}${gap(12)}${main}${actions(ctx)}${tail(ctx)}`)
}

export function renderContactGrid(ctx: CompileContext): string {
  const logo = renderLogo(ctx)
  const name = identity(nameOnly(ctx))
  const header = logo
    ? table(
        `<tr>${cell(logo, { 'vertical-align': 'middle', padding: '0 16px 0 0' }, `width="${ctx.state.logoRender.maxWidthPx + 8}" valign="middle"`)}${cell(name, { 'vertical-align': 'middle', 'border-left': `3px solid ${ctx.palette.accent}`, padding: '0 0 0 16px' }, 'valign="middle"')}</tr>`,
      )
    : name
  const details = besideHeadshot(ctx, identity(detailsOnly(ctx)))
  return wrapOuterSignature(ctx, `${header}${rule(HAIRLINE, 10)}${gap(8)}${details}${actions(ctx)}${tail(ctx)}`)
}

export function renderMidnightCard(ctx: CompileContext): string {
  const { primary, accent } = ctx.palette
  const content = splitRight(besideHeadshot(ctx, identity(ctx, { on: primary })), renderLogo(ctx))
  const card = table(`<tr>${filled(primary, content, { padding: '18px 20px' })}</tr>`)
  return wrapOuterSignature(ctx, `${card}${bar(accent, 5)}${actions(ctx)}${tail(ctx)}`)
}

export function renderNameBadge(ctx: CompileContext): string {
  const { accent } = ctx.palette
  const badge = table(`<tr>${filled(accent, identity(nameOnly(ctx), { on: accent }), { padding: '10px 14px' })}</tr>`)
  const under = table(`<tr>${cell(stack(identity(detailsOnly(ctx)), actions(ctx)), { padding: '8px 0 0 14px' })}</tr>`)
  const visuals = stack(centred(renderHeadshot(ctx, 'center')), centred(renderLogo(ctx)))
  const body = table(
    `<tr>${cell(visuals, { padding: '0 14px 0 0' }, `width="${visualsWidth(ctx)}" valign="top"`)}${cell(stack(badge, under))}</tr>`,
  )
  return wrapOuterSignature(ctx, `${body}${tail(ctx)}`)
}

function initials(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean)
  const picked = words.length > 1 ? [words[0]!, words[words.length - 1]!] : words
  return picked.map((word) => [...word][0]!.toUpperCase()).join('')
}

export function renderMonogram(ctx: CompileContext): string {
  const { primary, accent } = ctx.palette
  const letters = initials(ctx.state.identity.fullName)
  // a photo, when there is one, takes the place of the initials
  const head = renderHeadshot(ctx)
  const tile = letters
    ? table(
        `<tr><td width="80" height="80" align="center" valign="middle" bgcolor="${primary}" style="${inlineStyle({
          'background-color': primary,
          width: '80px',
          height: '80px',
          'text-align': 'center',
          'vertical-align': 'middle',
          'font-family': ctx.fontFamily,
          'font-size': '28px',
          'font-weight': 'bold',
          'letter-spacing': '1px',
          color: readableTextOn(primary),
          'border-bottom': `5px solid ${accent}`,
        })}">${escapeHtml(letters)}</td></tr>`,
        'width="80"',
      )
    : ''
  const mark = head || tile
  const markWidth = head ? ctx.state.headshot.sizePx + 8 : 80
  const details = stack(identity(ctx), actions(ctx), gap(10), renderLogo(ctx))
  const body = mark
    ? table(`<tr>${cell(mark, { padding: '0 16px 0 0' }, `width="${markWidth}" valign="top"`)}${cell(details)}</tr>`)
    : details
  return wrapOuterSignature(ctx, `${body}${tail(ctx)}`)
}

export function renderEditorial(ctx: CompileContext): string {
  const { primary } = ctx.palette
  const main = splitRight(besideHeadshot(ctx, identity(ctx)), renderLogo(ctx), 'middle')
  const framed = table(
    `<tr>${cell(main, { 'border-top': `3px double ${primary}`, 'border-bottom': `1px solid ${primary}`, padding: '12px 0' })}</tr>`,
  )
  return wrapOuterSignature(ctx, `${framed}${actions(ctx)}${tail(ctx)}`)
}

export function renderMonoTech(ctx: CompileContext): string {
  const { primary, accent } = ctx.palette
  const dots = ['#ff5f57', '#febc2e', '#28c840']
    .map((colour) => `<span style="${inlineStyle({ color: colour, 'font-size': '14px' })}">&#9679;</span>`)
    .join('&nbsp;')
  const content = stack(splitRight(besideHeadshot(ctx, identity(ctx)), renderLogo(ctx)), actions(ctx))
  const frame = table(
    `<tr>${filled(primary, dots, { padding: '4px 12px', 'line-height': '16px' })}</tr><tr>${cell(content, { padding: '12px 14px', 'border-left': `3px solid ${accent}` })}</tr>`,
    `width="100%" style="border: 1px solid ${HAIRLINE}"`,
  )
  return wrapOuterSignature(ctx, `${frame}${tail(ctx)}`)
}

export function renderQuickReply(ctx: CompileContext): string {
  const logo = renderLogo(ctx)
  const details = besideHeadshot(ctx, identity(ctx))
  const body = logo
    ? table(
        `<tr>${cell(logo, { 'vertical-align': 'middle', padding: '0 12px 0 0' }, `width="${ctx.state.logoRender.maxWidthPx + 8}" valign="middle"`)}${cell(details, { 'vertical-align': 'middle', 'border-left': `2px solid ${ctx.palette.accent}`, padding: '0 0 0 12px' }, 'valign="middle"')}</tr>`,
      )
    : details
  return wrapOuterSignature(ctx, `${body}${actions(ctx)}${tail(ctx)}`)
}

export function renderProfileCard(ctx: CompileContext): string {
  const visuals = stack(centred(renderHeadshot(ctx, 'center')), gap(6), centred(renderLogo(ctx)))
  const side = filled(
    TINT,
    visuals,
    { padding: '16px 10px', 'border-bottom': `4px solid ${ctx.palette.accent}` },
    `width="${visualsWidth(ctx) + 4}" valign="top"`,
  )
  const body = table(`<tr>${side}${cell(stack(identity(ctx), actions(ctx)), { padding: '12px 0 12px 18px' })}</tr>`)
  return wrapOuterSignature(ctx, `${body}${tail(ctx)}`)
}

export function renderBoldType(ctx: CompileContext): string {
  const heading = stack(identity(nameOnly(ctx)), gap(6), shortBar(ctx.palette.accent, 72, 6, 'left'), gap(10))
  const details = splitRight(besideHeadshot(ctx, identity(detailsOnly(ctx))), renderLogo(ctx), 'bottom')
  return wrapOuterSignature(ctx, `${heading}${details}${actions(ctx)}${tail(ctx)}`)
}
