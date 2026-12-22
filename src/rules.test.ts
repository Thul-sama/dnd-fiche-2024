import { describe, expect, it } from 'vitest'
import {
  applyDamage, applyHealing, longRest, modifier, pactFor, proficiencyBonus,
  saveBonus, shortRest, skillBonus, slotsFor, spellSaveDC,
} from './rules'
import { exportJSON, importJSON, newCharacter } from './storage'
import spells from './data/srd-spells.json'

describe('calculs de base', () => {
  it('modificateur', () => {
    expect(modifier(1)).toBe(-5)
    expect(modifier(9)).toBe(-1)
    expect(modifier(10)).toBe(0)
    expect(modifier(15)).toBe(2)
    expect(modifier(20)).toBe(5)
  })
  it('bonus de maîtrise', () => {
    expect([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(proficiencyBonus)).toEqual([2, 2, 3, 3, 4, 4, 5, 5, 6, 6])
  })
  it('compétences, expertise et épuisement', () => {
    const c = newCharacter('Test', 'Roublard')
    c.level = 5
    c.abilities.dex = 16
    c.skills.stealth = 2
    c.skills.acrobatics = 1
    expect(skillBonus(c, 'stealth')).toBe(3 + 6)
    expect(skillBonus(c, 'acrobatics')).toBe(3 + 3)
    expect(skillBonus(c, 'sleightOfHand')).toBe(3)
    c.exhaustion = 2
    expect(skillBonus(c, 'stealth')).toBe(9 - 4)
    expect(saveBonus(c, 'dex')).toBe(3 + 3 - 4)
  })
  it('DD des sorts', () => {
    const c = newCharacter('Test', 'Magicien')
    c.abilities.int = 18
    expect(spellSaveDC(c)).toBe(8 + 2 + 4)
  })
})

describe('emplacements de sorts', () => {
  it('lanceur complet', () => {
    expect(slotsFor('full', 1).slice(0, 2)).toEqual([2, 0])
    expect(slotsFor('full', 5).slice(0, 4)).toEqual([4, 3, 2, 0])
    expect(slotsFor('full', 20)).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1])
  })
  it('demi-lanceur 2024 : emplacements dès le niveau 1', () => {
    expect(slotsFor('half', 1)[0]).toBe(2)
    expect(slotsFor('half', 5).slice(0, 3)).toEqual([4, 2, 0])
    expect(slotsFor('half', 20).slice(0, 6)).toEqual([4, 3, 3, 3, 2, 0])
  })
  it('magie de pacte', () => {
    expect(pactFor(1)).toEqual({ level: 1, max: 1 })
    expect(pactFor(5)).toEqual({ level: 3, max: 2 })
    expect(pactFor(11)).toEqual({ level: 5, max: 3 })
    expect(pactFor(17)).toEqual({ level: 5, max: 4 })
  })
  it('le preset de classe remplit les emplacements', () => {
    const c = newCharacter('Test', 'Clerc')
    expect(c.spellcasting.slots[0].max).toBe(2)
    expect(c.saves.wis && c.saves.cha).toBe(true)
    expect(c.hitDice.die).toBe(8)
  })
})

describe('PV et repos', () => {
  it('les PV temporaires absorbent d’abord', () => {
    let c = newCharacter()
    c.hp = { max: 20, current: 20, temp: 5 }
    c = applyDamage(c, 8)
    expect(c.hp).toEqual({ max: 20, current: 17, temp: 0 })
    c = applyDamage(c, 50)
    expect(c.hp.current).toBe(0)
    c.deathSaves = { success: 1, fail: 2 }
    c = applyHealing(c, 5)
    expect(c.hp.current).toBe(5)
    expect(c.deathSaves).toEqual({ success: 0, fail: 0 })
  })
  it('repos court et long', () => {
    let c = newCharacter('Test', 'Occultiste')
    c.level = 3
    c.hp = { max: 20, current: 5, temp: 3 }
    c.hitDice.used = 2
    c.exhaustion = 2
    c.spellcasting.pact = { level: 2, max: 2, used: 2 }
    c.resources = [
      { id: 'a', name: 'Court', max: 1, used: 1, reset: 'short' },
      { id: 'b', name: 'Long', max: 1, used: 1, reset: 'long' },
    ]
    const s = shortRest(c)
    expect(s.spellcasting.pact.used).toBe(0)
    expect(s.resources.map((r) => r.used)).toEqual([0, 1])
    expect(s.hp.current).toBe(5)
    const l = longRest(c)
    expect(l.hp).toEqual({ max: 20, current: 20, temp: 0 })
    expect(l.hitDice.used).toBe(0)
    expect(l.exhaustion).toBe(1)
    expect(l.resources.map((r) => r.used)).toEqual([0, 0])
  })
})

describe('export / import', () => {
  it('aller-retour et nouvel identifiant en cas de doublon', () => {
    const c = newCharacter('Aria', 'Barde')
    const back = importJSON(exportJSON([c]), new Set([c.id]))
    expect(back).toHaveLength(1)
    expect(back[0].name).toBe('Aria')
    expect(back[0].id).not.toBe(c.id)
  })
  it('refuse un fichier sans personnage', () => {
    expect(() => importJSON('{"foo":1}', new Set())).toThrow()
  })
})

describe('base de sorts SRD', () => {
  it('contient les 339 sorts du SRD 5.2.1 avec des identifiants uniques', () => {
    expect(spells).toHaveLength(339)
    expect(new Set(spells.map((s) => s.id)).size).toBe(339)
    const fireball = spells.find((s) => s.id === 'srd-fireball')
    expect(fireball?.name).toBe('Boule de feu')
    expect(fireball?.nameEn).toBe('Fireball')
    expect(fireball?.classes).toContain('magicien')
    expect(spells.every((s) => s.name && s.text.length > 0)).toBe(true)
  })
})
