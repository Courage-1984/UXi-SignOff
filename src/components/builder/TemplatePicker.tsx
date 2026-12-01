import { applyTemplateToState } from '../../config/defaults'
import type { SignatureFormState, TemplateId } from '../../types/signature'
import { BuilderSection } from './BuilderSection'
import { TemplatePreviewFrame } from './TemplatePreviewFrame'

type TemplateCard = { id: TemplateId; label: string; hint: string }

const LAYOUT_TEMPLATES: TemplateCard[] = [
  { id: 'classic-split', label: 'Classic Split', hint: 'Logo left, details right' },
  { id: 'compact-stacked', label: 'Compact Stacked', hint: 'Logo top, mobile-friendly' },
  { id: 'executive-card', label: 'Executive Card', hint: 'CTA row + banner' },
  { id: 'modern-minimal', label: 'Modern Minimal', hint: 'Typographic, compact' },
  { id: 'accent-sidebar', label: 'Accent Sidebar', hint: 'Bold left accent strip' },
  { id: 'header-strip', label: 'Header Strip', hint: 'Brand top band' },
  { id: 'dual-visual', label: 'Dual Visual', hint: 'Headshot + brand' },
  {
    id: 'panel-split',
    label: 'Panel Split',
    hint: 'Branded panel + logo column; optional decoration PNGs',
  },
  {
    id: 'headshot-affiliate',
    label: 'Headshot + Affiliate',
    hint: 'Photo, contacts, social, promo banner',
  },
  {
    id: 'logo-promo-stack',
    label: 'Logo + Promo Stack',
    hint: 'Logo beside identity; event banner below',
  },
  {
    id: 'conference-hero',
    label: 'Conference Hero',
    hint: 'Full-width hero image with contacts underneath',
  },
  {
    id: 'partner-showcase',
    label: 'Partner Showcase',
    hint: 'Side art, identity, partner strip footer',
  },
]

interface TemplatePickerProps {
  state: SignatureFormState
  onChange: (state: SignatureFormState) => void
}

function TemplateGrid({
  legend,
  templates,
  state,
  onPick,
}: {
  legend: string
  templates: TemplateCard[]
  state: SignatureFormState
  onPick: (id: TemplateId) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-medium uppercase tracking-wide text-ctp-subtext0">{legend}</legend>
      <div className="grid gap-2 @xs:grid-cols-2 @xl:grid-cols-3">
        {templates.map((t) => (
          <label
            key={t.id}
            className={`flex cursor-pointer flex-col overflow-hidden rounded-lg border text-left text-sm transition-colors ${
              state.templateId === t.id
                ? 'border-ctp-accent bg-ctp-surface0 ring-1 ring-ctp-accent'
                : 'border-ctp-surface0 hover:border-ctp-surface1'
            }`}
          >
            <input
              type="radio"
              name="template"
              value={t.id}
              checked={state.templateId === t.id}
              onChange={() => onPick(t.id)}
              className="sr-only"
            />
            <TemplatePreviewFrame
              templateId={t.id}
              label={t.label}
              brandContext={{
                brandId: state.brandId,
                logoId: state.logoId,
                paletteOverride: state.paletteOverride,
              }}
            />
            <div className="flex flex-1 flex-col p-2">
              <span className="block font-medium text-ctp-text">{t.label}</span>
              <span className="mt-0.5 block text-xs leading-snug text-ctp-subtext0">{t.hint}</span>
            </div>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function TemplatePicker({ state, onChange }: TemplatePickerProps) {
  const pick = (id: TemplateId) => onChange(applyTemplateToState(state, id))
  return (
    <BuilderSection sectionId="templates" title="Templates" defaultOpen>
      <TemplateGrid legend="Layout templates" templates={LAYOUT_TEMPLATES} state={state} onPick={pick} />
      <p className="mt-3 text-xs leading-snug text-ctp-subtext0">
        Previews use placeholder copy and your current brand colours and logo. Your saved fields apply when you select a
        layout.
      </p>
    </BuilderSection>
  )
}