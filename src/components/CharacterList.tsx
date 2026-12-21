import { useRef, useState } from 'react'
import { CLASSES } from '../rules'
import { download, exportJSON, importJSON, newCharacter, uid } from '../storage'
import type { Character } from '../types'
import { Field, Modal, TextInput } from './ui'

const fileSafe = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9-_]+/g, '_') || 'personnage'

export function CharacterList({ characters, onOpen, onChange, toast }: {
  characters: Character[]
  onOpen: (id: string) => void
  onChange: (list: Character[]) => void
  toast: (s: string) => void
}) {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [cls, setCls] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const create = () => {
    const c = newCharacter(name.trim() || 'Nouveau personnage', cls)
    onChange([...characters, c])
    setCreating(false)
    setName('')
    setCls('')
    onOpen(c.id)
  }

  const onImport = async (file: File) => {
    try {
      const imported = importJSON(await file.text(), new Set(characters.map((c) => c.id)))
      onChange([...characters, ...imported])
      toast(`${imported.length} personnage(s) importé(s)`)
    } catch (e) {
      toast(`Import impossible : ${e instanceof Error ? e.message : 'fichier invalide'}`)
    }
  }

  const sorted = [...characters].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <div className="list-page">
      <div className="list-actions">
        <button type="button" className="btn" onClick={() => setCreating(true)}>+ Nouveau personnage</button>
        <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>Importer (JSON)</button>
        {characters.length > 0 && (
          <button type="button" className="btn ghost" onClick={() => download(`personnages-${new Date().toISOString().slice(0, 10)}.json`, exportJSON(characters))}>
            Tout exporter
          </button>
        )}
        <input ref={fileRef} type="file" accept="application/json,.json" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = '' }} />
      </div>

      {characters.length === 0 && (
        <div className="empty card">
          <h2>Aucun personnage</h2>
          <p>Crée ton premier personnage ou importe une sauvegarde JSON.</p>
          <p className="muted small">Les données restent dans ce navigateur. Pense à exporter régulièrement pour les sauvegarder ou les passer sur un autre appareil.</p>
        </div>
      )}

      <ul className="char-cards">
        {sorted.map((c) => (
          <li key={c.id} className="card char-card">
            <button type="button" className="char-open" onClick={() => onOpen(c.id)}>
              <span className="char-name">{c.name || 'Sans nom'}</span>
              <span className="muted">
                {[c.species, c.className && `${c.className}${c.subclass ? ` (${c.subclass})` : ''}`, `niveau ${c.level}`].filter(Boolean).join(' · ')}
              </span>
              <span className="small">PV {c.hp.current}/{c.hp.max} · CA {c.armorClass}</span>
            </button>
            <div className="char-tools">
              <button type="button" className="btn ghost small" onClick={() => download(`${fileSafe(c.name)}.json`, exportJSON([c]))}>Exporter</button>
              <button type="button" className="btn ghost small"
                onClick={() => onChange([...characters, { ...structuredClone(c), id: uid(), name: `${c.name} (copie)`, updatedAt: Date.now() }])}>
                Dupliquer
              </button>
              <button type="button" className="btn ghost small danger-text"
                onClick={() => window.confirm(`Supprimer définitivement ${c.name} ? Exporte-le d’abord si tu veux le garder.`) && onChange(characters.filter((x) => x.id !== c.id))}>
                Supprimer
              </button>
            </div>
          </li>
        ))}
      </ul>

      {creating && (
        <Modal title="Nouveau personnage" onClose={() => setCreating(false)}>
          <div className="form-grid one">
            <Field label="Nom"><TextInput value={name} onChange={setName} placeholder="ex. Aria Ventvif" /></Field>
            <Field label="Classe">
              <select value={cls} onChange={(e) => setCls(e.target.value)}>
                <option value="">— Autre / plus tard —</option>
                {CLASSES.map((k) => <option key={k.name} value={k.name}>{k.name}</option>)}
              </select>
            </Field>
          </div>
          <p className="muted small">La classe pré-remplit le dé de vie, les jets de sauvegarde et l’incantation. Tout reste modifiable.</p>
          <div className="modal-actions">
            <button type="button" className="btn" onClick={create}>Créer</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
