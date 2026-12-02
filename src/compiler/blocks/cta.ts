import { STACKED_COLUMN_PX } from '../../config/constants'
import { isStacking, usesFlowLayout } from '../../config/templateCapabilities'
import type { CompileContext } from '../context'
import { escapeHtml, inlineStyle, presentationTable } from '../utils/html'
import { normalizeHref } from '../utils/urls'
import { spacerCell } from '../layout/spacer'

function renderButton(label: string, url: string, ctx: CompileContext): string {
  const href = normalizeHref(url)
  const linkStyle = inlineStyle({
    'font-family': ctx.fontFamily,
    'font-size': '13px',
    color: ctx.palette.buttonText,
    'text-decoration': 'none',
    display: 'inline-block',
  })
  return `<td bgcolor="${ctx.palette.buttonBg}" style="${inlineStyle({
    'background-color': ctx.palette.buttonBg,
    padding: '10px 16px',
  })}"><a href="${escapeHtml(href)}" style="${linkStyle}"><span style="${linkStyle}">${escapeHtml(label)}</span></a></td>`
}

function alignAttr(align: string): string {
  return align === 'center' ? 'center' : align === 'right' ? 'right' : 'left'
}

type Button = CompileContext['state']['cta']['buttons'][number]

/** Space a row of buttons has. Less beside a logo, and least in Panel Split's narrow column. */
function rowWidthFor(ctx: CompileContext): number {
  const { templateId, layout } = ctx.state
  if (templateId === 'panel-split') return 220
  if (isStacking(ctx.state))
    // inside Classic Split's narrow column, less the divider and its gap; elsewhere the buttons are
    // full width, and have to fit a phone along with the layout's own padding
    return STACKED_COLUMN_PX - (usesFlowLayout(templateId) ? ctx.state.spacing.columnGapPx + 4 : 24)
  if (['dual-visual', 'name-badge', 'monogram', 'profile-card'].includes(templateId)) return 360
  return usesFlowLayout(templateId) && layout.primaryFlow.startsWith('row') ? 380 : 540
}

/** Email tables do not wrap, so buttons are split into rows using an estimate of their widths. */
function intoRows(buttons: Button[], maxWidth: number): Button[][] {
  const rows: Button[][] = []
  let used = 0
  for (const button of buttons) {
    const width = Math.ceil(button.label.length * 7.5) + 32
    const row = rows[rows.length - 1]
    if (row && used + 8 + width <= maxWidth) {
      row.push(button)
      used += 8 + width
    } else {
      rows.push([button])
      used = width
    }
  }
  return rows
}

export function renderCtaBlock(ctx: CompileContext): string {
  const buttons = ctx.state.cta.buttons.filter((b) => b.enabled && b.label && b.url)
  if (!buttons.length) return ''

  const { direction, align } = ctx.state.cta.layout
  const padTop = ctx.state.spacing.blockGapPx

  if (direction === 'column') {
    const rows = buttons.map((b) => `<tr>${renderButton(b.label, b.url, ctx)}</tr>`).join('')
    return `${presentationTable('width="100%"')}<tr><td align="${alignAttr(align)}" style="${inlineStyle({ padding: `${padTop}px 0 0 0` })}">
      ${presentationTable('align="' + alignAttr(align) + '"')}${rows}</table>
    </td></tr></table>`
  }

  return intoRows(buttons, rowWidthFor(ctx))
    .map((row, rowIndex) => {
      const cells = row.map((b, i) => `${i > 0 ? spacerCell(8) : ''}${renderButton(b.label, b.url, ctx)}`).join('')
      const top = rowIndex === 0 ? padTop : 8
      return `${presentationTable('width="100%"')}<tr><td align="${alignAttr(align)}" style="${inlineStyle({ padding: `${top}px 0 0 0` })}">
    ${presentationTable('align="' + alignAttr(align) + '"')}<tr>${cells}</tr></table>
  </td></tr></table>`
    })
    .join('')
}