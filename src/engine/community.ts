import type { GoatList, PredictionEvent } from '../sports/types'

// ---------------------------------------------------------------- GOAT rankings

export const GOAT_MAX_ITEMS = 10

export interface GoatEntry {
  id: string
  label: string
  points: number
  votes: number
  /** Average position among ballots that included it (1 = top). */
  avgRank: number
}

/** Borda count: #1 on a ballot gets 10 points, #10 gets 1. Unknown ids are ignored. */
export function aggregateGoat(list: GoatList, ballots: string[][]): GoatEntry[] {
  const valid = new Map(list.items.map((i) => [i.id, i.label]))
  const tally = new Map<string, { points: number; votes: number; rankSum: number }>()
  for (const ballot of ballots) {
    const seen = new Set<string>()
    ballot.slice(0, GOAT_MAX_ITEMS).forEach((id, i) => {
      if (!valid.has(id) || seen.has(id)) return
      seen.add(id)
      const t = tally.get(id) ?? { points: 0, votes: 0, rankSum: 0 }
      t.points += GOAT_MAX_ITEMS - i
      t.votes += 1
      t.rankSum += i + 1
      tally.set(id, t)
    })
  }
  return [...tally.entries()]
    .map(([id, t]) => ({ id, label: valid.get(id)!, points: t.points, votes: t.votes, avgRank: Math.round((t.rankSum / t.votes) * 10) / 10 }))
    .sort((x, y) => y.points - x.points || x.avgRank - y.avgRank)
}

// ---------------------------------------------------------------- predictions

export interface PredictionPick {
  winner: string
  score?: [number, number]
}

export function isLocked(e: PredictionEvent, now = Date.now()): boolean {
  return now >= Date.parse(e.lockAt)
}

export function validatePick(e: PredictionEvent, pick: unknown): PredictionPick | string {
  if (typeof pick !== 'object' || pick === null) return 'Missing prediction'
  const p = pick as Record<string, unknown>
  const winner = p.winner
  const allowed = e.kind === 'match' && e.withScore ? [...e.options, 'Draw'] : e.options
  if (typeof winner !== 'string' || !allowed.includes(winner)) return 'Pick one of the options'
  if (!e.withScore) return { winner }
  const s = p.score
  if (!Array.isArray(s) || s.length !== 2 || !s.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)) return 'Enter a score from 0 to 20 for each side'
  const [h, a] = s as [number, number]
  const implied = h > a ? e.options[0] : h < a ? e.options[1] : 'Draw'
  if (implied !== winner) return "Your score doesn't match the winner you picked"
  return { winner, score: [h, a] }
}

/**
 * Points: exact score 5; correct result 2 (+1 for the right goal difference);
 * futures 10 for the right pick. Null while the event is unsettled.
 */
export function scorePick(e: PredictionEvent, pick: PredictionPick | undefined): number | null {
  if (!e.result) return null
  if (!pick) return 0
  if (e.kind === 'future') return pick.winner === e.result.winner ? 10 : 0
  if (pick.winner !== e.result.winner) return 0
  if (e.withScore && pick.score && e.result.score) {
    const [h, a] = pick.score
    const [rh, ra] = e.result.score
    if (h === rh && a === ra) return 5
    return h - a === rh - ra ? 3 : 2
  }
  return 3
}
