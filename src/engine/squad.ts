import { athleteValue } from '../sports'
import type { Athlete, Formation, LiveSport } from '../sports/types'

/**
 * Squad Battle scoring, shared by Auction, Draft and Career Challenges, for any sport.
 * A lineup is one athlete (or null) per formation slot.
 */

export type Lineup = (Athlete | null)[]

export interface SquadScore {
  total: number
  quality: number
  balance: number
  chemistry: number
  tactics: number
  /** Only for modes with money (auctions); null otherwise. */
  efficiency: number | null
  notes: string[]
}

export const SCORE_WEIGHTS = { quality: 0.4, balance: 0.2, chemistry: 0.15, tactics: 0.15, efficiency: 0.1 }

const clamp = (n: number) => Math.max(0, Math.min(100, n))
/** Rating 70 → 0, 99 → 100. */
const ratingScore = (r: number) => clamp(((r - 70) / 29) * 100)

/** 1 = natural position, 0.8 = can play there, 0.4 = out of position. */
export function slotFit(a: Athlete, slot: string): number {
  if (a.positions[0] === slot) return 1
  if (a.positions.includes(slot)) return 0.8
  return 0.4
}

export function formationById(sport: LiveSport, id: string): Formation {
  return sport.squad.formations.find((f) => f.id === id) ?? sport.squad.formations[0]
}

export function evaluateSquad(sport: LiveSport, formation: Formation, lineup: Lineup, spent?: number): SquadScore {
  const notes: string[] = []
  const filled = lineup.filter((a): a is Athlete => !!a)
  const empty = formation.slots.length - filled.length
  if (empty > 0) notes.push(`${empty} empty slot${empty > 1 ? 's' : ''}`)

  // Quality: average rating, with empty slots counting as a 60.
  const avg = (filled.reduce((s, a) => s + a.rating, 0) + empty * 60) / formation.slots.length
  const quality = ratingScore(avg)

  // Balance: is everyone playing a position they can play?
  const fits = formation.slots.map((slot, i) => (lineup[i] ? slotFit(lineup[i]!, slot) : 0))
  const balance = clamp((fits.reduce((s, f) => s + f, 0) / formation.slots.length) * 100)
  const outOfPosition = formation.slots.filter((slot, i) => lineup[i] && slotFit(lineup[i]!, slot) < 0.8).length
  if (outOfPosition) notes.push(`${outOfPosition} out of position`)

  // Chemistry: links between players who share a team (strong) or a nation (weak).
  let links = 0
  const teamCounts = new Map<string, number>()
  for (const a of filled) teamCounts.set(a.team, (teamCounts.get(a.team) ?? 0) + 1)
  for (const a of filled) {
    const teammates = Math.min(sport.squad.chemistryCap, (teamCounts.get(a.team) ?? 1)) - 1
    const compatriots = filled.filter((b) => b !== a && b.nation === a.nation && b.team !== a.team).length
    // Shared nation is a weak link (capped at 1), so an all-USA five isn't automatic 100 chemistry.
    links += Math.min(3, teammates * 1.5 + Math.min(1, compatriots * 0.35))
  }
  const chemistry = filled.length ? clamp((links / (formation.slots.length * 3)) * 100) : 0
  const bestTeam = [...teamCounts.entries()].sort((x, y) => y[1] - x[1])[0]
  if (bestTeam && bestTeam[1] >= 3) notes.push(`${bestTeam[1]} ${bestTeam[0]} players link up`)

  // Tactics: a team is only as strong as its weakest unit.
  const units = new Map<string, number[]>()
  formation.slots.forEach((slot, i) => {
    const a = lineup[i]
    const r = a ? a.rating * (slotFit(a, slot) === 0.4 ? 0.9 : 1) : 60
    units.set(slot, [...(units.get(slot) ?? []), r])
  })
  const unitAvgs = [...units.entries()].map(([slot, rs]) => ({ slot, avg: rs.reduce((s, r) => s + r, 0) / rs.length }))
  const weakest = unitAvgs.sort((x, y) => x.avg - y.avg)[0]
  const tactics = clamp(ratingScore(weakest.avg) * 0.7 + quality * 0.3)
  const posLabel = sport.positions.find((p) => p.id === weakest.slot)?.label ?? weakest.slot
  if (filled.length && unitAvgs.length > 1) notes.push(`Weakest unit: ${posLabel.toLowerCase()}s`)

  // Efficiency: BK value you got per $ spent. Paying exactly value = 50.
  let efficiency: number | null = null
  if (spent !== undefined) {
    const value = filled.reduce((s, a) => s + athleteValue(a), 0)
    efficiency = filled.length ? clamp((value / Math.max(1, spent)) * 50) : 0
    if (efficiency >= 70) notes.push('Great value for money')
  }

  const w = SCORE_WEIGHTS
  const weighted =
    efficiency === null
      ? (quality * w.quality + balance * w.balance + chemistry * w.chemistry + tactics * w.tactics) / (1 - w.efficiency)
      : quality * w.quality + balance * w.balance + chemistry * w.chemistry + tactics * w.tactics + efficiency * w.efficiency
  return { total: Math.round(weighted * 10) / 10, quality: Math.round(quality), balance: Math.round(balance), chemistry: Math.round(chemistry), tactics: Math.round(tactics), efficiency: efficiency === null ? null : Math.round(efficiency), notes }
}

/** Greedy lineup: natural positions first, then alternates, then out of position; best rating wins ties. */
export function autoLineup(formation: Formation, squad: Athlete[]): Lineup {
  const lineup: Lineup = formation.slots.map(() => null)
  const used = new Set<string>()
  const pairs = formation.slots.flatMap((slot, i) => squad.map((a) => ({ i, a, score: slotFit(a, slot) * 1000 + a.rating })))
  pairs.sort((x, y) => y.score - x.score)
  for (const { i, a } of pairs) {
    if (lineup[i] || used.has(a.id)) continue
    lineup[i] = a
    used.add(a.id)
  }
  return lineup
}

/** Tries every formation and returns the best-scoring auto lineup. */
export function bestLineup(sport: LiveSport, squad: Athlete[], spent?: number) {
  return sport.squad.formations
    .map((formation) => {
      const lineup = autoLineup(formation, squad)
      return { formation, lineup, score: evaluateSquad(sport, formation, lineup, spent) }
    })
    .sort((x, y) => y.score.total - x.score.total)[0]
}

/** How many more players of each position a squad needs to fill the sport's default formation. */
export function positionNeeds(sport: LiveSport, squad: Athlete[]): Map<string, number> {
  const needs = new Map<string, number>()
  for (const slot of sport.squad.formations[0].slots) needs.set(slot, (needs.get(slot) ?? 0) + 1)
  // Assign the least flexible players first.
  for (const a of [...squad].sort((x, y) => x.positions.length - y.positions.length)) {
    const pos = a.positions.find((p) => (needs.get(p) ?? 0) > 0)
    if (pos) needs.set(pos, needs.get(pos)! - 1)
  }
  return needs
}
