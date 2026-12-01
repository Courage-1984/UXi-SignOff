import type { ReactNode } from 'react'
import {
  BLANK_FIELD,
  CUSTOM_FIELD_GROUPS,
  MAX_CUSTOM_FIELDS,
  createPresetField,
} from '../../config/customFieldPresets'
import type { CustomField, SignatureFormState } from '../../types/signature'
import { BuilderSection } from './BuilderSection'

const inputClass =
  'w-full rounded-md border border-ctp-surface1 bg-ctp-mantle px-3 py-2 text-sm text-ctp-text'

interface Props {
  state: SignatureFormState
  onChange: (state: SignatureFormState) => void
}

export function CustomFieldsEditor({ state, onChange }: Props) {
  const fields = state.customFields

  const full = fields.length >= MAX_CUSTOM_FIELDS

  const addButton = (p: typeof BLANK_FIELD) => (
    <button
      key={p.button}
      type="button"
      disabled={full}
      className="rounded border border-ctp-surface1 px-2 py-1 text-xs text-ctp-text disabled:opacity-40"
      onClick={() => onChange({ ...state, customFields: [...fields, createPresetField(p)] })}
    >
      + {p.button}
    </button>
  )

  const update = (id: string, patch: Partial<CustomField>) => {
    onChange({
      ...state,
      customFields: fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    })
  }

  const remove = (id: string) => onChange({ ...state, customFields: fields.filter((f) => f.id !== id) })

  const move = (id: string, dir: -1 | 1) => {
    const idx = fields.findIndex((f) => f.id === id)
    const next = idx + dir
    if (next < 0 || next >= fields.length) return
    const copy = [...fields]
    ;[copy[idx], copy[next]] = [copy[next]!, copy[idx]!]
    onChange({ ...state, customFields: copy })
  }

  return (
    <BuilderSection sectionId="custom-fields" title="Custom fields">
      <div className="space-y-2">
        {CUSTOM_FIELD_GROUPS.map((group) => (
          <div key={group.title} role="group" aria-label={group.title}>
            <p className="mb-1 text-[11px] uppercase tracking-wide text-ctp-subtext0">{group.title}</p>
            <div className="flex flex-wrap gap-1">{group.presets.map(addButton)}</div>
          </div>
        ))}
        <div>{addButton(BLANK_FIELD)}</div>
        <p className="text-xs text-ctp-subtext0">A field appears in the signature once it has a value.</p>
        {fields.map((f) => (
          <div key={f.id} className="rounded border border-ctp-surface0 p-2">
            <FieldRow>
              <button type="button" aria-label="Move field up" disabled={f === fields[0]} className="px-1 text-xs disabled:opacity-30" onClick={() => move(f.id, -1)}>
                ↑
              </button>
              <button type="button" aria-label="Move field down" disabled={f === fields[fields.length - 1]} className="px-1 text-xs disabled:opacity-30" onClick={() => move(f.id, 1)}>
                ↓
              </button>
              <label className="flex items-center gap-1 text-xs text-ctp-text">
                <input type="checkbox" checked={f.visible} onChange={(e) => update(f.id, { visible: e.target.checked })} />
                Show
              </label>
              <button type="button" className="ml-auto text-xs text-ctp-red" onClick={() => remove(f.id)}>
                Remove
              </button>
            </FieldRow>
            <input className={`${inputClass} mt-1`} placeholder="Label" aria-label="Field label" value={f.label} onChange={(e) => update(f.id, { label: e.target.value })} />
            <input className={`${inputClass} mt-1`} placeholder="Value" aria-label="Field value" value={f.value} onChange={(e) => update(f.id, { value: e.target.value })} />
            <select className={`${inputClass} mt-1`} aria-label="Field type" value={f.type} onChange={(e) => update(f.id, { type: e.target.value as CustomField['type'] })}>
              <option value="text">Text</option>
              <option value="url">URL</option>
              <option value="phone">Phone</option>
              <option value="email">Email</option>
            </select>
            {f.type === 'url' && (
              <input className={`${inputClass} mt-1`} placeholder="Link URL, e.g. https://…" aria-label="Field link URL" value={f.href ?? ''} onChange={(e) => update(f.id, { href: e.target.value })} />
            )}
          </div>
        ))}
      </div>
    </BuilderSection>
  )
}

function FieldRow({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-2">{children}</div>
}