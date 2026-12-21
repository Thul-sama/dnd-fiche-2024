import { uid } from '../storage'
import type { Character, Resource } from '../types'
import { Field, NumInput, Pips, Section, TextArea, TextInput } from './ui'

type Update = (fn: (c: Character) => Character) => void

const RESET_LABEL: Record<Resource['reset'], string> = {
  short: 'Repos court',
  long: 'Repos long',
  none: 'Manuel',
}

export function FeaturesTab({ c, update }: { c: Character; update: Update }) {
  const set = <K extends keyof Character>(k: K, v: Character[K]) => update((x) => ({ ...x, [k]: v }))
  const setRes = (id: string, patch: Partial<Resource>) =>
    update((x) => ({ ...x, resources: x.resources.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
  const add = () =>
    update((x) => ({ ...x, resources: [...x.resources, { id: uid(), name: 'Nouvelle capacité', max: 1, used: 0, reset: 'long' }] }))

  return (
    <div className="grid">
      <Section title="Capacités à usages limités" className="span-2" actions={<button type="button" className="btn small" onClick={add}>+ Ajouter</button>}>
        {c.resources.length === 0 && (
          <p className="muted">Ex. : Rage, Inspiration bardique, Conduit divin, Second souffle, Points de concentration…</p>
        )}
        <div className="resources">
          {c.resources.map((r) => (
            <div key={r.id} className="resource">
              <div className="form-grid">
                <Field label="Nom" className="wide"><TextInput value={r.name} onChange={(v) => setRes(r.id, { name: v })} /></Field>
                <Field label="Max"><NumInput value={r.max} min={0} max={99} onChange={(n) => setRes(r.id, { max: n, used: Math.min(r.used, n) })} /></Field>
                <Field label="Récupération">
                  <select value={r.reset} onChange={(e) => setRes(r.id, { reset: e.target.value as Resource['reset'] })}>
                    {Object.entries(RESET_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Field>
              </div>
              <div className="row space">
                {r.max <= 10 ? (
                  <Pips label={`${r.name} utilisé`} total={r.max} filled={r.used} onChange={(n) => setRes(r.id, { used: n })} />
                ) : (
                  <div className="row">
                    <button type="button" className="btn small" disabled={r.used >= r.max} onClick={() => setRes(r.id, { used: r.used + 1 })}>−1</button>
                    <span><strong>{r.max - r.used}</strong> / {r.max}</span>
                    <button type="button" className="btn small" disabled={r.used <= 0} onClick={() => setRes(r.id, { used: r.used - 1 })}>+1</button>
                  </div>
                )}
                <button type="button" className="btn ghost small" onClick={() => update((x) => ({ ...x, resources: x.resources.filter((y) => y.id !== r.id) }))}>
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Aptitudes et dons">
        <TextArea value={c.features} onChange={(v) => set('features', v)} rows={10} placeholder="Aptitudes de classe, d’espèce, dons…" />
      </Section>
      <Section title="Équipement">
        <TextArea value={c.equipment} onChange={(v) => set('equipment', v)} rows={10} placeholder="Armes, armure, objets, pièces…" />
      </Section>
      <Section title="Notes" className="span-2">
        <TextArea value={c.notes} onChange={(v) => set('notes', v)} rows={8} placeholder="Histoire, PNJ, quêtes…" />
      </Section>
    </div>
  )
}
