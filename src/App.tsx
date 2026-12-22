import { useCallback, useEffect, useRef, useState } from 'react'
import { CharacterList } from './components/CharacterList'
import { CombatTab } from './components/CombatTab'
import { FeaturesTab } from './components/FeaturesTab'
import { SheetTab } from './components/SheetTab'
import { SpellsTab } from './components/SpellsTab'
import { Modal } from './components/ui'
import { longRest, shortRest } from './rules'
import { load, save, type AppData } from './storage'
import type { Character } from './types'

type Tab = 'sheet' | 'combat' | 'spells' | 'features'
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'sheet', label: 'Fiche', icon: '📜' },
  { key: 'combat', label: 'Combat', icon: '⚔️' },
  { key: 'spells', label: 'Sorts', icon: '✨' },
  { key: 'features', label: 'Capacités', icon: '🎒' },
]

export default function App() {
  const [data, setData] = useState<AppData>(load)
  const [tab, setTab] = useState<Tab>('combat')
  const [rest, setRest] = useState<'short' | 'long' | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    try {
      save(data)
    } catch {
      setToastMsg('Sauvegarde impossible : stockage du navigateur plein ou désactivé.')
    }
  }, [data])

  const toast = useCallback((msg: string) => {
    setToastMsg(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 3500)
  }, [])

  const active = data.characters.find((c) => c.id === data.activeId) ?? null

  const update = useCallback((fn: (c: Character) => Character) => {
    setData((d) => ({
      ...d,
      characters: d.characters.map((c) => (c.id === d.activeId ? { ...fn(c), updatedAt: Date.now() } : c)),
    }))
  }, [])

  const open = (id: string | null) => {
    setData((d) => ({ ...d, activeId: id }))
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <header className="topbar">
        {active ? (
          <>
            <button type="button" className="icon-btn" onClick={() => open(null)} aria-label="Retour à la liste des personnages">←</button>
            <div className="topbar-title">
              <strong>{active.name || 'Sans nom'}</strong>
              <span className="muted small">
                {[active.className, `niv. ${active.level}`].filter(Boolean).join(' · ')} · PV {active.hp.current}/{active.hp.max}
                {active.hp.temp > 0 ? ` (+${active.hp.temp})` : ''} · CA {active.armorClass}
              </span>
            </div>
            <div className="topbar-actions">
              <button type="button" className="btn small ghost" onClick={() => setRest('short')}>Repos court</button>
              <button type="button" className="btn small ghost" onClick={() => setRest('long')}>Repos long</button>
            </div>
          </>
        ) : (
          <div className="topbar-title"><strong>Fiches D&amp;D 2024</strong><span className="muted small">Mes personnages</span></div>
        )}
      </header>

      {active && (
        <nav className="tabs" aria-label="Sections de la fiche">
          {TABS.map((t) => (
            <button key={t.key} type="button" className={`tab ${tab === t.key ? 'active' : ''}`} aria-current={tab === t.key ? 'page' : undefined}
              onClick={() => { setTab(t.key); window.scrollTo(0, 0) }}>
              <span className="tab-icon" aria-hidden="true">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      )}

      <main className="content">
        {!active && (
          <CharacterList characters={data.characters} toast={toast} onOpen={open}
            onChange={(characters) => setData((d) => ({ ...d, characters }))} />
        )}
        {active && tab === 'sheet' && <SheetTab c={active} update={update} />}
        {active && tab === 'combat' && <CombatTab c={active} update={update} toast={toast} />}
        {active && tab === 'spells' && <SpellsTab c={active} update={update} toast={toast} />}
        {active && tab === 'features' && <FeaturesTab c={active} update={update} />}
      </main>

      {!active && (
        <footer className="footer muted small">
          Cette œuvre inclut du matériel issu du System Reference Document 5.2.1 (« SRD 5.2.1 ») de Wizards of the
          Coast LLC, disponible à l’adresse <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noreferrer">https://www.dndbeyond.com/srd</a>.
          Le SRD 5.2.1 est régi par la Licence Creative Commons Attribution 4.0 International, disponible à l’adresse{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noreferrer">https://creativecommons.org/licenses/by/4.0/legalcode</a>.
          Outil non officiel, non affilié à Wizards of the Coast.
        </footer>
      )}

      {active && rest === 'short' && (
        <Modal title="Repos court" onClose={() => setRest(null)}>
          <p>Le repos court récupère :</p>
          <ul>
            <li>les emplacements de magie de pacte ;</li>
            <li>les capacités marquées « Repos court ».</li>
          </ul>
          <p className="muted small">
            Pour récupérer des PV, dépense des dés de vie dans l’onglet Combat ({active.level - active.hitDice.used} restant(s)).
          </p>
          <div className="modal-actions">
            <button type="button" className="btn" onClick={() => { update(shortRest); setRest(null); toast('Repos court terminé') }}>Terminer le repos court</button>
            <button type="button" className="btn ghost" onClick={() => { setRest(null); setTab('combat') }}>Dépenser des dés de vie</button>
          </div>
        </Modal>
      )}
      {active && rest === 'long' && (
        <Modal title="Repos long" onClose={() => setRest(null)}>
          <p>Le repos long (règles 2024) :</p>
          <ul>
            <li>remet les PV au maximum et retire les PV temporaires ;</li>
            <li>rend tous les dés de vie dépensés ;</li>
            <li>récupère tous les emplacements de sorts et les capacités « Repos court » et « Repos long » ;</li>
            <li>réduit l’Épuisement de 1 et remet à zéro les jets contre la mort et la concentration.</li>
          </ul>
          <div className="modal-actions">
            <button type="button" className="btn" onClick={() => { update(longRest); setRest(null); toast('Repos long terminé') }}>Terminer le repos long</button>
          </div>
        </Modal>
      )}

      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </div>
  )
}
