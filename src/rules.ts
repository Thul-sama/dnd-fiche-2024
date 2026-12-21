import type { Ability, CasterType, Character, ProfLevel, SchoolCode } from './types'

export const ABILITIES: { key: Ability; label: string; short: string }[] = [
  { key: 'str', label: 'Force', short: 'FOR' },
  { key: 'dex', label: 'Dextérité', short: 'DEX' },
  { key: 'con', label: 'Constitution', short: 'CON' },
  { key: 'int', label: 'Intelligence', short: 'INT' },
  { key: 'wis', label: 'Sagesse', short: 'SAG' },
  { key: 'cha', label: 'Charisme', short: 'CHA' },
]
export const abilityShort = (a: Ability) => ABILITIES.find((x) => x.key === a)!.short

export const SKILLS: { key: string; label: string; ability: Ability }[] = [
  { key: 'acrobatics', label: 'Acrobaties', ability: 'dex' },
  { key: 'arcana', label: 'Arcanes', ability: 'int' },
  { key: 'athletics', label: 'Athlétisme', ability: 'str' },
  { key: 'stealth', label: 'Discrétion', ability: 'dex' },
  { key: 'animalHandling', label: 'Dressage', ability: 'wis' },
  { key: 'sleightOfHand', label: 'Escamotage', ability: 'dex' },
  { key: 'history', label: 'Histoire', ability: 'int' },
  { key: 'intimidation', label: 'Intimidation', ability: 'cha' },
  { key: 'insight', label: 'Intuition', ability: 'wis' },
  { key: 'investigation', label: 'Investigation', ability: 'int' },
  { key: 'medicine', label: 'Médecine', ability: 'wis' },
  { key: 'nature', label: 'Nature', ability: 'int' },
  { key: 'perception', label: 'Perception', ability: 'wis' },
  { key: 'persuasion', label: 'Persuasion', ability: 'cha' },
  { key: 'religion', label: 'Religion', ability: 'int' },
  { key: 'performance', label: 'Représentation', ability: 'cha' },
  { key: 'survival', label: 'Survie', ability: 'wis' },
  { key: 'deception', label: 'Tromperie', ability: 'cha' },
]

export const SCHOOLS: Record<SchoolCode, string> = {
  abj: 'Abjuration',
  inv: 'Invocation',
  div: 'Divination',
  enc: 'Enchantement',
  evo: 'Évocation',
  ill: 'Illusion',
  nec: 'Nécromancie',
  tra: 'Transmutation',
}

export const CONDITIONS: { key: string; label: string; effect: string }[] = [
  { key: 'blinded', label: 'Aveuglé', effect: 'Échoue aux tests basés sur la vue. Ses attaques ont le Désavantage, celles contre lui l’Avantage.' },
  { key: 'charmed', label: 'Charmé', effect: 'Ne peut pas attaquer le charmeur. Le charmeur a l’Avantage aux tests sociaux contre lui.' },
  { key: 'deafened', label: 'Assourdi', effect: 'Échoue aux tests basés sur l’ouïe.' },
  { key: 'frightened', label: 'Effrayé', effect: 'Désavantage aux tests et attaques tant que la source est visible. Ne peut pas s’en approcher.' },
  { key: 'grappled', label: 'Agrippé', effect: 'Vitesse 0. Désavantage aux attaques contre d’autres cibles que l’agrippeur.' },
  { key: 'incapacitated', label: 'Neutralisé', effect: 'Aucune action, action bonus ni réaction. Concentration rompue. Désavantage à l’initiative.' },
  { key: 'invisible', label: 'Invisible', effect: 'Avantage à l’initiative et aux attaques. Les attaques contre lui ont le Désavantage.' },
  { key: 'paralyzed', label: 'Paralysé', effect: 'Neutralisé, vitesse 0. Échoue aux JS de FOR et DEX. Coups au contact à 1,50 m = critiques.' },
  { key: 'petrified', label: 'Pétrifié', effect: 'Transformé en pierre, neutralisé. Résistance à tous les dégâts, immunité au poison.' },
  { key: 'poisoned', label: 'Empoisonné', effect: 'Désavantage aux jets d’attaque et aux tests de caractéristique.' },
  { key: 'prone', label: 'À terre', effect: 'Se relever coûte la moitié de la vitesse. Désavantage aux attaques. Attaques au contact contre lui avec Avantage.' },
  { key: 'restrained', label: 'Entravé', effect: 'Vitesse 0. Désavantage aux attaques et aux JS de DEX. Attaques contre lui avec Avantage.' },
  { key: 'stunned', label: 'Étourdi', effect: 'Neutralisé. Échoue aux JS de FOR et DEX. Attaques contre lui avec Avantage.' },
  { key: 'unconscious', label: 'Inconscient', effect: 'Neutralisé, à terre, lâche ce qu’il tient. Échoue aux JS de FOR et DEX. Coups au contact = critiques.' },
]

