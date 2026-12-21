import { ABILITIES, findClass, pactFor, slotsFor } from './rules'
import type { Ability, Character } from './types'

const KEY = 'dnd-fiche-2024:v1'

export interface AppData {
  characters: Character[]
  activeId: string | null
}

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

const abilityRecord = <T,>(v: T) =>
  Object.fromEntries(ABILITIES.map((a) => [a.key, v])) as Record<Ability, T>

export function newCharacter(name = 'Nouveau personnage', className = ''): Character {
  const c: Character = {
    id: uid(),
    version: 1,
    updatedAt: Date.now(),
    name,
    className,
    subclass: '',
    level: 1,
    species: '',
    background: '',
    alignment: '',
    xp: 0,
    abilities: abilityRecord(10),
    saves: abilityRecord(false),
    skills: {},
    jackOfAllTrades: false,
    armorClass: 10,
    initiativeBonus: 0,
    speed: 30,
    hp: { max: 10, current: 10, temp: 0 },
    hitDice: { die: 8, used: 0 },
    deathSaves: { success: 0, fail: 0 },
    conditions: [],
    exhaustion: 0,
    heroicInspiration: false,
    concentration: '',
    proficiencies: { armor: '', weapons: '', tools: '', languages: 'Commun' },
    attacks: [],
    resources: [],
    spellcasting: {
      ability: null,
      casterType: 'none',
      slots: Array.from({ length: 9 }, () => ({ max: 0, used: 0 })),
      pact: { level: 1, max: 0, used: 0 },
      spells: [],
    },
    customSpells: [],
    features: '',
    equipment: '',
    notes: '',
  }
  return className ? applyClassPreset(c, className) : c
}

/** Applique les valeurs par défaut d'une classe (dé de vie, sauvegardes, incantation, emplacements). */
export function applyClassPreset(c: Character, className: string): Character {
  const preset = findClass(className)
  if (!preset) return { ...c, className }
  return recomputeSlots({
    ...c,
    className,
    hitDice: { ...c.hitDice, die: preset.hitDie },
    saves: Object.fromEntries(ABILITIES.map((a) => [a.key, preset.saves.includes(a.key)])) as Record<Ability, boolean>,
    spellcasting: { ...c.spellcasting, ability: preset.spellAbility, casterType: preset.caster },
  })
}

/** Recalcule le maximum d'emplacements à partir du type de lanceur et du niveau. */
export function recomputeSlots(c: Character): Character {
  const sc = c.spellcasting
  const max = slotsFor(sc.casterType, c.level)
  const pact = sc.casterType === 'pact' ? pactFor(c.level) : { level: sc.pact.level, max: 0 }
  return {
    ...c,
    spellcasting: {
      ...sc,
      slots: max.map((m, i) => ({ max: m, used: Math.min(sc.slots[i]?.used ?? 0, m) })),
      pact: { ...pact, used: Math.min(sc.pact.used, pact.max) },
    },
  }
}

/** Complète un personnage importé ou chargé avec les champs manquants. */
export function normalize(raw: Partial<Character>): Character {
  const base = newCharacter()
  const c = { ...base, ...raw } as Character
  c.abilities = { ...base.abilities, ...raw.abilities }
  c.saves = { ...base.saves, ...raw.saves }
  c.skills = { ...raw.skills }
  c.hp = { ...base.hp, ...raw.hp }
  c.hitDice = { ...base.hitDice, ...raw.hitDice }
  c.deathSaves = { ...base.deathSaves, ...raw.deathSaves }
  c.proficiencies = { ...base.proficiencies, ...raw.proficiencies }
  c.spellcasting = { ...base.spellcasting, ...raw.spellcasting }
  c.spellcasting.slots = base.spellcasting.slots.map((s, i) => ({ ...s, ...raw.spellcasting?.slots?.[i] }))
  c.spellcasting.pact = { ...base.spellcasting.pact, ...raw.spellcasting?.pact }
  c.spellcasting.spells = raw.spellcasting?.spells ?? []
  c.conditions = raw.conditions ?? []
  c.attacks = raw.attacks ?? []
  c.resources = raw.resources ?? []
  c.customSpells = raw.customSpells ?? []
  c.version = 1
  c.id = raw.id ?? uid()
  return c
}

export function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { characters: [], activeId: null }
    const data = JSON.parse(raw) as AppData
    return { characters: (data.characters ?? []).map(normalize), activeId: data.activeId ?? null }
  } catch {
    return { characters: [], activeId: null }
  }
}

export function save(data: AppData) {
  localStorage.setItem(KEY, JSON.stringify(data))
}

const EXPORT_FORMAT = 'dnd-fiche-2024'

export function exportJSON(characters: Character[]): string {
  return JSON.stringify({ format: EXPORT_FORMAT, version: 1, exportedAt: new Date().toISOString(), characters }, null, 2)
}

/**
 * Lit un export. Accepte l'enveloppe de l'appli, un tableau de personnages ou un personnage seul.
 * Les identifiants déjà présents sont remplacés pour ne rien écraser.
 */
export function importJSON(text: string, existingIds: Set<string>): Character[] {
  const data = JSON.parse(text)
  const list: unknown[] = Array.isArray(data) ? data : Array.isArray(data?.characters) ? data.characters : [data]
  const chars = list.map((x) => {
    if (!x || typeof x !== 'object' || typeof (x as Character).name !== 'string') {
      throw new Error('Fichier non reconnu : aucun personnage trouvé.')
    }
    const c = normalize(x as Partial<Character>)
    if (existingIds.has(c.id)) c.id = uid()
    return c
  })
  if (chars.length === 0) throw new Error('Aucun personnage dans ce fichier.')
  return chars
}

export function download(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
