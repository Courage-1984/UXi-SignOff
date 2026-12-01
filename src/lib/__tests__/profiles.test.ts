import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createDefaultState } from '../../config/defaults'
import { brands } from '../../config/brands'
import { exportProfilesJson, importProfilesFromJson, listProfiles, saveProfile } from '../profiles'

describe('profiles import/export', () => {
  beforeEach(() => {
    const store: Record<string, string> = {}
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v
      },
      removeItem: (k: string) => {
        delete store[k]
      },
    })
    vi.stubGlobal('crypto', { randomUUID: () => 'test-uuid' })
  })

  it('exports and imports profile JSON', () => {
    saveProfile('Test', createDefaultState(brands[0]!))
    const json = exportProfilesJson()
    expect(json).toContain('Test')
    expect(importProfilesFromJson(json)).toEqual({ added: 0, duplicates: 1, invalid: 0 })
    expect(listProfiles().length).toBeGreaterThanOrEqual(1)
  })
})

describe('profiles with bad data', () => {
  let store: Record<string, string>
  beforeEach(() => {
    store = {}
    let n = 0
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v
      },
      removeItem: (k: string) => {
        delete store[k]
      },
    })
    vi.stubGlobal('crypto', { randomUUID: () => `id-${++n}` })
  })

  const orphan = { id: 'o', name: 'Old brand', state: { brandId: 'gone' } }

  it('hides profiles it cannot load without destroying them', () => {
    store['uxi-signoff-profiles'] = JSON.stringify([orphan, null])
    saveProfile('New', createDefaultState(brands[0]!))
    expect(listProfiles().map((p) => p.name)).toEqual(['New'])
    expect(exportProfilesJson()).toContain('Old brand')
  })

  it('reports invalid entries and rejects non-lists', () => {
    expect(importProfilesFromJson(JSON.stringify([orphan, 3]))).toEqual({ added: 0, duplicates: 0, invalid: 2 })
    expect(importProfilesFromJson('{}')).toBeNull()
    expect(importProfilesFromJson('{nope')).toBeNull()
  })

  it('gives a clashing id a new one', () => {
    const first = saveProfile('A', createDefaultState(brands[0]!))!
    importProfilesFromJson(JSON.stringify([{ ...first, name: 'B' }]))
    expect(new Set(listProfiles().map((p) => p.id)).size).toBe(2)
  })

  it('returns null when storage refuses the write', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('full')
      },
    })
    expect(saveProfile('A', createDefaultState(brands[0]!))).toBeNull()
  })
})
