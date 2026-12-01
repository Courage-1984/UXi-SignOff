import type { BrandConfig } from '../../types/brand'
import type { SignatureFormState } from '../../types/signature'
import { logoSizeFor } from '../../config/applyTemplatePreset'
import { ALT_TEXT_HINT } from '../../config/constants'
import { showsHeadshotControls, showsLogo } from '../../config/templateCapabilities'
import { BuilderSection } from './BuilderSection'

interface Props {
  brand: BrandConfig
  state: SignatureFormState
  onChange: (state: SignatureFormState) => void
}

export function LogoControls({ brand, state, onChange }: Props) {
  const logo = brand.logos.find((l) => l.id === state.logoId) ?? brand.logos[0]
  return (
    <BuilderSection sectionId="logo-headshot" title="Logo & headshot">
      <div className="space-y-2">
        {!showsLogo(state.templateId) && (
          <p className="text-xs text-ctp-subtext0">
            This template does not show a logo. Choose another template to set the logo and its alt text.
          </p>
        )}
        {showsLogo(state.templateId) && (
          <>
        <label className="block text-xs text-ctp-subtext0">
          Logo asset
          <select
            className="mt-1 w-full rounded-md border border-ctp-surface1 bg-ctp-mantle px-2 py-1 text-sm"
            value={state.logoId}
            onChange={(e) =>
              onChange({
                ...state,
                logoId: e.target.value,
                logoRender: { ...state.logoRender, ...logoSizeFor(brand, e.target.value, state.templateId) },
              })
            }
          >
            {brand.logos.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs text-ctp-subtext0">
          Logo alt text
          <input
            className="mt-1 w-full rounded-md border border-ctp-surface1 bg-ctp-mantle px-2 py-1 text-sm"
            placeholder={logo?.alt ?? brand.name}
            value={state.logoRender.altOverride}
            onChange={(e) =>
              onChange({ ...state, logoRender: { ...state.logoRender, altOverride: e.target.value } })
            }
          />
        </label>
        <p className="text-xs text-ctp-subtext0">{ALT_TEXT_HINT}</p>
        <label className="block text-xs text-ctp-subtext0">
          Custom logo URL (PNG, GIF, …)
          <input
            className="mt-1 w-full rounded-md border border-ctp-surface1 bg-ctp-mantle px-2 py-1 text-sm"
            placeholder="Leave empty to use brand asset"
            value={state.logoRender.customImageUrl}
            onChange={(e) =>
              onChange({ ...state, logoRender: { ...state.logoRender, customImageUrl: e.target.value } })
            }
          />
        </label>
        <label className="block text-xs text-ctp-subtext0">
          Max width: {state.logoRender.maxWidthPx}px
          <input
            type="range"
            min={60}
            max={240}
            value={state.logoRender.maxWidthPx}
            onChange={(e) =>
              onChange({
                ...state,
                logoRender: { ...state.logoRender, maxWidthPx: Number(e.target.value) },
              })
            }
            className="w-full"
          />
        </label>
        <label className="block text-xs text-ctp-subtext0">
          Max height: {state.logoRender.maxHeightPx}px
          <input
            type="range"
            min={30}
            max={160}
            value={state.logoRender.maxHeightPx}
            disabled={Boolean(state.logoRender.customImageUrl.trim())}
            onChange={(e) =>
              onChange({
                ...state,
                logoRender: { ...state.logoRender, maxHeightPx: Number(e.target.value) },
              })
            }
            className="w-full disabled:opacity-40"
          />
        </label>
        <p className="text-xs text-ctp-subtext0">
          A brand logo keeps its shape and fits inside both limits. A custom URL uses the width only.
        </p>
        <label className="block text-xs text-ctp-subtext0">
          Dark mode backing
          <select
            className="mt-1 w-full rounded-md border border-ctp-surface1 bg-ctp-mantle px-2 py-1 text-sm"
            value={state.logoRender.backingMode}
            onChange={(e) =>
              onChange({
                ...state,
                logoRender: {
                  ...state.logoRender,
                  backingMode: e.target.value as SignatureFormState['logoRender']['backingMode'],
                },
              })
            }
          >
            <option value="brand-default">Brand default</option>
            <option value="none">None</option>
            <option value="white-card">White card</option>
            <option value="rounded-box">Rounded box</option>
          </select>
        </label>
        {logo && !state.logoRender.customImageUrl.trim() && (
          <p className="text-xs text-ctp-subtext0">
            Source image: {logo.naturalWidth}×{logo.naturalHeight}px.
          </p>
        )}
          </>
        )}
        {showsHeadshotControls(state.templateId) && (
          <>
            <label className="flex items-center gap-2 text-sm text-ctp-text">
              <input
                type="checkbox"
                checked={state.headshot.enabled}
                onChange={(e) => onChange({ ...state, headshot: { ...state.headshot, enabled: e.target.checked } })}
              />
              Show headshot
            </label>
            <input
              className="w-full rounded-md border border-ctp-surface1 bg-ctp-mantle px-2 py-1 text-sm"
              aria-label="Headshot image URL"
              placeholder="/assets/qa/headshot-square.png"
              value={state.headshot.url}
              onChange={(e) => onChange({ ...state, headshot: { ...state.headshot, url: e.target.value } })}
            />
            <label className="block text-xs text-ctp-subtext0">
              Headshot alt text
              <input
                className="mt-1 w-full rounded-md border border-ctp-surface1 bg-ctp-mantle px-2 py-1 text-sm"
                placeholder={state.identity.fullName || 'Photo'}
                value={state.headshot.alt}
                onChange={(e) => onChange({ ...state, headshot: { ...state.headshot, alt: e.target.value } })}
              />
            </label>
            <p className="text-xs text-ctp-subtext0">{ALT_TEXT_HINT}</p>
            <p className="mt-1 text-xs text-ctp-subtext0">Use path under /assets/… or https://…. GIFs supported.</p>
          </>
        )}
      </div>
    </BuilderSection>
  )
}