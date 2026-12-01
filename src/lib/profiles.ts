import type { SignatureFormState } from '../types/signature'
import { isDict, sanitizeState } from './sanitizeState'

const KEY = 'uxi-signoff-profiles'

export interface SavedProfile {
  id: string
  name: string
  state: SignatureFormState
  updatedAt: string
}

/** Everything stored, including entries we cannot load, so that writing never destroys them. */
function readStored(): unknown[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

function writeStored(entries: unknown[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries))
    return true
  } catch {
    return false // storage full or blocked
  }
}

function toProfile(entry: unknown): SavedProfile | null {
  if (!isDict(entry) || typeof entry.id !== 'string' || typeof entry.name !== 'string') return null
  const state = sanitizeState(entry.state)
  if (!state) return null
  return {
    id: entry.id,
    name: entry.name,
    state,
    updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : '',
  }
}

export function listProfiles(): SavedProfile[] {
  return readStored()
    .map(toProfile)
    .filter((p): p is SavedProfile => p !== null)
}

/** Returns null when the browser refuses to store it. */
export function saveProfile(name: string, state: SignatureFormState): SavedProfile | null {
  const entry: SavedProfile = {
    id: crypto.randomUUID(),
    name,
    state: JSON.parse(JSON.stringify(state)),
    updatedAt: new Date().toISOString(),
  }
  return writeStored([...readStored(), entry]) ? entry : null
}

export function deleteProfile(id: string): void {
  writeStored(readStored().filter((p) => !isDict(p) || p.id !== id))
}

export function loadProfile(id: string): SignatureFormState | null {
  return listProfiles().find((p) => p.id === id)?.state ?? null
}

export function exportProfilesJson(): string {
  return JSON.stringify(readStored(), null, 2)
}

export interface ImportResult {
  added: number
  duplicates: number
  invalid: number
}

/** Returns null when the file is not a list of profiles. */
export function importProfilesFromJson(raw: string): ImportResult | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!Array.isArray(data)) return null

  const stored = readStored()
  const result: ImportResult = { added: 0, duplicates: 0, invalid: 0 }
  for (const item of data) {
    const profile = toProfile(item)
    if (!profile) {
      result.invalid += 1
      continue
    }
    const clash = stored.map(toProfile).find((p) => p?.id === profile.id)
    if (clash) {
      if (clash.name === profile.name && JSON.stringify(clash.state) === JSON.stringify(profile.state)) {
        result.duplicates += 1
        continue
      }
      profile.id = crypto.randomUUID()
    }
    stored.push(profile)
    result.added += 1
  }
  return writeStored(stored) ? result : null
}
