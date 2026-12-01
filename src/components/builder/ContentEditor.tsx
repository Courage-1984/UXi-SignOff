import type { BrandConfig } from '../../types/brand'
import { CUSTOM_BANNER_ID, NO_BANNER_ID } from '../../config/defaults'
import { ALT_TEXT_HINT, MAX_CTA_BUTTONS } from '../../config/constants'
import { hiddenIdentityFields } from '../../config/templateCapabilities'
import { isBlockEnabled, withBlockEnabled } from '../../lib/blocks'
import type { SignatureFormState } from '../../types/signature'
import { BuilderSection } from './BuilderSection'

interface ContentEditorProps {
  brand: BrandConfig
  state: SignatureFormState
  onChange: (state: SignatureFormState) => void
}

const inputClass =
  'w-full rounded-md border border-ctp-surface1 bg-ctp-mantle px-3 py-2 text-sm text-ctp-text'

export function ContentEditor({ brand, state, onChange }: ContentEditorProps) {
  const setIdentity = (field: keyof SignatureFormState['identity'], value: string) => {
    onChange({ ...state, identity: { ...state.identity, [field]: value } })
  }

  const patchCta = (buttons: SignatureFormState['cta']['buttons']) =>
    onChange({ ...state, cta: { ...state.cta, buttons } })

  const bannerActive = state.banner.bannerId !== NO_BANNER_ID
  const hidden = hiddenIdentityFields(state.templateId)

  return (
    <div className="space-y-2">
      <BuilderSection sectionId="identity" title="Identity & contact" defaultOpen>
        {hidden.length > 0 && (
          <p className="mb-2 text-xs text-ctp-subtext0">This layout does not show: {hidden.join(', ')}.</p>
        )}
        <div className="grid gap-3 @sm:grid-cols-2">
          <Field label="Full name" value={state.identity.fullName} onChange={(v) => setIdentity('fullName', v)} />
          <Field label="Job title" value={state.identity.jobTitle} onChange={(v) => setIdentity('jobTitle', v)} />
          <Field label="Department" value={state.identity.department} onChange={(v) => setIdentity('department', v)} />
          <Field label="Mobile" value={state.identity.mobile} onChange={(v) => setIdentity('mobile', v)} />
          <Field label="Email" value={state.identity.email} onChange={(v) => setIdentity('email', v)} />
          <Field label="Website" value={state.identity.website} onChange={(v) => setIdentity('website', v)} />
          <Field label="Address" value={state.identity.address} onChange={(v) => setIdentity('address', v)} />
          <Field label="Tagline" value={state.identity.tagline} onChange={(v) => setIdentity('tagline', v)} />
        </div>
      </BuilderSection>

      <BuilderSection sectionId="cta" title="CTA buttons">
        <label className="mb-3 flex items-center gap-2 text-sm text-ctp-text">
          <input
            type="checkbox"
            checked={isBlockEnabled(state.blocks, 'cta')}
            onChange={(e) => onChange({ ...state, blocks: withBlockEnabled(state.blocks, 'cta', e.target.checked) })}
          />
          Show in signature
        </label>
        <div className="mb-3 grid gap-2 @sm:grid-cols-2">
          <label className="text-xs text-ctp-subtext0">
            Direction
            <select
              className={`${inputClass} mt-1`}
              value={state.cta.layout.direction}
              onChange={(e) =>
                onChange({
                  ...state,
                  cta: { ...state.cta, layout: { ...state.cta.layout, direction: e.target.value as 'row' | 'column' } },
                })
              }
            >
              <option value="row">Row</option>
              <option value="column">Column</option>
            </select>
          </label>
          <label className="text-xs text-ctp-subtext0">
            Align
            <select
              className={`${inputClass} mt-1`}
              value={state.cta.layout.align}
              onChange={(e) =>
                onChange({
                  ...state,
                  cta: { ...state.cta, layout: { ...state.cta.layout, align: e.target.value as 'left' | 'center' | 'right' } },
                })
              }
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </label>
        </div>
        {state.cta.buttons.map((btn, i) => (
          <div key={i} className="mb-3 rounded-lg border border-ctp-surface0 bg-ctp-mantle p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm text-ctp-text">
                <input
                  type="checkbox"
                  checked={btn.enabled}
                  onChange={(e) => {
                    const buttons = [...state.cta.buttons]
                    buttons[i] = { ...btn, enabled: e.target.checked }
                    patchCta(buttons)
                  }}
                />
                Enable button {i + 1}
              </label>
              {/* the first two belong to the templates; they can be switched off but not removed */}
              {i >= 2 && (
                <button
                  type="button"
                  className="text-xs text-ctp-red"
                  aria-label={`Remove button ${i + 1}`}
                  onClick={() => patchCta(state.cta.buttons.filter((_, other) => other !== i))}
                >
                  Remove
                </button>
              )}
            </div>
            <Field label="Label" value={btn.label} onChange={(v) => { const buttons = [...state.cta.buttons]; buttons[i] = { ...btn, label: v }; patchCta(buttons) }} />
            <Field label="URL" value={btn.url} onChange={(v) => { const buttons = [...state.cta.buttons]; buttons[i] = { ...btn, url: v }; patchCta(buttons) }} />
          </div>
        ))}
        <button
          type="button"
          disabled={state.cta.buttons.length >= MAX_CTA_BUTTONS}
          className="w-full rounded-lg border border-dashed border-ctp-surface1 px-3 py-2 text-sm font-medium text-ctp-text disabled:opacity-40"
          onClick={() =>
            onChange({
              ...state,
              blocks: withBlockEnabled(state.blocks, 'cta', true),
              cta: {
                ...state.cta,
                buttons: [
                  ...state.cta.buttons,
                  { label: 'New button', url: brand.defaults.website, enabled: true },
                ],
              },
            })
          }
        >
          + Add button
        </button>
        <p className="mt-1 text-xs text-ctp-subtext0">
          Up to {MAX_CTA_BUTTONS} buttons. In a row, they wrap onto a new line when they run out of space.
        </p>
      </BuilderSection>

      <BuilderSection sectionId="banner" title="Campaign banner">
        <label className="block">
          <span className="mb-1 block text-xs text-ctp-subtext0">Banner</span>
          <select
            className={inputClass}
            value={state.banner.bannerId}
            onChange={(e) => {
              const id = e.target.value
              const banner = brand.banners.find((b) => b.id === id)
              onChange({
                ...state,
                blocks: withBlockEnabled(state.blocks, 'banner', id !== NO_BANNER_ID),
                banner: {
                  ...state.banner,
                  bannerId: id,
                  url: id === NO_BANNER_ID ? '' : banner?.defaultUrl ?? state.banner.url,
                  // typed alt text describes one image, so it does not follow to another
                  imageAlt: id === state.banner.bannerId ? state.banner.imageAlt : '',
                },
              })
            }}
          >
            <option value={NO_BANNER_ID}>No banner</option>
            <option value={CUSTOM_BANNER_ID}>Custom image URL</option>
            {brand.banners.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        {bannerActive && (
          <>
            <Field
              label="Banner alt text"
              placeholder={brand.banners.find((b) => b.id === state.banner.bannerId)?.alt ?? 'Campaign banner'}
              value={state.banner.imageAlt}
              onChange={(v) => onChange({ ...state, banner: { ...state.banner, imageAlt: v } })}
            />
            <p className="mt-1 text-xs text-ctp-subtext0">{ALT_TEXT_HINT}</p>
            {state.banner.bannerId === CUSTOM_BANNER_ID && (
              <>
                <Field
                  label="Image URL (PNG, GIF, …)"
                  value={state.banner.customImageUrl}
                  onChange={(v) => onChange({ ...state, banner: { ...state.banner, customImageUrl: v } })}
                />
                <label className="mt-2 block text-xs text-ctp-subtext0">
                  Display width: {state.banner.customWidthPx}px
                  <input
                    type="range"
                    min={200}
                    max={600}
                    value={state.banner.customWidthPx}
                    onChange={(e) =>
                      onChange({
                        ...state,
                        banner: { ...state.banner, customWidthPx: Number(e.target.value) },
                      })
                    }
                    className="w-full"
                  />
                </label>
              </>
            )}
            <Field label="Destination URL" value={state.banner.url} onChange={(v) => onChange({ ...state, banner: { ...state.banner, url: v } })} />
            <label className="mt-2 flex items-center gap-2 text-sm text-ctp-text">
              <input
                type="checkbox"
                checked={state.banner.appendUtm}
                onChange={(e) => onChange({ ...state, banner: { ...state.banner, appendUtm: e.target.checked } })}
              />
              Append UTM parameters
            </label>
          </>
        )}
      </BuilderSection>
    </div>
  )
}

function Field({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string
  value: string
  placeholder?: string
  onChange: (v: string) => void
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-ctp-subtext0">{label}</span>
      <input className={inputClass} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}