export interface ClassPreset {
  name: string
  hitDie: number
  saves: Ability[]
  caster: CasterType
  spellAbility: Ability | null
  /** Identifiant utilisé dans la liste de classes des sorts du SRD */
  spellList?: string
}

export const CLASSES: ClassPreset[] = [
  { name: 'Barbare', hitDie: 12, saves: ['str', 'con'], caster: 'none', spellAbility: null },
  { name: 'Barde', hitDie: 8, saves: ['dex', 'cha'], caster: 'full', spellAbility: 'cha', spellList: 'barde' },
  { name: 'Clerc', hitDie: 8, saves: ['wis', 'cha'], caster: 'full', spellAbility: 'wis', spellList: 'clerc' },
  { name: 'Druide', hitDie: 8, saves: ['int', 'wis'], caster: 'full', spellAbility: 'wis', spellList: 'druide' },
  { name: 'Ensorceleur', hitDie: 6, saves: ['con', 'cha'], caster: 'full', spellAbility: 'cha', spellList: 'ensorceleur' },
  { name: 'Guerrier', hitDie: 10, saves: ['str', 'con'], caster: 'none', spellAbility: null },
  { name: 'Magicien', hitDie: 6, saves: ['int', 'wis'], caster: 'full', spellAbility: 'int', spellList: 'magicien' },
  { name: 'Moine', hitDie: 8, saves: ['str', 'dex'], caster: 'none', spellAbility: null },
  { name: 'Occultiste', hitDie: 8, saves: ['wis', 'cha'], caster: 'pact', spellAbility: 'cha', spellList: 'occultiste' },
  { name: 'Paladin', hitDie: 10, saves: ['wis', 'cha'], caster: 'half', spellAbility: 'cha', spellList: 'paladin' },
  { name: 'Rôdeur', hitDie: 10, saves: ['str', 'dex'], caster: 'half', spellAbility: 'wis', spellList: 'rodeur' },
  { name: 'Roublard', hitDie: 8, saves: ['dex', 'int'], caster: 'none', spellAbility: null },
]
export const findClass = (name: string) => CLASSES.find((c) => c.name === name)

