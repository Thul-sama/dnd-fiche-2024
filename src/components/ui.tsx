import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { TextBlock } from '../types'

/** Champ numérique qui accepte une saisie temporairement vide sans casser la valeur. */
export function NumInput({
  value, onChange, min, max, className, label, ...rest
}: {
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  className?: string
  label?: string
  id?: string
}) {
  const [text, setText] = useState(String(value))
  // Resynchronise le texte quand la valeur change de l'extérieur (repos, dégâts…)
  const [prev, setPrev] = useState(value)
  if (prev !== value) {
    setPrev(value)
    setText(String(value))
  }
  const commit = (t: string) => {
    let n = parseInt(t, 10)
    if (Number.isNaN(n)) n = min ?? 0
    if (min !== undefined) n = Math.max(min, n)
    if (max !== undefined) n = Math.min(max, n)
    onChange(n)
    setText(String(n))
  }
  return (
    <input
      {...rest}
      aria-label={label}
      className={`num ${className ?? ''}`}
      type="number"
      inputMode="numeric"
      value={text}
      min={min}
      max={max}
      onChange={(e) => {
        setText(e.target.value)
        const n = parseInt(e.target.value, 10)
        if (!Number.isNaN(n) && (min === undefined || n >= min) && (max === undefined || n <= max)) onChange(n)
      }}
      onBlur={(e) => commit(e.target.value)}
      onFocus={(e) => e.target.select()}
    />
  )
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`field ${className ?? ''}`}>
      <span className="field-label">{label}</span>
      {children}
    </label>
  )
}

export function TextInput({ value, onChange, placeholder, list }: {
  value: string; onChange: (s: string) => void; placeholder?: string; list?: string
}) {
  return <input type="text" value={value} placeholder={placeholder} list={list} onChange={(e) => onChange(e.target.value)} />
}

export function TextArea({ value, onChange, placeholder, rows = 6 }: {
  value: string; onChange: (s: string) => void; placeholder?: string; rows?: number
}) {
  return <textarea value={value} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
}

export function Section({ title, children, actions, className }: {
  title: string; children: ReactNode; actions?: ReactNode; className?: string
}) {
  return (
    <section className={`card ${className ?? ''}`}>
      <header className="card-head">
        <h2>{title}</h2>
        {actions && <div className="card-actions">{actions}</div>}
      </header>
      {children}
    </section>
  )
}

/** Rangée de cases à cocher (emplacements, jets contre la mort, usages…). Cliquer sur la n-ième case règle la valeur à n. */
export function Pips({ total, filled, onChange, label, variant }: {
  total: number; filled: number; onChange: (n: number) => void; label: string; variant?: 'danger' | 'success'
}) {
  if (total <= 0) return <span className="muted">—</span>
  return (
    <div className="pips" role="group" aria-label={label}>
      {Array.from({ length: total }, (_, i) => {
        const on = i < filled
        return (
          <button
            key={i}
            type="button"
            className={`pip ${on ? 'on' : ''} ${variant ?? ''}`}
            aria-pressed={on}
            aria-label={`${label} ${i + 1}`}
            onClick={() => onChange(on && i === filled - 1 ? i : i + 1)}
          />
        )
      })}
    </div>
  )
}

// Pile des modales ouvertes : Échap ne ferme que celle du dessus.
const modalStack: symbol[] = []

export function Modal({ title, onClose, children, wide }: {
  title: string; onClose: () => void; children: ReactNode; wide?: boolean
}) {
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  useEffect(() => {
    const me = Symbol('modal')
    modalStack.push(me)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && modalStack.at(-1) === me && closeRef.current()
    window.addEventListener('keydown', onKey)
    document.body.classList.add('modal-open')
    return () => {
      window.removeEventListener('keydown', onKey)
      modalStack.splice(modalStack.indexOf(me), 1)
      if (modalStack.length === 0) document.body.classList.remove('modal-open')
    }
  }, [])
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fermer">✕</button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export function Blocks({ blocks }: { blocks: TextBlock[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if ('ul' in b) return <ul key={i}>{b.ul.map((li, j) => <li key={j}>{li}</li>)}</ul>
        if ('table' in b)
          return (
            <div key={i} className="table-wrap">
              <table>
                {b.table.caption && <caption>{b.table.caption}</caption>}
                {b.table.head.length > 0 && (
                  <thead><tr>{b.table.head.map((h, j) => <th key={j}>{h}</th>)}</tr></thead>
                )}
                <tbody>
                  {b.table.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}
                </tbody>
              </table>
            </div>
          )
        return (
          <p key={i}>
            {b.h && <strong>{b.p ? `${b.h}. ` : b.h}</strong>}
            {b.p}
          </p>
        )
      })}
    </>
  )
}
