/** How each template draws the person's name, title and contact details. */
import type { TemplateId } from '../types/signature'

/**
 * labelled: "Mobile: …" · letters: "m: …" · words: "tel …" · bare: values only
 * inline: everything on one line · grid: two columns
 */
export type ContactStyle = 'labelled' | 'letters' | 'words' | 'bare' | 'inline' | 'grid'

export interface IdentityStyle {
  contacts: ContactStyle
  nameSize: number
  nameColor?: 'primary' | 'accent'
  nameCaps?: boolean
  nameWeight?: 'normal' | 'bold'
  title: 'plain' | 'strong' | 'caps' | 'italic' | 'accent'
  /** name and title share a line, split by a bar */
  oneLine?: boolean
  /** department and tagline share a line */
  orgInline?: boolean
  align?: 'center'
  addressFirst?: boolean
  textSize?: number
}

const BASE: IdentityStyle = { contacts: 'labelled', nameSize: 17, title: 'strong' }

const STYLES: Record<TemplateId, Partial<IdentityStyle>> = {
  'classic-split': { nameSize: 18, nameColor: 'primary' },
  'compact-stacked': { contacts: 'inline', nameSize: 15, title: 'plain', oneLine: true, orgInline: true },
  'executive-card': { contacts: 'bare', nameSize: 21, nameColor: 'primary', nameWeight: 'normal', title: 'caps' },
  'modern-minimal': { contacts: 'inline', nameSize: 14, nameCaps: true, title: 'plain', textSize: 12 },
  'accent-sidebar': { contacts: 'bare', nameSize: 22, nameColor: 'primary', title: 'caps' },
  'header-strip': { contacts: 'labelled', nameSize: 20, title: 'plain' },
  'dual-visual': { contacts: 'bare', nameSize: 19, nameColor: 'primary', title: 'italic' },
  'panel-split': { contacts: 'bare', nameSize: 20, title: 'plain' },
  'headshot-affiliate': { contacts: 'letters', nameSize: 16, title: 'plain' },
  'logo-promo-stack': { contacts: 'labelled', nameSize: 18, nameColor: 'accent', title: 'plain', addressFirst: true },
  'conference-hero': { contacts: 'inline', nameSize: 18, nameColor: 'primary', title: 'strong', align: 'center', textSize: 12 },
  'partner-showcase': { contacts: 'words', nameSize: 18, nameColor: 'primary', title: 'plain' },
  centered: { contacts: 'inline', nameSize: 20, nameColor: 'primary', title: 'caps', align: 'center', textSize: 12, orgInline: true },
  'top-line': { contacts: 'words', nameSize: 18, title: 'accent' },
  'contact-grid': { contacts: 'grid', nameSize: 20, nameColor: 'primary', title: 'plain', textSize: 12 },
  'midnight-card': { contacts: 'letters', nameSize: 21, title: 'caps' },
  'name-badge': { contacts: 'labelled', nameSize: 18, title: 'plain', textSize: 12 },
  monogram: { contacts: 'bare', nameSize: 19, nameColor: 'primary', title: 'accent' },
  editorial: { contacts: 'inline', nameSize: 24, nameColor: 'primary', nameWeight: 'normal', title: 'italic', orgInline: true },
  'mono-tech': { contacts: 'words', nameSize: 16, nameColor: 'primary', title: 'plain', textSize: 12 },
  'quick-reply': { contacts: 'inline', nameSize: 14, nameColor: 'primary', title: 'plain', oneLine: true, textSize: 12 },
  'profile-card': { contacts: 'labelled', nameSize: 19, nameColor: 'primary', title: 'accent' },
  'bold-type': { contacts: 'bare', nameSize: 28, nameColor: 'primary', nameCaps: true, title: 'strong' },
}

export const identityStyleFor = (templateId: TemplateId): IdentityStyle => ({ ...BASE, ...STYLES[templateId] })