export const modifier = (score: number) => Math.floor((score - 10) / 2)
export const proficiencyBonus = (level: number) => Math.ceil(clamp(level, 1, 20) / 4) + 1
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`)

/** Malus aux jets de d20 dû à l'Épuisement (règles 2024 : −2 par niveau). */
export const exhaustionPenalty = (level: number) => -2 * clamp(level, 0, 6)

export function saveBonus(c: Character, a: Ability) {
  return modifier(c.abilities[a]) + (c.saves[a] ? proficiencyBonus(c.level) : 0) + exhaustionPenalty(c.exhaustion)
}

export function skillBonus(c: Character, key: string) {
  const skill = SKILLS.find((s) => s.key === key)!
  const pb = proficiencyBonus(c.level)
  const prof: ProfLevel = c.skills[key] ?? 0
  const profPart = prof === 2 ? pb * 2 : prof === 1 ? pb : c.jackOfAllTrades ? Math.floor(pb / 2) : 0
  return modifier(c.abilities[skill.ability]) + profPart + exhaustionPenalty(c.exhaustion)
}

export const passive = (c: Character, key: string) => 10 + skillBonus(c, key)

export const initiative = (c: Character) =>
  modifier(c.abilities.dex) + c.initiativeBonus + exhaustionPenalty(c.exhaustion)

/** Vitesse effective : −5 ft par niveau d'Épuisement (règles 2024). */
export const effectiveSpeed = (c: Character) => Math.max(0, c.speed - 5 * clamp(c.exhaustion, 0, 6))

export function spellSaveDC(c: Character) {
  if (!c.spellcasting.ability) return null
  return 8 + proficiencyBonus(c.level) + modifier(c.abilities[c.spellcasting.ability])
}

export function spellAttack(c: Character) {
  if (!c.spellcasting.ability) return null
  return proficiencyBonus(c.level) + modifier(c.abilities[c.spellcasting.ability])
}

export function attackBonus(c: Character, a: { ability: Ability; proficient: boolean; bonus: number }) {
  return modifier(c.abilities[a.ability]) + (a.proficient ? proficiencyBonus(c.level) : 0) + a.bonus + exhaustionPenalty(c.exhaustion)
}

// Table des emplacements d'un lanceur complet (PHB 2024 / SRD 5.2), niveaux 1 à 20.
const FULL_CASTER_SLOTS: number[][] = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2],
  [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
]

/** Nombre d'emplacements par niveau de sort (9 valeurs) pour un type de lanceur et un niveau de classe. */
export function slotsFor(caster: CasterType, level: number): number[] {
  const empty = Array(9).fill(0)
  const lvl = clamp(level, 1, 20)
  let casterLevel = 0
  if (caster === 'full') casterLevel = lvl
  // En 2024, les demi-lanceurs (paladin, rôdeur) ont des emplacements dès le niveau 1 : arrondi supérieur.
  if (caster === 'half') casterLevel = Math.ceil(lvl / 2)
  if (casterLevel === 0) return empty
  const row = FULL_CASTER_SLOTS[casterLevel - 1]
  return empty.map((_, i) => row[i] ?? 0)
}

/** Magie de pacte de l'occultiste : nombre d'emplacements et niveau. */
export function pactFor(level: number): { level: number; max: number } {
  const lvl = clamp(level, 1, 20)
  const max = lvl === 1 ? 1 : lvl <= 10 ? 2 : lvl <= 16 ? 3 : 4
  const slotLevel = lvl <= 2 ? 1 : lvl <= 4 ? 2 : lvl <= 6 ? 3 : lvl <= 8 ? 4 : 5
  return { level: slotLevel, max }
}

/** Repos court : récupère la magie de pacte et les capacités « repos court ». */
export function shortRest(c: Character): Character {
  return {
    ...c,
    spellcasting: { ...c.spellcasting, pact: { ...c.spellcasting.pact, used: 0 } },
    resources: c.resources.map((r) => (r.reset === 'short' ? { ...r, used: 0 } : r)),
  }
}

/**
 * Repos long (règles 2024) : PV au max, PV temporaires perdus, tous les dés de vie récupérés,
 * emplacements et capacités récupérés, Épuisement −1, jets contre la mort remis à zéro.
 */
export function longRest(c: Character): Character {
  const r = shortRest(c)
  return {
    ...r,
    hp: { ...r.hp, current: r.hp.max, temp: 0 },
    hitDice: { ...r.hitDice, used: 0 },
    deathSaves: { success: 0, fail: 0 },
    exhaustion: Math.max(0, r.exhaustion - 1),
    concentration: '',
    spellcasting: { ...r.spellcasting, slots: r.spellcasting.slots.map((s) => ({ ...s, used: 0 })) },
    resources: r.resources.map((x) => (x.reset === 'long' ? { ...x, used: 0 } : x)),
  }
}

/** Dégâts : les PV temporaires absorbent d'abord. */
export function applyDamage(c: Character, amount: number): Character {
  const dmg = Math.max(0, Math.floor(amount))
  const fromTemp = Math.min(c.hp.temp, dmg)
  const current = Math.max(0, c.hp.current - (dmg - fromTemp))
  return { ...c, hp: { ...c.hp, temp: c.hp.temp - fromTemp, current } }
}

export function applyHealing(c: Character, amount: number): Character {
  const heal = Math.max(0, Math.floor(amount))
  if (heal === 0) return c
  return {
    ...c,
    hp: { ...c.hp, current: Math.min(c.hp.max, c.hp.current + heal) },
    // Revenir au-dessus de 0 PV remet les jets contre la mort à zéro.
    deathSaves: c.hp.current === 0 ? { success: 0, fail: 0 } : c.deathSaves,
  }
}
