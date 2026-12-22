import { useMemo, useState } from 'react'
import { ABILITIES, CLASSES, SCHOOLS, findClass, modifier, signed, spellAttack, spellSaveDC } from '../rules'
import { recomputeSlots } from '../storage'
import { levelLabel, spellIndex, useSrdSpells } from '../spells'
import type { Ability, CasterType, Character, KnownSpell, Spell } from '../types'
import { SpellBrowser } from './SpellBrowser'
import { Blocks, Field, Modal, NumInput, Pips, Section } from './ui'

type Update = (fn: (c: Character) => Character) => void

const CASTER_LABEL: Record<CasterType, string> = {
  none: 'Aucun / manuel',
  full: 'Lanceur complet',
  half: 'Demi-lanceur',
  pact: 'Magie de pacte',
}

export function SpellsTab({ c, update, toast }: { c: Character; update: Update; toast: (s: string) => void }) {
  const srd = useSrdSpells()
  const index = useMemo(() => spellIndex(srd, c), [srd, c])
  const [browsing, setBrowsing] = useState(false)
  const [detail, setDetail] = useState<Spell | null>(null)
  const [preparedOnly, setPreparedOnly] = useState(false)
  const sc = c.spellcasting
  const dc = spellSaveDC(c)
  const atk = spellAttack(c)

  const setSc = (patch: Partial<Character['spellcasting']>) =>
    update((x) => ({ ...x, spellcasting: { ...x.spellcasting, ...patch } }))
  const setKnown = (spellId: string, patch: Partial<KnownSpell>) =>
    setSc({ spells: sc.spells.map((k) => (k.spellId === spellId ? { ...k, ...patch } : k)) })

  const known = sc.spells
    .map((k) => ({ k, s: index.get(k.spellId) }))
    .filter((x): x is { k: KnownSpell; s: Spell } => !!x.s)
    .filter(({ k, s }) => !preparedOnly || s.level === 0 || k.prepared || k.always)
    .sort((a, b) => a.s.level - b.s.level || a.s.name.localeCompare(b.s.name))
  const byLevel = new Map<number, typeof known>()
  for (const x of known) byLevel.set(x.s.level, [...(byLevel.get(x.s.level) ?? []), x])
  const preparedCount = sc.spells.filter((k) => k.prepared && (index.get(k.spellId)?.level ?? 0) > 0).length
  const missing = srd ? sc.spells.filter((k) => !index.has(k.spellId)).length : 0

  /** Lance un sort : consomme un emplacement du niveau choisi (ou de pacte) et note la concentration. */
  const cast = (s: Spell, slotLevel: number | 'pact') => {
    update((x) => {
      const scx = x.spellcasting
      const next = slotLevel === 'pact'
        ? { ...scx, pact: { ...scx.pact, used: scx.pact.used + 1 } }
        : { ...scx, slots: scx.slots.map((sl, i) => (i === slotLevel - 1 ? { ...sl, used: sl.used + 1 } : sl)) }
      return { ...x, spellcasting: next, concentration: s.concentration ? s.name : x.concentration }
    })
    toast(`${s.name} lancé${slotLevel === 'pact' ? ' (emplacement de pacte)' : slotLevel > 0 ? ` au niveau ${slotLevel}` : ''}${s.concentration ? ' · concentration' : ''}`)
    setDetail(null)
  }

  return (
    <div className="grid">
      <Section title="Incantation" className="span-2">
        <div className="row wrap">
          <Field label="Caractéristique">
            <select value={sc.ability ?? ''} onChange={(e) => setSc({ ability: (e.target.value || null) as Ability | null })}>
              <option value="">—</option>
              {ABILITIES.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
            </select>
          </Field>
          <Field label="Type de lanceur">
            <select
              value={sc.casterType}
              onChange={(e) => update((x) => recomputeSlots({ ...x, spellcasting: { ...x.spellcasting, casterType: e.target.value as CasterType } }))}
            >
              {Object.entries(CASTER_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <div className="stat"><span className="field-label">DD des sorts</span><span className="stat-value">{dc ?? '—'}</span></div>
          <div className="stat"><span className="field-label">Attaque de sort</span><span className="stat-value">{atk !== null ? signed(atk) : '—'}</span></div>
          {sc.ability && <div className="stat"><span className="field-label">Mod.</span><span className="stat-value">{signed(modifier(c.abilities[sc.ability]))}</span></div>}
        </div>
        {sc.casterType !== 'none' && (
          <p className="muted small">
            Emplacements calculés depuis le niveau {c.level}. Tu peux corriger les maximums à la main (multiclassage, dons…).
          </p>
        )}
      </Section>

      <Section title="Emplacements de sorts" className="span-2">
        <div className="slots">
          {sc.slots.map((sl, i) => (sl.max > 0 || sc.casterType === 'none') && (
            <div key={i} className="slot-row">
              <span className="slot-level">Niv. {i + 1}</span>
              <Pips label={`Emplacement niveau ${i + 1} utilisé`} total={sl.max} filled={sl.used}
                onChange={(n) => setSc({ slots: sc.slots.map((s, j) => (j === i ? { ...s, used: n } : s)) })} />
              <span className="slot-count">{sl.max - sl.used}/{sl.max}</span>
              <NumInput label={`Maximum niveau ${i + 1}`} className="tiny" value={sl.max} min={0} max={9}
                onChange={(n) => setSc({ slots: sc.slots.map((s, j) => (j === i ? { max: n, used: Math.min(s.used, n) } : s)) })} />
            </div>
          ))}
          {(sc.casterType === 'pact' || sc.pact.max > 0) && (
            <div className="slot-row pact">
              <span className="slot-level">Pacte (niv. {sc.pact.level})</span>
              <Pips label="Emplacement de pacte utilisé" total={sc.pact.max} filled={sc.pact.used}
                onChange={(n) => setSc({ pact: { ...sc.pact, used: n } })} />
              <span className="slot-count">{sc.pact.max - sc.pact.used}/{sc.pact.max}</span>
              <NumInput label="Nombre d’emplacements de pacte" className="tiny" value={sc.pact.max} min={0} max={4}
                onChange={(n) => setSc({ pact: { ...sc.pact, max: n, used: Math.min(sc.pact.used, n) } })} />
            </div>
          )}
        </div>
        <p className="muted small">Une case pleine = emplacement dépensé. Le repos long les récupère (le repos court récupère ceux de pacte).</p>
      </Section>

      <Section
        title={`Sorts (${sc.spells.length})`}
        className="span-2"
        actions={
          <>
            <label className="small toggle"><input type="checkbox" checked={preparedOnly} onChange={(e) => setPreparedOnly(e.target.checked)} /> Préparés seulement</label>
            <button type="button" className="btn small" onClick={() => setBrowsing(true)}>+ Ajouter des sorts</button>
          </>
        }
      >
        <p className="muted small">{preparedCount} sort(s) de niveau 1+ préparé(s).</p>
        {!srd && <p className="muted">Chargement de la base de sorts…</p>}
        {missing > 0 && <p className="warn small">{missing} sort(s) introuvable(s) dans la base.</p>}
        {srd && sc.spells.length === 0 && <p className="muted">Aucun sort. Utilise « Ajouter des sorts » pour piocher dans la base SRD ou créer les tiens.</p>}
        {[...byLevel.entries()].map(([lvl, list]) => (
          <div key={lvl} className="spell-group">
            <h3>{levelLabel(lvl)}</h3>
            <ul className="spell-list">
              {list.map(({ k, s }) => (
                <li key={s.id} className={k.prepared || k.always || s.level === 0 ? 'prepared' : ''}>
                  {s.level > 0 ? (
                    <input type="checkbox" aria-label={`Préparer ${s.name}`} title={k.always ? 'Toujours préparé' : 'Préparé'}
                      checked={k.prepared || !!k.always} disabled={k.always}
                      onChange={(e) => setKnown(s.id, { prepared: e.target.checked })} />
                  ) : <span className="cantrip-dot" aria-hidden="true">◆</span>}
                  <button type="button" className="link spell-name" onClick={() => setDetail(s)}>{s.name}</button>
                  <span className="badges">
                    {s.concentration && <abbr className="badge" title="Concentration">C</abbr>}
                    {s.ritual && <abbr className="badge" title="Rituel">R</abbr>}
                    {s.custom && <abbr className="badge" title="Sort personnalisé">Perso</abbr>}
                  </span>
                  <span className="muted small spell-meta">{s.time} · {s.range}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Section>

      {browsing && (
        <SpellBrowser c={c} update={update} srd={srd} defaultClass={findClass(c.className)?.spellList ?? ''} onClose={() => setBrowsing(false)} onOpen={setDetail} />
      )}
      {detail && (
        <SpellDetail
          spell={detail}
          c={c}
          known={sc.spells.find((k) => k.spellId === detail.id)}
          onClose={() => setDetail(null)}
          onCast={cast}
          onToggleAlways={(v) => setKnown(detail.id, { always: v })}
          onRemove={() => { setSc({ spells: sc.spells.filter((k) => k.spellId !== detail.id) }); setDetail(null) }}
          onAdd={() => setSc({ spells: [...sc.spells, { spellId: detail.id, prepared: false }] })}
        />
      )}
    </div>
  )
}

function SpellDetail({ spell: s, c, known, onClose, onCast, onRemove, onAdd, onToggleAlways }: {
  spell: Spell
  c: Character
  known?: KnownSpell
  onClose: () => void
  onCast: (s: Spell, level: number | 'pact') => void
  onRemove: () => void
  onAdd: () => void
  onToggleAlways: (v: boolean) => void
}) {
  const sc = c.spellcasting
  const castable = sc.slots
    .map((sl, i) => ({ level: i + 1, left: sl.max - sl.used }))
    .filter((x) => x.level >= s.level && x.left > 0)
  const pactOk = s.level > 0 && sc.pact.max - sc.pact.used > 0 && sc.pact.level >= s.level
  return (
    <Modal title={s.name} onClose={onClose}>
      {s.nameEn && <p className="muted small spell-en">VO : {s.nameEn}</p>}
      <p className="spell-sub">
        {s.level === 0 ? `Sort mineur · ${SCHOOLS[s.school]}` : `${SCHOOLS[s.school]} de niveau ${s.level}`}
        {s.ritual && ' (rituel)'}
      </p>
      <dl className="spell-props">
        <dt>Incantation</dt><dd>{s.time}</dd>
        <dt>Portée</dt><dd>{s.range}</dd>
        <dt>Composantes</dt><dd>{s.components}</dd>
        <dt>Durée</dt><dd>{s.duration}</dd>
        {s.classes.length > 0 && <><dt>Classes</dt><dd className="capitalize">{s.classes.map((id) => CLASSES.find((k) => k.spellList === id)?.name ?? id).join(', ')}</dd></>}
      </dl>
      <div className="spell-text">
        <Blocks blocks={s.text} />
        {s.higher && <Blocks blocks={s.higher} />}
        {s.stat && <div className="statblock"><Blocks blocks={s.stat} /></div>}
      </div>
      <div className="modal-actions">
        {known ? (
          <>
            {s.level === 0 ? (
              <button type="button" className="btn" onClick={() => onCast(s, 0)}>Lancer</button>
            ) : (
              <>
                {castable.map((x) => (
                  <button key={x.level} type="button" className="btn" onClick={() => onCast(s, x.level)}>
                    Lancer niv. {x.level} <span className="muted">({x.left})</span>
                  </button>
                ))}
                {pactOk && <button type="button" className="btn" onClick={() => onCast(s, 'pact')}>Lancer (pacte, niv. {sc.pact.level})</button>}
                {s.ritual && <button type="button" className="btn ghost" onClick={() => onCast(s, 0)}>En rituel (+10 min)</button>}
                {castable.length === 0 && !pactOk && <span className="muted small">Plus d’emplacement disponible.</span>}
              </>
            )}
            {s.level > 0 && (
              <label className="small toggle">
                <input type="checkbox" checked={!!known.always} onChange={(e) => onToggleAlways(e.target.checked)} /> Toujours préparé
              </label>
            )}
            <button type="button" className="btn ghost danger-text" onClick={onRemove}>Retirer de la fiche</button>
          </>
        ) : (
          <button type="button" className="btn" onClick={onAdd}>Ajouter à la fiche</button>
        )}
      </div>
    </Modal>
  )
}
