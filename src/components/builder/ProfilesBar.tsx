import { useState } from 'react'
import { deleteProfile, exportProfilesJson, importProfilesFromJson, listProfiles, saveProfile } from '../../lib/profiles'
import type { SignatureFormState } from '../../types/signature'
import { BuilderSection } from './BuilderSection'

interface Props {
  state: SignatureFormState
  onLoad: (state: SignatureFormState) => void
  showToast: (message: string) => void
}

export function ProfilesBar({ state, onLoad, showToast }: Props) {
  const [name, setName] = useState('')
  const [profiles, setProfiles] = useState(listProfiles)
  const refresh = () => setProfiles(listProfiles())

  const save = () => {
    if (!name.trim()) {
      showToast('Give the profile a name first.')
      return
    }
    if (!saveProfile(name.trim(), state)) {
      showToast('Could not save: browser storage is full or blocked.')
      return
    }
    setName('')
    refresh()
    showToast('Profile saved')
  }

  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([exportProfilesJson()], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'uxi-signoff-profiles.json'
    anchor.click()
    URL.revokeObjectURL(url)
    showToast('Profiles JSON downloaded')
  }

  const importFile = async (file: File) => {
    const result = importProfilesFromJson(await file.text())
    refresh()
    if (!result) {
      showToast('Import failed: not a profiles file, or browser storage is full.')
      return
    }
    const notes = [`Imported ${result.added}`]
    if (result.duplicates) notes.push(`${result.duplicates} already saved`)
    if (result.invalid) notes.push(`${result.invalid} could not be read`)
    showToast(`${notes.join(', ')}.`)
  }

  return (
    <BuilderSection sectionId="profiles" title="Saved profiles">
      <div className="text-sm">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <input
            className="min-w-0 flex-1 rounded border border-ctp-surface1 bg-ctp-base px-2 py-1"
            value={name}
            placeholder="Profile name"
            aria-label="Profile name"
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" className="rounded bg-ctp-accent px-2 py-1 text-white">
            Save
          </button>
        </form>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="rounded border border-ctp-surface1 px-2 py-1 text-xs" onClick={exportFile}>
            Export JSON
          </button>
          <label className="cursor-pointer rounded border border-ctp-surface1 px-2 py-1 text-xs focus-within:ring-2 focus-within:ring-ctp-accent">
            Import JSON
            <input
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = '' // so the same file can be chosen again
                if (file) void importFile(file)
              }}
            />
          </label>
        </div>
        <ul className="mt-2 space-y-1">
          {profiles.map((p) => (
            <li key={p.id} className="flex gap-2">
              <button
                type="button"
                className="text-ctp-accent"
                onClick={() => {
                  onLoad(p.state)
                  showToast(`Loaded “${p.name}”. Undo to go back.`)
                }}
              >
                {p.name}
              </button>
              <button
                type="button"
                className="text-xs text-ctp-red"
                aria-label={`Delete profile ${p.name}`}
                onClick={() => {
                  if (!window.confirm(`Delete the profile “${p.name}”?`)) return
                  deleteProfile(p.id)
                  refresh()
                }}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>
    </BuilderSection>
  )
}
