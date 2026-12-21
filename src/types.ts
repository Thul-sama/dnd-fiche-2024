export type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'

export type SchoolCode = 'abj' | 'inv' | 'div' | 'enc' | 'evo' | 'ill' | 'nec' | 'tra'

/** Bloc de texte de description d'un sort. */
export type TextBlock =
  | { p: string; h?: string }
  | { ul: string[] }
  | { table: { caption?: string; head: string[]; rows: string[][] } }

export interface Spell {
  id: string
  name: string
  /** Nom anglais (sorts du SRD), utilisé aussi pour la recherche */
  nameEn?: string
  level: number
  school: SchoolCode
  time: string
  range: string
  components: string
  duration: string
  concentration?: boolean
  ritual?: boolean
  classes: string[]
  text: TextBlock[]
  higher?: TextBlock[]
  /** Profil de jeu de la créature invoquée (sorts de convocation) */
  stat?: TextBlock[]
  /** true pour un sort saisi à la main par l'utilisateur */
  custom?: boolean
}

/** 0 = non maîtrisé, 1 = maîtrise, 2 = expertise */
export type ProfLevel = 0 | 1 | 2

export type CasterType = 'none' | 'full' | 'half' | 'pact'

export interface KnownSpell {
  spellId: string
  prepared: boolean
  /** Toujours préparé (sorts de domaine, de sous-classe…) */
  always?: boolean
}

export interface Resource {
  id: string
  name: string
  max: number
  used: number
  reset: 'short' | 'long' | 'none'
}

export interface Attack {
  id: string
  name: string
  ability: Ability
  proficient: boolean
  /** Bonus magique ajouté au toucher et aux dégâts */
  bonus: number
  damage: string
  notes: string
}

export interface Character {
  id: string
  version: 1
  updatedAt: number

  name: string
  className: string
  subclass: string
  level: number
  species: string
  background: string
  alignment: string
  xp: number

  abilities: Record<Ability, number>
  saves: Record<Ability, boolean>
  skills: Record<string, ProfLevel>
  /** Touche-à-tout du barde : moitié du bonus de maîtrise aux tests non maîtrisés */
  jackOfAllTrades: boolean

  armorClass: number
  initiativeBonus: number
  speed: number
  hp: { max: number; current: number; temp: number }
  hitDice: { die: number; used: number }
  deathSaves: { success: number; fail: number }
  conditions: string[]
  exhaustion: number
  heroicInspiration: boolean
  concentration: string

  proficiencies: { armor: string; weapons: string; tools: string; languages: string }

  attacks: Attack[]
  resources: Resource[]

  spellcasting: {
    ability: Ability | null
    casterType: CasterType
    /** Emplacements par niveau de sort (index 0 = niveau 1) */
    slots: { max: number; used: number }[]
    pact: { level: number; max: number; used: number }
    spells: KnownSpell[]
  }
  customSpells: Spell[]

  features: string
  equipment: string
  notes: string
}
