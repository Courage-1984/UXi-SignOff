/** What the template picker shows, grouped so that a long list stays easy to scan. */
import type { TemplateId } from '../types/signature'

export type TemplateCard = { id: TemplateId; label: string; hint: string }

export const TEMPLATE_GROUPS: Array<{ title: string; templates: TemplateCard[] }> = [
  {
    title: 'Classic & clean',
    templates: [
      { id: 'classic-split', label: 'Classic Split', hint: 'Logo left, accent divider, details right' },
      { id: 'compact-stacked', label: 'Compact Stacked', hint: 'Logo on top, tight one-line details' },
      { id: 'modern-minimal', label: 'Modern Minimal', hint: 'Spaced capitals, logo underneath' },
      { id: 'centered', label: 'Centred', hint: 'Everything on a centre line' },
      { id: 'top-line', label: 'Top Line', hint: 'Accent bar on top, logo to the right' },
      { id: 'contact-grid', label: 'Contact Grid', hint: 'Logo header, details in two columns' },
      { id: 'quick-reply', label: 'Quick Reply', hint: 'Tiny sign-off for replies' },
    ],
  },
  {
    title: 'Cards & colour',
    templates: [
      { id: 'executive-card', label: 'Executive Card', hint: 'Serif, bordered card, tinted footer' },
      { id: 'header-strip', label: 'Header Strip', hint: 'Name on a brand colour band' },
      { id: 'accent-sidebar', label: 'Accent Sidebar', hint: 'Solid two-colour edge' },
      { id: 'midnight-card', label: 'Midnight Card', hint: 'Details on your primary colour' },
      { id: 'name-badge', label: 'Name Badge', hint: 'Name in an accent block' },
      { id: 'panel-split', label: 'Panel Split', hint: 'Colour panel beside the logo' },
    ],
  },
  {
    title: 'Character',
    templates: [
      { id: 'bold-type', label: 'Bold Type', hint: 'Oversized name and a short bar' },
      { id: 'editorial', label: 'Editorial', hint: 'Magazine serif between rules' },
      { id: 'monogram', label: 'Monogram', hint: 'Your initials as a colour tile' },
      { id: 'mono-tech', label: 'Developer', hint: 'Code-window frame, monospace' },
    ],
  },
  {
    title: 'With a photo',
    templates: [
      { id: 'dual-visual', label: 'Dual Visual', hint: 'Large photo, logo below details' },
      { id: 'profile-card', label: 'Profile Card', hint: 'Photo and logo on a tinted side' },
      { id: 'headshot-affiliate', label: 'Headshot + Affiliate', hint: 'Photo, w/e/m contacts, banner' },
    ],
  },
  {
    title: 'Campaigns & events',
    templates: [
      { id: 'logo-promo-stack', label: 'Logo + Promo Stack', hint: 'Logo beside details, promo below' },
      { id: 'conference-hero', label: 'Conference Hero', hint: 'Hero image, centred details' },
      { id: 'partner-showcase', label: 'Partner Showcase', hint: 'Two-colour closing bar, partner strip' },
    ],
  },
]
