import { useEffect, useState } from 'react'
import type { Character, Spell } from './types'

let cache: Spell[] | null = null
let pending: Promise<Spell[]> | null = null

/** Charge la base de sorts SRD à la demande (fichier séparé, mis en cache hors-ligne par la PWA). */
export function loadSrdSpells(): Promise<Spell[]> {
  if (cache) return Promise.resolve(cache)
  pending ??= import('./data/srd-spells.json').then((m) => (cache = m.default as Spell[]))
  return pending
}

export function useSrdSpells(): Spell[] | null {
  const [spells, setSpells] = useState<Spell[] | null>(cache)
  useEffect(() => {
    if (!spells) loadSrdSpells().then(setSpells)
  }, [spells])
  return spells
}

/** Tous les sorts accessibles pour un personnage : SRD + sorts personnalisés. */
export function spellIndex(srd: Spell[] | null, c: Character): Map<string, Spell> {
  const m = new Map<string, Spell>()
  for (const s of srd ?? []) m.set(s.id, s)
  for (const s of c.customSpells) m.set(s.id, s)
  return m
}

export const levelLabel = (level: number) => (level === 0 ? 'Sort mineur' : `Niveau ${level}`)

export const normalizeSearch = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
