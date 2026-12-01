import { canStack, isStacking, usesFlowLayout } from '../../config/templateCapabilities'
import type { SignatureFormState, SpacingSettings, TextDensity } from '../../types/signature'
import { BuilderSection } from './BuilderSection'

const inputClass =
  'w-full rounded-md border border-ctp-surface1 bg-ctp-mantle px-3 py-2 text-sm text-ctp-text'

interface Props {
  state: SignatureFormState
  onChange: (state: SignatureFormState) => void
}

export function LayoutSpacingPanel({ state, onChange }: Props) {
  const { spacing, layout } = state
  const flowLayout = usesFlowLayout(state.templateId)
  const rowFlow = flowLayout && layout.primaryFlow.startsWith('row')
  const stacking = isStacking(state)

  const setSpacing = (partial: Partial<SpacingSettings>) =>
    onChange({ ...state, spacing: { ...spacing, ...partial, divider: { ...spacing.divider, ...partial.divider } } })

  const setDivider = (partial: Partial<SpacingSettings['divider']>) =>
    setSpacing({ divider: { ...spacing.divider, ...partial } })

  const preset = (density: TextDensity, blockGap: number) =>
    onChange({ ...state, spacing: { ...spacing, density, blockGapPx: blockGap } })

  return (
    <BuilderSection sectionId="layout" title="Layout & spacing" defaultOpen>
      <div className="space-y-3">
        {!flowLayout && (
          <p className="text-xs text-ctp-subtext0">
            This template has a fixed arrangement, so flow, alignment and divider settings do not apply.
          </p>
        )}
        {flowLayout && (
          <label className="block text-xs text-ctp-subtext0">
            Flow direction
            <select
              className={`${inputClass} mt-1`}
              value={layout.primaryFlow}
              onChange={(e) =>
                onChange({
                  ...state,
                  layout: { ...layout, primaryFlow: e.target.value as SignatureFormState['layout']['primaryFlow'] },
                })
              }
            >
              <option value="row">Row — logo left</option>
              <option value="row-reverse">Row reverse — logo right</option>
              <option value="column">Column — logo top</option>
              <option value="column-reverse">Column reverse — logo bottom</option>
            </select>
          </label>
        )}
        {canStack(state) && (
          <div>
            <label className="flex items-center gap-2 text-sm text-ctp-text">
              <input
                type="checkbox"
                checked={stacking}
                aria-describedby="stacking-hint"
                onChange={(e) => onChange({ ...state, layout: { ...layout, stackOnNarrow: e.target.checked } })}
              />
              Stack on narrow screens (trial)
            </label>
            <p id="stacking-hint" className="mt-1 text-xs text-ctp-subtext0">
              Logo and details sit side by side when there is room, and stack when there is not. Choose the Mobile
              preview to see it. Not yet tested in email apps, so send yourself a test before relying on it.
            </p>
          </div>
        )}
        {rowFlow && !stacking && (
          <label className="block text-xs text-ctp-subtext0">
            Vertical align
            <select
              className={`${inputClass} mt-1`}
              value={layout.blockAlign}
              onChange={(e) =>
                onChange({
                  ...state,
                  layout: { ...layout, blockAlign: e.target.value as SignatureFormState['layout']['blockAlign'] },
                })
              }
            >
              <option value="top">Top</option>
              <option value="middle">Middle</option>
              <option value="bottom">Bottom</option>
            </select>
          </label>
        )}
        <DensityPresets preset={preset} density={spacing.density} />
        <Slider label="Outer padding (px)" value={spacing.outerPaddingPx} max={24} onChange={(v) => setSpacing({ outerPaddingPx: v })} />
        {rowFlow && (
          <Slider label="Column gap (px)" value={spacing.columnGapPx} max={32} onChange={(v) => setSpacing({ columnGapPx: v })} />
        )}
        <Slider label="Block gap (px)" value={spacing.blockGapPx} max={24} onChange={(v) => setSpacing({ blockGapPx: v })} />
        {flowLayout && (
          <label className="flex items-center gap-2 text-sm text-ctp-text">
            <input
              type="checkbox"
              checked={spacing.divider.visible}
              // a zero-width divider would make the checkbox appear to do nothing
              onChange={(e) => setDivider({ visible: e.target.checked, thicknessPx: spacing.divider.thicknessPx || 2 })}
            />
            Show divider between logo and details
          </label>
        )}
        {flowLayout && spacing.divider.visible && (
          <>
            <Slider label="Divider thickness" value={spacing.divider.thicknessPx} min={1} max={4} onChange={(v) => setDivider({ thicknessPx: v })} />
            <label className="block text-xs text-ctp-subtext0">
              Divider style
              <select
                className={`${inputClass} mt-1`}
                value={spacing.divider.style}
                onChange={(e) => setDivider({ style: e.target.value as SpacingSettings['divider']['style'] })}
              >
                <option value="solid">Solid</option>
                <option value="dashed">Dashed</option>
                <option value="dotted">Dotted</option>
              </select>
            </label>
          </>
        )}
      </div>
    </BuilderSection>
  )
}

function Slider({
  label,
  value,
  min = 0,
  max,
  onChange,
}: {
  label: string
  value: number
  min?: number
  max: number
  onChange: (v: number) => void
}) {
  return (
    <label className="block text-xs text-ctp-subtext0">
      {label}: {value}
      <input type="range" min={min} max={max} value={value} className="mt-1 w-full" onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

function DensityPresets({ preset, density }: { preset: (d: TextDensity, g: number) => void; density: TextDensity }) {
  return (
    <div className="flex flex-wrap gap-2">
      {[
        { id: 'compact' as const, d: 'tight' as TextDensity, g: 4 },
        { id: 'balanced' as const, d: 'normal' as TextDensity, g: 8 },
        { id: 'airy' as const, d: 'relaxed' as TextDensity, g: 12 },
      ].map((p) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={density === p.d}
          className={`rounded-md border bg-ctp-mantle px-2 py-1 text-xs capitalize text-ctp-text ${
            density === p.d ? 'border-ctp-accent ring-1 ring-ctp-accent' : 'border-ctp-surface1'
          }`}
          onClick={() => preset(p.d, p.g)}
        >
          {p.id}
        </button>
      ))}
    </div>
  )
}
