import type { CompileContext } from './context'
import { escapeHtml, inlineStyle, presentationTable } from './utils/html'
import { resolveImageSrc } from './utils/urls'

const RADIUS = { circle: '50%', rounded: '12px', square: undefined } as const

export function renderHeadshot(ctx: CompileContext, align?: 'center'): string {
  const { headshot, identity } = ctx.state
  if (!headshot.enabled || !headshot.url.trim()) return ''

  const size = headshot.sizePx
  const src = resolveImageSrc(ctx.assetBaseUrl, headshot.url)
  if (!src) return ''

  const alt = headshot.alt.trim() || identity.fullName.trim() || 'Photo'

  const imgStyle = inlineStyle({
    display: 'block',
    border: '0',
    outline: 'none',
    width: `${size}px`,
    height: `${size}px`,
    'max-width': `${size}px`,
    'border-radius': RADIUS[headshot.shape],
    '-ms-interpolation-mode': 'bicubic',
  })
  const padding = align ? '0 0 8px 0' : '0 8px 0 0'
  return `${presentationTable(align ? `align="${align}"` : '')}<tr><td style="${inlineStyle({ padding })}">
    <img src="${escapeHtml(src)}" width="${size}" height="${size}" alt="${escapeHtml(alt)}" style="${imgStyle}" />
  </td></tr></table>`
}

/** Puts the headshot, when there is one, to the left of some content. */
export function besideHeadshot(ctx: CompileContext, content: string): string {
  const head = renderHeadshot(ctx)
  if (!head) return content
  return `${presentationTable('width="100%"')}<tr>
    <td width="${ctx.state.headshot.sizePx + 8}" valign="top" style="vertical-align:top;">${head}</td>
    <td valign="top" style="vertical-align:top;padding-left:4px;">${content}</td>
  </tr></table>`
}