import type { Athlete } from './types'

type Row = [name: string, positions: string, rating: number, team: string, nation: string, born: number, era: Athlete['era']]

/** Compact table → Athlete objects with stable ids ("fb-erling-haaland"). */
export function athletes(prefix: string, rows: Row[]): Athlete[] {
  const out = rows.map(([name, positions, rating, team, nation, born, era]) => ({
    id: `${prefix}-${slug(name)}`,
    name,
    positions: positions.split('/'),
    rating,
    team,
    nation,
    born,
    era,
  }))
  const ids = new Set(out.map((a) => a.id))
  if (ids.size !== out.length) throw new Error(`Duplicate athlete id in ${prefix}`)
  return out
}

export function slug(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ø/g, 'o')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
