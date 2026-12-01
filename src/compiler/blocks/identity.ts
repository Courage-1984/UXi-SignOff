import { hiddenIdentityFields } from '../../config/templateCapabilities'
import type { IdentityFields } from '../../types/signature'
import type { CompileContext } from '../context'
import { identityStyleFor, type IdentityStyle } from '../identityStyles'
import { readableTextOn } from '../utils/colour'
import { escapeHtml, inlineStyle, presentationTable } from '../utils/html'
import { normalizeDisplayUrl, normalizeHref, normalizeTelHref, resolveDecorationUrl } from '../utils/urls'
import { renderCustomFieldRows } from './customFields'

export interface IdentityOptions extends Partial<IdentityStyle> {
  /** background colour the text sits on, when it is not the white page */
  on?: string
}

/** The same context with only some of the person's details, for layouts that place them apart. */
export function onlyIdentity(ctx: CompileContext, keys: (keyof IdentityFields)[], customFields = false): CompileContext {
  const identity = { ...ctx.state.identity }
  for (const key of Object.keys(identity) as (keyof IdentityFields)[]) if (!keys.includes(key)) identity[key] = ''
  return { ...ctx, state: { ...ctx.state, identity, customFields: customFields ? ctx.state.customFields : [] } }
}

const NAME_KEYS: (keyof IdentityFields)[] = ['fullName', 'jobTitle']
const DETAIL_KEYS: (keyof IdentityFields)[] = ['department', 'tagline', 'mobile', 'email', 'website', 'address']

export const nameOnly = (ctx: CompileContext) => onlyIdentity(ctx, NAME_KEYS)
export const detailsOnly = (ctx: CompileContext) => onlyIdentity(ctx, DETAIL_KEYS, true)

interface Colours {
  text: string
  muted: string
  name: string
  accent: string
}

function coloursFor(ctx: CompileContext, style: IdentityStyle, on?: string): Colours {
  const { palette } = ctx
  if (on) {
    const text = readableTextOn(on)
    return { text, muted: text === '#ffffff' ? '#e2e8f0' : '#333333', name: text, accent: text }
  }
  const name = style.nameColor === 'accent' ? palette.accent : style.nameColor === 'primary' ? palette.primary : palette.textPrimary
  return { text: palette.textPrimary, muted: palette.textMuted, name, accent: palette.accent }
}

