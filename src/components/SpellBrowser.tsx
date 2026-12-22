import { useMemo, useState } from 'react'
import { CLASSES, SCHOOLS } from '../rules'
import { uid } from '../storage'
import { normalizeSearch } from '../spells'
import type { Character, SchoolCode, Spell } from '../types'
import { Field, Modal, NumInput, TextArea, TextInput } from './ui'

type Update = (fn: (c: Character) => Character) => void

const SPELL_CLASSES = CLASSES.filter((k) => k.spellList).map((k) => ({ id: k.spellList!, label: k.name }))
const PAGE = 60

export function SpellBrowser({ c, update, srd, defaultClass, onClose, onOpen }: {
  c: Character
  update: Update
  srd: Spell[] | null
  defaultClass: string
  onClose: () => void
  onOpen: (s: Spell) => void
}) {
  const [q, setQ] = useState('')
  const [level, setLevel] = useState<string>('')
  const [school, setSchool] = useState<string>('')
  const [cls, setCls] = useState(defaultClass)
  const [limit, setLimit] = useState(PAGE)
  const [creating, setCreating] = useState(false)

  const all = useMemo(() => [...c.customSpells, ...(srd ?? [])], [c.customSpells, srd])
  const knownIds = new Set(c.spellcasting.spells.map((k) => k.spellId))
  const results = useMemo(() => {
    const nq = normalizeSearch(q.trim())
    return all
      .filter((s) => (level === '' || s.level === Number(level))
        && (school === '' || s.school === school)
        && (cls === '' || s.custom || s.classes.includes(cls))
        && (nq === '' || normalizeSearch(s.name).includes(nq) || (s.nameEn !== undefined && normalizeSearch(s.nameEn).includes(nq))))
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
  }, [all, q, level, school, cls])

  const toggle = (s: Spell) =>
    update((x) => {
      const has = x.spellcasting.spells.some((k) => k.spellId === s.id)
      const spells = has
        ? x.spellcasting.spells.filter((k) => k.spellId !== s.id)
        : [...x.spellcasting.spells, { spellId: s.id, prepared: false }]
      return { ...x, spellcasting: { ...x.spellcasting, spells } }
    })

  if (creating) {
    return (
      <CustomSpellForm
        onCancel={() => setCreating(false)}
        onSave={(s) => {
          update((x) => ({
            ...x,
            customSpells: [...x.customSpells, s],
            spellcasting: { ...x.spellcasting, spells: [...x.spellcasting.spells, { spellId: s.id, prepared: false }] },
          }))
          setCreating(false)
        }}
      />
    )
  }

  return (
    <Modal title="Ajouter des sorts" onClose={onClose} wide>
      <div className="filters">
        <Field label="Recherche" className="wide"><TextInput value={q} onChange={(v) => { setQ(v); setLimit(PAGE) }} placeholder="ex. boule de feu, soins, fireball…" /></Field>
        <Field label="Niveau">
          <select value={level} onChange={(e) => { setLevel(e.target.value); setLimit(PAGE) }}>
            <option value="">Tous</option>
            {Array.from({ length: 10 }, (_, i) => <option key={i} value={i}>{i === 0 ? 'Mineur' : i}</option>)}
          </select>
        </Field>
        <Field label="École">
          <select value={school} onChange={(e) => { setSchool(e.target.value); setLimit(PAGE) }}>
            <option value="">Toutes</option>
            {Object.entries(SCHOOLS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Classe">
          <select value={cls} onChange={(e) => { setCls(e.target.value); setLimit(PAGE) }}>
            <option value="">Toutes</option>
            {SPELL_CLASSES.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
          </select>
        </Field>
      </div>
      <div className="row space">
        <span className="muted small">{srd ? `${results.length} sort(s)` : 'Chargement…'}</span>
        <button type="button" className="btn small" onClick={() => setCreating(true)}>+ Créer un sort</button>
      </div>
      <ul className="browser-list">
        {results.slice(0, limit).map((s) => {
          const has = knownIds.has(s.id)
          return (
            <li key={s.id}>
              <button type="button" className={`icon-btn add ${has ? 'on' : ''}`} aria-pressed={has}
                aria-label={has ? `Retirer ${s.name}` : `Ajouter ${s.name}`} onClick={() => toggle(s)}>
                {has ? '✓' : '+'}
              </button>
              <button type="button" className="link spell-name" onClick={() => onOpen(s)}>{s.name}</button>
              <span className="muted small">
                {s.level === 0 ? 'Mineur' : `Niv. ${s.level}`} · {SCHOOLS[s.school]}
                {s.concentration ? ' · C' : ''}{s.ritual ? ' · R' : ''}{s.custom ? ' · Perso' : ''}
              </span>
            </li>
          )
        })}
      </ul>
      {results.length > limit && (
        <button type="button" className="btn ghost full" onClick={() => setLimit(limit + PAGE)}>Afficher plus ({results.length - limit} restants)</button>
      )}
      <p className="muted small attribution">
        Sorts issus du System Reference Document 5.2.1 (version française) de Wizards of the Coast LLC, sous licence CC-BY-4.0.
      </p>
    </Modal>
  )
}

function CustomSpellForm({ onSave, onCancel }: { onSave: (s: Spell) => void; onCancel: () => void }) {
  const [s, setS] = useState({
    name: '', level: 1, school: 'evo' as SchoolCode, time: '1 action', range: '', components: 'V, S',
    duration: 'Instantanée', concentration: false, ritual: false, text: '', higher: '', classes: '',
  })
  const set = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) => setS((x) => ({ ...x, [k]: v }))
  const valid = s.name.trim().length > 0
  const submit = () => {
    if (!valid) return
    const para = (t: string) => t.split(/\n{2,}|\n/).map((p) => p.trim()).filter(Boolean).map((p) => ({ p }))
    onSave({
      id: `custom-${uid()}`,
      custom: true,
      name: s.name.trim(),
      level: s.level,
      school: s.school,
      time: s.time,
      range: s.range,
      components: s.components,
      duration: s.duration,
      concentration: s.concentration || undefined,
      ritual: s.ritual || undefined,
      classes: s.classes.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean),
      text: para(s.text),
      higher: s.higher.trim() ? para(s.higher) : undefined,
    })
  }
  return (
    <Modal title="Créer un sort" onClose={onCancel} wide>
      <div className="form-grid">
        <Field label="Nom" className="wide"><TextInput value={s.name} onChange={(v) => set('name', v)} /></Field>
        <Field label="Niveau (0 = mineur)"><NumInput value={s.level} min={0} max={9} onChange={(n) => set('level', n)} /></Field>
        <Field label="École">
          <select value={s.school} onChange={(e) => set('school', e.target.value as SchoolCode)}>
            {Object.entries(SCHOOLS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Temps d’incantation"><TextInput value={s.time} onChange={(v) => set('time', v)} /></Field>
        <Field label="Portée"><TextInput value={s.range} onChange={(v) => set('range', v)} placeholder="18 m / Contact…" /></Field>
        <Field label="Composantes"><TextInput value={s.components} onChange={(v) => set('components', v)} /></Field>
        <Field label="Durée"><TextInput value={s.duration} onChange={(v) => set('duration', v)} /></Field>
        <Field label="Classes (séparées par des virgules)" className="wide"><TextInput value={s.classes} onChange={(v) => set('classes', v)} placeholder="magicien, ensorceleur" /></Field>
        <label className="field check"><input type="checkbox" checked={s.concentration} onChange={(e) => set('concentration', e.target.checked)} /> Concentration</label>
        <label className="field check"><input type="checkbox" checked={s.ritual} onChange={(e) => set('ritual', e.target.checked)} /> Rituel</label>
        <Field label="Description" className="wide"><TextArea value={s.text} onChange={(v) => set('text', v)} rows={6} /></Field>
        <Field label="Aux niveaux supérieurs" className="wide"><TextArea value={s.higher} onChange={(v) => set('higher', v)} rows={2} /></Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn" disabled={!valid} onClick={submit}>Enregistrer et ajouter</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Annuler</button>
      </div>
    </Modal>
  )
}
