import type { IdentityFields, TemplateId } from '../types/signature'

/** Layouts built on the generic logo/body arrangement, where flow, alignment and divider apply. */
const FLOW_LAYOUTS: TemplateId[] = ['classic-split', 'compact-stacked', 'modern-minimal', 'accent-sidebar', 'dual-visual']

export const usesFlowLayout = (templateId: TemplateId) => FLOW_LAYOUTS.includes(templateId)

const WITHOUT_LOGO: TemplateId[] = ['headshot-affiliate', 'conference-hero']

export const showsLogo = (templateId: TemplateId) => !WITHOUT_LOGO.includes(templateId)

export const showsHeadshotControls = (templateId: TemplateId) =>
  templateId === 'dual-visual' || templateId === 'headshot-affiliate'

const HIDDEN_IDENTITY_FIELDS: Partial<Record<TemplateId, (keyof IdentityFields)[]>> = {
  'logo-promo-stack': ['department', 'tagline'],
}

/** Identity fields the chosen layout leaves out by design. */
export const hiddenIdentityFields = (templateId: TemplateId) => HIDDEN_IDENTITY_FIELDS[templateId] ?? []