export function renderIdentityBlock(ctx: CompileContext, options: IdentityOptions = {}): string {
  const { templateId, spacing } = ctx.state
  const { on, ...overrides } = options
  const style = { ...identityStyleFor(templateId), ...overrides }
  // Panel Split's details always sit on its coloured panel.
  const background = on ?? (templateId === 'panel-split' ? ctx.palette.primary : undefined)
  const colours = coloursFor(ctx, style, background)
  const { fontFamily } = ctx

  const identity = { ...ctx.state.identity }
  for (const key of hiddenIdentityFields(templateId)) identity[key] = ''

  const rowPad = spacing.density === 'tight' ? '1px 0' : spacing.density === 'relaxed' ? '4px 0' : '2px 0'
  const lineHeight = spacing.density === 'tight' ? '18px' : spacing.density === 'relaxed' ? '22px' : '20px'
  const textSize = `${style.textSize ?? 13}px`
  const align = style.align

  const row = (content: string, css: Record<string, string | number | undefined> = {}) =>
    `<tr><td${align ? ` align="${align}"` : ''} style="${inlineStyle({
      'font-family': fontFamily,
      'font-size': textSize,
      'line-height': lineHeight,
      color: colours.text,
      'text-align': align,
      ...css,
    })}">${content}</td></tr>`

  const span = (content: string, css: Record<string, string | number | undefined>) =>
    `<span style="${inlineStyle(css)}">${content}</span>`

  const link = (href: string, text: string, colour = colours.text) => {
    const css = inlineStyle({ color: colour, 'text-decoration': 'none' })
    return `<a href="${escapeHtml(href)}" style="${css}"><span style="${css}">${escapeHtml(text)}</span></a>`
  }

  const rows: string[] = []

  // ---- name and title ----
  const titleCss: Record<IdentityStyle['title'], Record<string, string | undefined>> = {
    plain: {},
    strong: { 'font-weight': 'bold' },
    caps: { 'font-size': '11px', 'text-transform': 'uppercase', 'letter-spacing': '1px', color: colours.muted },
    italic: { 'font-style': 'italic', color: colours.muted },
    accent: { 'font-weight': 'bold', color: colours.accent },
  }
  const nameCss = {
    'font-size': `${style.nameSize}px`,
    'font-weight': style.nameWeight ?? 'bold',
    color: colours.name,
    ...(style.nameCaps ? { 'text-transform': 'uppercase', 'letter-spacing': '1px' } : {}),
  }
  const nameLine = `${Math.max(22, Math.round(style.nameSize * 1.25))}px`
  const title = identity.jobTitle ? escapeHtml(identity.jobTitle) : ''

  const panelIcons = templateId === 'panel-split' ? ctx.brand.decorations?.contactIcons : undefined
  const withIcon = (file: string | undefined, content: string) => {
    if (!file) return content
    const src = resolveDecorationUrl(ctx.assetBaseUrl, ctx.brand.id, file)
    return `<img src="${escapeHtml(src)}" width="28" height="28" alt="" style="${inlineStyle({
      display: 'inline-block',
      border: '0',
      width: '28px',
      height: '28px',
      'vertical-align': 'middle',
      'margin-right': '8px',
    })}" />${content}`
  }

  if (style.oneLine && identity.fullName && title) {
    rows.push(
      row(`${span(escapeHtml(identity.fullName), nameCss)}${span('&nbsp;|&nbsp;', { color: colours.accent })}${span(title, titleCss[style.title])}`, {
        'line-height': nameLine,
      }),
    )
  } else {
    if (identity.fullName) {
      rows.push(row(escapeHtml(identity.fullName), { ...nameCss, 'line-height': nameLine, padding: '0 0 4px 0' }))
    }
    if (title) rows.push(row(withIcon(panelIcons?.role, title), titleCss[style.title]))
  }

  // ---- department and tagline ----
  const mutedCss = { 'font-size': '12px', color: colours.muted }
  const department = identity.department ? escapeHtml(identity.department) : ''
  const tagline = identity.tagline ? `<em>${escapeHtml(identity.tagline)}</em>` : ''
  if (style.orgInline) {
    const org = [department, tagline].filter(Boolean).join(' &middot; ')
    if (org) rows.push(row(org, mutedCss))
  } else {
    if (department) rows.push(row(department, mutedCss))
    if (tagline) rows.push(row(tagline, mutedCss))
  }

  // ---- contact details ----
  const website = identity.website ? normalizeDisplayUrl(identity.website) : ''
  const contacts = {
    mobile: identity.mobile ? link(normalizeTelHref(identity.mobile), identity.mobile) : '',
    email: identity.email ? link(`mailto:${identity.email}`, identity.email) : '',
    // Panel Split prints the website under its logo instead.
    website: website && templateId !== 'panel-split' ? link(normalizeHref(identity.website), website) : '',
  }
  const address = identity.address
    ? span(escapeHtml(identity.address), { color: colours.muted, 'text-decoration': 'none' })
    : ''
  const addressRow = () => {
    if (address) rows.push(row(address, { padding: rowPad }))
  }
  if (style.addressFirst) addressRow()

  const prefix = (label: string, content: string, css: Record<string, string>) =>
    content ? row(`${span(label, css)} ${content}`, { padding: rowPad }) : ''

  if (style.contacts === 'inline') {
    const parts = [contacts.mobile, contacts.email, contacts.website].filter(Boolean)
    const separator = span('&nbsp;&middot; ', { color: colours.accent, 'font-weight': 'bold' })
    if (parts.length) rows.push(row(parts.join(separator), { padding: rowPad }))
  } else if (style.contacts === 'letters') {
    const css = { color: colours.accent, 'font-weight': 'bold' }
    rows.push(prefix('w:', contacts.website, css), prefix('e:', contacts.email, css), prefix('m:', contacts.mobile, css))
  } else if (style.contacts === 'words') {
    const css = { color: colours.accent, 'font-size': '11px', 'font-weight': 'bold' }
    rows.push(prefix('tel', contacts.mobile, css), prefix('mail', contacts.email, css), prefix('web', contacts.website, css))
  } else if (style.contacts === 'grid') {
    const cells = (
      [
        ['Mobile', contacts.mobile],
        ['Email', contacts.email],
        ['Web', contacts.website],
        ['Office', style.addressFirst ? '' : address],
      ] as const
    ).filter(([, content]) => content)
    const cell = (entry: (typeof cells)[number] | undefined) =>
      `<td width="50%" valign="top" style="${inlineStyle({
        'font-family': fontFamily,
        'font-size': textSize,
        'line-height': lineHeight,
        color: colours.text,
        padding: '3px 12px 3px 0',
      })}">${entry ? `${span(entry[0], { color: colours.accent, 'font-size': '10px', 'font-weight': 'bold', 'text-transform': 'uppercase' })}<br />${entry[1]}` : '&nbsp;'}</td>`
    const pairs: string[] = []
    for (let i = 0; i < cells.length; i += 2) pairs.push(`<tr>${cell(cells[i])}${cell(cells[i + 1])}</tr>`)
    if (pairs.length) rows.push(`<tr><td>${presentationTable('width="100%"')}${pairs.join('')}</table></td></tr>`)
  } else {
    const labels = style.contacts === 'labelled'
    const line = (label: string, content: string) =>
      content ? row(`${labels ? `${label}: ` : ''}${content}`, { padding: rowPad }) : ''
    rows.push(
      line('Mobile', contacts.mobile ? withIcon(panelIcons?.phone, contacts.mobile) : ''),
      line('Email', contacts.email),
      line('Web', contacts.website),
    )
  }

  if (!style.addressFirst && style.contacts !== 'grid') addressRow()

  rows.push(
    renderCustomFieldRows(
      background ? { ...ctx, palette: { ...ctx.palette, textPrimary: colours.text, textMuted: colours.muted } } : ctx,
      align,
    ),
  )

  const filled = rows.filter(Boolean).join('')
  if (!filled) return ''
  const width = style.contacts === 'grid' || align ? 'width="100%"' : ''
  return `${presentationTable(width)}<tr><td>${presentationTable(width)}${filled}</table></td></tr></table>`
}
