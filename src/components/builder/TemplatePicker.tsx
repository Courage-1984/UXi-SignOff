import { applyTemplateToState } from '../../config/defaults'
import { TEMPLATE_GROUPS, type TemplateCard } from '../../config/templateCatalog'
import type { SignatureFormState, TemplateId } from '../../types/signature'
import { BuilderSection } from './BuilderSection'
import { TemplatePreviewFrame } from './TemplatePreviewFrame'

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
      <div className="space-y-3">
        {TEMPLATE_GROUPS.map((group) => (
          <TemplateGrid key={group.title} legend={group.title} templates={group.templates} state={state} onPick={pick} />
        ))}
      </div>
      <p className="mt-3 text-xs leading-snug text-ctp-subtext0">
        Previews use placeholder copy and your current brand colours and logo. Your saved fields apply when you select a
        layout.
      </p>
    </BuilderSection>
  )
}