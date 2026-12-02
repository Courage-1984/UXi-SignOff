import { encodePath } from '../../compiler/utils/urls'
import { ALT_TEXT_HINT, PLACEHOLDER_HEADSHOT } from '../../config/constants'
import type { BrandConfig } from '../../types/brand'
import type { HeadshotFields, HeadshotShape, SignatureFormState } from '../../types/signature'

const inputClass = 'mt-1 w-full rounded-md border border-ctp-surface1 bg-ctp-mantle px-2 py-1 text-sm text-ctp-text'

interface Props {
  brand: BrandConfig
  state: SignatureFormState
  onChange: (state: SignatureFormState) => void
}

export function HeadshotControls({ brand, state, onChange }: Props) {
  const { headshot } = state
  const set = (partial: Partial<HeadshotFields>) => onChange({ ...state, headshot: { ...headshot, ...partial } })
  const photos = brand.photos ?? []
  const photoPath = (file: string) => `/assets/brands/${brand.id}/${encodePath(file)}`

  return (
    <fieldset className="space-y-2 border-t border-ctp-surface0 pt-2">
      <legend className="sr-only">Headshot</legend>
      <p aria-hidden className="text-xs font-medium uppercase tracking-wide text-ctp-subtext0">Headshot</p>
      <label className="flex items-center gap-2 text-sm text-ctp-text">
        <input type="checkbox" checked={headshot.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
        Show headshot
      </label>
      <label className="block text-xs text-ctp-subtext0">
        Headshot image URL
        <input
          className={inputClass}
          placeholder="https://…/your-photo.jpg"
          value={headshot.url}
          // typing the first real address means the photo is wanted
          onChange={(e) => {
            const first = !headshot.url || headshot.url === PLACEHOLDER_HEADSHOT
            set({ url: e.target.value, enabled: headshot.enabled || (first && !!e.target.value) })
          }}
        />
      </label>
      <p className="text-xs text-ctp-subtext0">
        Use a square photo at a public https:// address (or a path under /assets/…). About 320×320px keeps it sharp.
      </p>
      {photos.length > 0 && (
        <label className="block text-xs text-ctp-subtext0">
          {brand.name} photos
          <select
            className={inputClass}
            value={photos.find((p) => photoPath(p.file) === headshot.url)?.file ?? ''}
            onChange={(e) => {
              const photo = photos.find((p) => p.file === e.target.value)
              if (photo) set({ url: photoPath(photo.file), enabled: true, alt: headshot.alt || photo.alt })
            }}
          >
            <option value="">Choose a photo…</option>
            {photos.map((p) => (
              <option key={p.id} value={p.file}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block text-xs text-ctp-subtext0">
        Headshot alt text
        <input
          className={inputClass}
          placeholder={state.identity.fullName || 'Photo'}
          value={headshot.alt}
          onChange={(e) => set({ alt: e.target.value })}
        />
      </label>
      <p className="text-xs text-ctp-subtext0">{ALT_TEXT_HINT}</p>
      <label className="block text-xs text-ctp-subtext0">
        Headshot size: {headshot.sizePx}px
        <input
          type="range"
          min={48}
          max={140}
          value={headshot.sizePx}
          className="w-full"
          onChange={(e) => set({ sizePx: Number(e.target.value) })}
        />
      </label>
      <label className="block text-xs text-ctp-subtext0">
        Headshot shape
        <select className={inputClass} value={headshot.shape} onChange={(e) => set({ shape: e.target.value as HeadshotShape })}>
          <option value="circle">Circle</option>
          <option value="rounded">Rounded corners</option>
          <option value="square">Square</option>
        </select>
      </label>
      <p className="text-xs text-ctp-subtext0">
        Classic Outlook for Windows ignores rounded shapes and shows a square. For a circle everywhere, use a photo that is
        already cut to a circle.
      </p>
    </fieldset>
  )
}
