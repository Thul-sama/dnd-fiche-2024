import { useState } from 'react'
import {
  ABILITIES, CONDITIONS, applyDamage, applyHealing, attackBonus, effectiveSpeed,
  exhaustionPenalty, initiative, modifier, proficiencyBonus, signed,
} from '../rules'
import { uid } from '../storage'
import type { Ability, Attack, Character } from '../types'
import { Field, NumInput, Pips, Section, TextInput } from './ui'

type Update = (fn: (c: Character) => Character) => void

export function CombatTab({ c, update, toast }: { c: Character; update: Update; toast: (s: string) => void }) {
  const [amount, setAmount] = useState(0)
  const hpPct = c.hp.max > 0 ? Math.round((c.hp.current / c.hp.max) * 100) : 0
  const hdLeft = c.level - c.hitDice.used
  const set = <K extends keyof Character>(k: K, v: Character[K]) => update((x) => ({ ...x, [k]: v }))
  const setHp = (patch: Partial<Character['hp']>) => update((x) => ({ ...x, hp: { ...x.hp, ...patch } }))

  const spendHitDie = () => {
    if (hdLeft <= 0) return
    const roll = 1 + Math.floor(Math.random() * c.hitDice.die)
    const con = modifier(c.abilities.con)
    const total = Math.max(0, roll + con)
    update((x) => ({ ...applyHealing(x, total), hitDice: { ...x.hitDice, used: x.hitDice.used + 1 } }))
    toast(`Dé de vie : d${c.hitDice.die} = ${roll} ${signed(con)} (CON) → +${total} PV`)
  }

  const addAttack = () =>
    update((x) => ({
      ...x,
      attacks: [...x.attacks, { id: uid(), name: 'Nouvelle attaque', ability: 'str', proficient: true, bonus: 0, damage: '1d8', notes: '' }],
    }))
  const setAttack = (id: string, patch: Partial<Attack>) =>
    update((x) => ({ ...x, attacks: x.attacks.map((a) => (a.id === id ? { ...a, ...patch } : a)) }))

  return (
    <div className="grid">
      <Section title="Points de vie" className="span-2">
        <div className="hp">
          <div className="hp-bar" aria-hidden="true">
            <div className={`hp-fill ${hpPct <= 25 ? 'low' : hpPct <= 50 ? 'mid' : ''}`} style={{ width: `${Math.min(100, hpPct)}%` }} />
          </div>
          <div className="hp-values">
            <Field label="Actuels"><NumInput className="big" value={c.hp.current} min={0} max={c.hp.max} onChange={(n) => setHp({ current: n })} /></Field>
            <span className="hp-sep">/</span>
            <Field label="Max"><NumInput className="big" value={c.hp.max} min={1} onChange={(n) => setHp({ max: n, current: Math.min(c.hp.current, n) })} /></Field>
            <Field label="Temporaires"><NumInput className="big" value={c.hp.temp} min={0} onChange={(n) => setHp({ temp: n })} /></Field>
          </div>
          <div className="hp-actions">
            <NumInput label="Montant" className="big" value={amount} min={0} onChange={setAmount} />
            <button type="button" className="btn danger" disabled={amount <= 0} onClick={() => { update((x) => applyDamage(x, amount)); setAmount(0) }}>
              Dégâts
            </button>
            <button type="button" className="btn success" disabled={amount <= 0} onClick={() => { update((x) => applyHealing(x, amount)); setAmount(0) }}>
              Soins
            </button>
            <button type="button" className="btn" disabled={amount <= 0} onClick={() => { setHp({ temp: Math.max(c.hp.temp, amount) }); setAmount(0) }}
              title="Les PV temporaires ne se cumulent pas : on garde la valeur la plus haute">
              PV temp.
            </button>
          </div>
        </div>
        {c.hp.current === 0 && (
          <div className="death-saves">
            <strong>Jets contre la mort</strong>
            <div><span>Réussites</span>
              <Pips label="Réussite" total={3} filled={c.deathSaves.success} variant="success" onChange={(n) => set('deathSaves', { ...c.deathSaves, success: n })} />
            </div>
            <div><span>Échecs</span>
              <Pips label="Échec" total={3} filled={c.deathSaves.fail} variant="danger" onChange={(n) => set('deathSaves', { ...c.deathSaves, fail: n })} />
            </div>
          </div>
        )}
      </Section>

      <Section title="Défense et mouvement">
        <div className="stats">
          <Field label="Classe d’armure"><NumInput className="big" value={c.armorClass} min={0} onChange={(n) => set('armorClass', n)} /></Field>
          <div className="stat">
            <span className="field-label">Initiative</span>
            <span className="stat-value">{signed(initiative(c))}</span>
            <label className="small muted">bonus <NumInput label="Bonus d’initiative" className="tiny" value={c.initiativeBonus} onChange={(n) => set('initiativeBonus', n)} /></label>
          </div>
          <div className="stat">
            <span className="field-label">Vitesse (ft)</span>
            <NumInput label="Vitesse" className="big" value={c.speed} min={0} onChange={(n) => set('speed', n)} />
            {c.exhaustion > 0 && <span className="small warn">effective : {effectiveSpeed(c)} ft</span>}
          </div>
          <div className="stat">
            <span className="field-label">Maîtrise</span>
            <span className="stat-value">{signed(proficiencyBonus(c.level))}</span>
          </div>
        </div>
      </Section>

      <Section title="Dés de vie">
        <div className="row wrap">
          <Field label="Dé">
            <select value={c.hitDice.die} onChange={(e) => set('hitDice', { ...c.hitDice, die: Number(e.target.value) })}>
              {[6, 8, 10, 12].map((d) => <option key={d} value={d}>d{d}</option>)}
            </select>
          </Field>
          <div className="stat">
            <span className="field-label">Restants</span>
            <span className="stat-value">{hdLeft} / {c.level}</span>
          </div>
          <button type="button" className="btn" disabled={hdLeft <= 0 || c.hp.current >= c.hp.max} onClick={spendHitDie}>
            Dépenser un dé de vie
          </button>
          <button type="button" className="btn ghost" disabled={c.hitDice.used <= 0}
            onClick={() => set('hitDice', { ...c.hitDice, used: c.hitDice.used - 1 })}>Annuler</button>
        </div>
        <p className="muted small">Lance 1d{c.hitDice.die} + mod. de CON et l’ajoute aux PV. Utilisable pendant un repos court.</p>
      </Section>

      <Section title="États">
        <div className="conditions">
          {CONDITIONS.map((k) => {
            const on = c.conditions.includes(k.key)
            return (
              <button key={k.key} type="button" title={k.effect} aria-pressed={on} className={`tag ${on ? 'on' : ''}`}
                onClick={() => set('conditions', on ? c.conditions.filter((x) => x !== k.key) : [...c.conditions, k.key])}>
                {k.label}
              </button>
            )
          })}
        </div>
        {c.conditions.length > 0 && (
          <ul className="effects">
            {CONDITIONS.filter((k) => c.conditions.includes(k.key)).map((k) => (
              <li key={k.key}><strong>{k.label}</strong> : {k.effect}</li>
            ))}
          </ul>
        )}
        <div className="row wrap">
          <Field label="Épuisement (0 à 6)">
            <NumInput value={c.exhaustion} min={0} max={6} onChange={(n) => set('exhaustion', n)} />
          </Field>
          {c.exhaustion > 0 && (
            <p className="warn small">
              {c.exhaustion >= 6 ? 'Niveau 6 : le personnage meurt.' : `${exhaustionPenalty(c.exhaustion)} aux jets de d20 (déjà appliqué aux bonus affichés), −${5 * c.exhaustion} ft de vitesse.`}
            </p>
          )}
        </div>
        <Field label="Concentration en cours">
          <div className="row">
            <TextInput value={c.concentration} onChange={(v) => set('concentration', v)} placeholder="Aucune" />
            {c.concentration && <button type="button" className="btn ghost" onClick={() => set('concentration', '')}>Rompre</button>}
          </div>
        </Field>
      </Section>

      <Section title="Attaques" className="span-2" actions={<button type="button" className="btn small" onClick={addAttack}>+ Ajouter</button>}>
        {c.attacks.length === 0 && <p className="muted">Aucune attaque. Ajoute tes armes et attaques ici.</p>}
        <div className="attacks">
          {c.attacks.map((a) => {
            const dmgMod = modifier(c.abilities[a.ability]) + a.bonus
            return (
              <div key={a.id} className="attack">
                <div className="attack-summary">
                  <span className="attack-hit">{signed(attackBonus(c, a))}</span>
                  <span>{a.damage}{dmgMod !== 0 ? ` ${signed(dmgMod)}` : ''}</span>
                </div>
                <div className="form-grid">
                  <Field label="Nom" className="wide"><TextInput value={a.name} onChange={(v) => setAttack(a.id, { name: v })} /></Field>
                  <Field label="Carac.">
                    <select value={a.ability} onChange={(e) => setAttack(a.id, { ability: e.target.value as Ability })}>
                      {ABILITIES.map((x) => <option key={x.key} value={x.key}>{x.short}</option>)}
                    </select>
                  </Field>
                  <Field label="Dégâts (dés)"><TextInput value={a.damage} onChange={(v) => setAttack(a.id, { damage: v })} placeholder="1d8 tranchant" /></Field>
                  <Field label="Bonus magique"><NumInput value={a.bonus} onChange={(n) => setAttack(a.id, { bonus: n })} /></Field>
                  <label className="field check">
                    <input type="checkbox" checked={a.proficient} onChange={(e) => setAttack(a.id, { proficient: e.target.checked })} /> Maîtrisée
                  </label>
                  <Field label="Notes (propriétés, botte…)" className="wide"><TextInput value={a.notes} onChange={(v) => setAttack(a.id, { notes: v })} /></Field>
                </div>
                <button type="button" className="btn ghost small" onClick={() => update((x) => ({ ...x, attacks: x.attacks.filter((y) => y.id !== a.id) }))}>
                  Supprimer
                </button>
              </div>
            )
          })}
        </div>
      </Section>
    </div>
  )
}
