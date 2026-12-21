import { ABILITIES, CLASSES, SKILLS, abilityShort, modifier, passive, proficiencyBonus, saveBonus, signed, skillBonus } from '../rules'
import { applyClassPreset, recomputeSlots } from '../storage'
import type { Character, ProfLevel } from '../types'
import { Field, NumInput, Section, TextInput } from './ui'

type Update = (fn: (c: Character) => Character) => void

const PROF_LABEL = ['Non maîtrisé', 'Maîtrise', 'Expertise']

export function SheetTab({ c, update }: { c: Character; update: Update }) {
  const pb = proficiencyBonus(c.level)
  const set = <K extends keyof Character>(k: K, v: Character[K]) => update((x) => ({ ...x, [k]: v }))

  const changeClass = (name: string) => {
    const isPreset = CLASSES.some((k) => k.name === name)
    if (isPreset && name !== c.className &&
      window.confirm(`Appliquer les valeurs par défaut de la classe ${name} ? (dé de vie, jets de sauvegarde, incantation et emplacements de sorts)`)) {
      update((x) => applyClassPreset(x, name))
    } else {
      set('className', name)
    }
  }

  return (
    <div className="grid">
      <Section title="Identité" className="span-2">
        <div className="form-grid">
          <Field label="Nom" className="wide"><TextInput value={c.name} onChange={(v) => set('name', v)} /></Field>
          <Field label="Classe">
            <TextInput value={c.className} onChange={changeClass} list="classes" placeholder="Choisir ou saisir" />
            <datalist id="classes">{CLASSES.map((k) => <option key={k.name} value={k.name} />)}</datalist>
          </Field>
          <Field label="Sous-classe"><TextInput value={c.subclass} onChange={(v) => set('subclass', v)} /></Field>
          <Field label="Niveau">
            <NumInput value={c.level} min={1} max={20} onChange={(n) => update((x) => recomputeSlots({ ...x, level: n }))} />
          </Field>
          <Field label="Espèce"><TextInput value={c.species} onChange={(v) => set('species', v)} /></Field>
          <Field label="Historique"><TextInput value={c.background} onChange={(v) => set('background', v)} /></Field>
          <Field label="Alignement"><TextInput value={c.alignment} onChange={(v) => set('alignment', v)} /></Field>
          <Field label="XP"><NumInput value={c.xp} min={0} onChange={(n) => set('xp', n)} /></Field>
        </div>
        <div className="chips">
          <span className="chip">Bonus de maîtrise <strong>{signed(pb)}</strong></span>
          <label className="chip toggle">
            <input type="checkbox" checked={c.heroicInspiration} onChange={(e) => set('heroicInspiration', e.target.checked)} />
            Inspiration héroïque
          </label>
          <label className="chip toggle">
            <input type="checkbox" checked={c.jackOfAllTrades} onChange={(e) => set('jackOfAllTrades', e.target.checked)} />
            Touche-à-tout
          </label>
        </div>
      </Section>

      <Section title="Caractéristiques" className="span-2">
        <div className="abilities">
          {ABILITIES.map((a) => (
            <div key={a.key} className="ability">
              <div className="ability-name" title={a.label}>{a.short}</div>
              <div className="ability-mod">{signed(modifier(c.abilities[a.key]))}</div>
              <NumInput
                label={a.label}
                className="ability-score"
                value={c.abilities[a.key]}
                min={1}
                max={30}
                onChange={(n) => update((x) => ({ ...x, abilities: { ...x.abilities, [a.key]: n } }))}
              />
              <label className="save" title="Maîtrise du jet de sauvegarde">
                <input
                  type="checkbox"
                  checked={c.saves[a.key]}
                  onChange={(e) => update((x) => ({ ...x, saves: { ...x.saves, [a.key]: e.target.checked } }))}
                />
                JS {signed(saveBonus(c, a.key))}
              </label>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Compétences">
        <ul className="skills">
          {SKILLS.map((s) => {
            const prof = (c.skills[s.key] ?? 0) as ProfLevel
            return (
              <li key={s.key}>
                <button
                  type="button"
                  className={`prof prof-${prof}`}
                  title={PROF_LABEL[prof]}
                  aria-label={`${s.label} : ${PROF_LABEL[prof]} (cliquer pour changer)`}
                  onClick={() => update((x) => ({ ...x, skills: { ...x.skills, [s.key]: ((prof + 1) % 3) as ProfLevel } }))}
                />
                <span className="skill-bonus">{signed(skillBonus(c, s.key))}</span>
                <span className="skill-name">{s.label}</span>
                <span className="muted small">{abilityShort(s.ability)}</span>
              </li>
            )
          })}
        </ul>
        <p className="muted small">Cliquer sur le rond : vide = non maîtrisé, plein = maîtrise, double = expertise.</p>
        <div className="chips">
          <span className="chip">Perception passive <strong>{passive(c, 'perception')}</strong></span>
          <span className="chip">Intuition passive <strong>{passive(c, 'insight')}</strong></span>
          <span className="chip">Investigation passive <strong>{passive(c, 'investigation')}</strong></span>
        </div>
      </Section>

      <Section title="Maîtrises et langues">
        <div className="form-grid one">
          {([
            ['armor', 'Armures'],
            ['weapons', 'Armes'],
            ['tools', 'Outils'],
            ['languages', 'Langues'],
          ] as const).map(([k, label]) => (
            <Field key={k} label={label}>
              <TextInput
                value={c.proficiencies[k]}
                onChange={(v) => update((x) => ({ ...x, proficiencies: { ...x.proficiencies, [k]: v } }))}
              />
            </Field>
          ))}
        </div>
      </Section>
    </div>
  )
}
