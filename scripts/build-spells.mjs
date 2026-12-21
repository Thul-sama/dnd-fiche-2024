// Convertit les sorts du SRD 5.2.1 (format JSON de bankenichi/srd-5.2.1, CC-BY-4.0)
// en un fichier compact utilisé par l'appli : src/data/srd-spells.json
//
// Usage : node scripts/build-spells.mjs <chemin/vers/spells-xphb.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const input = process.argv[2]
if (!input) {
  console.error('Usage : node scripts/build-spells.mjs <spells-xphb.json>')
  process.exit(1)
}

const SCHOOLS = { A: 'abj', C: 'inv', D: 'div', E: 'enc', V: 'evo', I: 'ill', N: 'nec', T: 'tra' }
const CLASSES = {
  Bard: 'barde', Cleric: 'clerc', Druid: 'druide', Paladin: 'paladin',
  Ranger: 'rodeur', Sorcerer: 'ensorceleur', Warlock: 'occultiste', Wizard: 'magicien',
}

const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`

// Nettoie les balises 5etools du type {@filter Beast|bestiary|...}
const clean = (s) => s.replace(/\{@\w+ ([^|}]*)[^}]*\}/g, '$1')

function time(t) {
  const n = t.number
  switch (t.unit) {
    case 'action': return plural(n, 'action', 'actions')
    case 'bonus': return plural(n, 'action bonus', 'actions bonus')
    case 'reaction': return plural(n, 'réaction', 'réactions')
    case 'minute': return plural(n, 'minute', 'minutes')
    case 'hour': return plural(n, 'heure', 'heures')
    default: return `${n} ${t.unit}`
  }
}

function range(r) {
  const d = r.distance ?? {}
  const dist = () => {
    switch (d.type) {
      case 'feet': return `${d.amount} ft`
      case 'miles': return plural(d.amount, 'mile', 'miles')
      case 'self': return 'Personnelle'
      case 'touch': return 'Contact'
      case 'sight': return 'Vue'
      case 'unlimited': return 'Illimitée'
      default: return 'Spéciale'
    }
  }
  switch (r.type) {
    case 'point': return dist()
    case 'special': return 'Spéciale'
    case 'emanation': return `Personnelle (émanation ${dist()})`
    case 'cone': return `Personnelle (cône ${dist()})`
    case 'line': return `Personnelle (ligne ${dist()})`
    case 'cube': return `Personnelle (cube ${dist()})`
    case 'sphere': return `Personnelle (sphère ${dist()})`
    default: return dist()
  }
}

function duration(d) {
  switch (d.type) {
    case 'instant': return 'Instantanée'
    case 'permanent': return d.ends?.includes('trigger') ? 'Jusqu’à dissipation ou déclenchement' : 'Jusqu’à dissipation'
    case 'special': return 'Spéciale'
    case 'timed': {
      const { type, amount } = d.duration
      const unit = {
        round: ['round', 'rounds'], minute: ['minute', 'minutes'],
        hour: ['heure', 'heures'], day: ['jour', 'jours'],
      }[type] ?? [type, type]
      const txt = plural(amount, unit[0], unit[1])
      return d.concentration ? `Concentration, jusqu’à ${txt}` : txt
    }
    default: return d.type
  }
}

function components(c) {
  const parts = []
  if (c.v) parts.push('V')
  if (c.s) parts.push('S')
  if (c.m) parts.push(`M (${typeof c.m === 'string' ? c.m : c.m.text})`)
  return parts.join(', ')
}

function cell(c) {
  if (typeof c === 'string') return clean(c)
  if (typeof c === 'number') return String(c)
  if (c?.roll) return c.roll.exact !== undefined ? String(c.roll.exact) : `${c.roll.min}–${c.roll.max}`
  throw new Error(`Cellule non gérée : ${JSON.stringify(c)}`)
}

// Blocs de texte : { p } paragraphe, { h, p } paragraphe titré, { ul }, { table }
function blocks(entries, out = []) {
  for (const e of entries ?? []) {
    if (typeof e === 'string') out.push({ p: clean(e) })
    else if (e.type === 'entries') {
      const inner = blocks(e.entries)
      if (e.name && inner[0]?.p !== undefined && !inner[0].h) inner[0] = { h: clean(e.name), p: inner[0].p }
      else if (e.name) out.push({ h: clean(e.name), p: '' })
      out.push(...inner)
    } else if (e.type === 'list') {
      out.push({
        ul: e.items.map((it) =>
          typeof it === 'string' ? clean(it) : `${it.name ? clean(it.name) + ' ' : ''}${(it.entries ?? [it.entry]).filter(Boolean).map(clean).join(' ')}`,
        ),
      })
    } else if (e.type === 'item') {
      out.push({ h: clean(e.name), p: (e.entries ?? [e.entry]).filter(Boolean).map(clean).join(' ') })
    } else if (e.type === 'table') {
      out.push({
        table: {
          caption: e.caption ? clean(e.caption) : undefined,
          head: (e.colLabels ?? []).map(clean),
          rows: e.rows.map((r) => r.map(cell)),
        },
      })
    } else {
      throw new Error(`Bloc non géré : ${e.type}`)
    }
  }
  return out
}

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const src = JSON.parse(readFileSync(input, 'utf8')).spell
const spells = src.map((s) => {
  const out = {
    id: `srd-${slug(s.name)}`,
    name: s.name,
    level: s.level,
    school: SCHOOLS[s.school],
    time: s.time.map(time).join(' ou ') + (s.time[0].condition ? `, ${s.time[0].condition}` : ''),
    range: range(s.range),
    components: components(s.components),
    duration: s.duration.map(duration).join(' ou '),
    concentration: s.duration.some((d) => d.concentration) || undefined,
    ritual: s.meta?.ritual || undefined,
    classes: (s.class ?? []).map((c) => CLASSES[c.name]).filter(Boolean),
    text: blocks(s.entries),
  }
  if (s.entriesHigherLevel) out.higher = blocks(s.entriesHigherLevel)
  if (!out.school) throw new Error(`École inconnue pour ${s.name}`)
  return out
})
spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))

const dest = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'srd-spells.json')
writeFileSync(dest, JSON.stringify(spells))
console.log(`${spells.length} sorts écrits dans ${dest}`)
