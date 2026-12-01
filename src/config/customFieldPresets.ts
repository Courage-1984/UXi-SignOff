import type { CustomField, CustomFieldType } from '../types/signature'

export const MAX_CUSTOM_FIELDS = 40

let counter = 0
function id() {
  counter += 1
  return `cf-${Date.now()}-${counter}`
}

type Preset = Omit<CustomField, 'id'> & { button: string }

const preset = (label: string, type: CustomFieldType = 'text', value = '', button = label): Preset => ({
  button,
  label,
  type,
  value,
  visible: true,
  ...(type === 'url' ? { href: '' } : {}),
})

export const CUSTOM_FIELD_GROUPS: Array<{ title: string; presets: Preset[] }> = [
  {
    title: 'Contact',
    presets: [
      preset('Landline', 'phone'),
      preset('Direct line', 'phone'),
      preset('Office', 'phone'),
      preset('WhatsApp', 'phone'),
      preset('Extension'),
      preset('Alternative email', 'email', '', 'Alt. email'),
      preset('Postal address'),
    ],
  },
  {
    title: 'About you',
    presets: [
      preset('Pronouns'),
      preset('Qualifications'),
      preset('Languages'),
      preset('Working hours'),
      preset('Working days'),
    ],
  },
  {
    title: 'Organisation',
    presets: [
      preset('Branch'),
      preset('Campus'),
      preset('Membership'),
      preset('Reg. no.'),
      preset('VAT no.'),
    ],
  },
  {
    // link fields show the value as the link text; the address goes in the link URL box
    title: 'Links',
    presets: [
      preset('Book', 'url', 'Book a 15-min call'),
      preset('Meet', 'url', 'Join me on Teams', 'Teams meeting'),
      preset('Portfolio', 'url', 'View my portfolio'),
      preset('Brochure', 'url', 'Download our brochure'),
      preset('Feedback', 'url', 'Leave us a review', 'Review'),
    ],
  },
]

export const BLANK_FIELD: Preset = preset('', 'text', '', 'Blank field')

export function createPresetField({ button: _button, ...field }: Preset): CustomField {
  return { ...field, id: id() }
}
