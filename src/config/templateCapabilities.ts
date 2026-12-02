import type { IdentityFields, SignatureFormState, TemplateId } from '../types/signature'

/** Layouts built on the generic logo/body arrangement, where flow, alignment and divider apply. */
const FLOW_LAYOUTS: TemplateId[] = ['classic-split', 'compact-stacked', 'modern-minimal']

export const usesFlowLayout = (templateId: TemplateId) => FLOW_LAYOUTS.includes(templateId)

/** Layouts on trial with columns that stack on narrow screens. */
const STACKABLE_LAYOUTS: TemplateId[] = ['classic-split', 'logo-promo-stack', 'headshot-affiliate']

const supportsStacking = (templateId: TemplateId) => STACKABLE_LAYOUTS.includes(templateId)

/** Where the person chooses the flow, stacking needs the logo on the left: column flows are stacked
 *  already, and with the logo on the right the divider would be left stranded once stacked. */
export const canStack = ({ templateId, layout }: SignatureFormState) =>
  supportsStacking(templateId) && (!usesFlowLayout(templateId) || layout.primaryFlow === 'row')

/** Whether this signature is built with stacking columns. */
export const isStacking = (state: SignatureFormState) => canStack(state) && state.layout.stackOnNarrow === true

const WITHOUT_LOGO: TemplateId[] = ['headshot-affiliate', 'conference-hero']

export const showsLogo = (templateId: TemplateId) => !WITHOUT_LOGO.includes(templateId)

const HIDDEN_IDENTITY_FIELDS: Partial<Record<TemplateId, (keyof IdentityFields)[]>> = {
  'logo-promo-stack': ['department', 'tagline'],
  'quick-reply': ['department', 'tagline', 'address'],
}

/** Identity fields the chosen layout leaves out by design. */
export const hiddenIdentityFields = (templateId: TemplateId) => HIDDEN_IDENTITY_FIELDS[templateId] ?? []
