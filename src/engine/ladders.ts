import { LIVE_SPORT_IDS } from '../sports'
import type { LiveSportId } from '../sports/types'
import { STARTING_RATING } from '../services/ratings'

/**
 * Competitive ladders: one Elo rating per sport *and* per mode, so an elite
 * football debater can still be a beginner at basketball auctions.
 * Profile level (XP) is a separate progression track and never replaces them.
 */

export const LADDER_MODES = [
  { id: 'debate', label: 'Debate Arena' },
  { id: 'knowledge', label: 'Knowledge Duels' },
  { id: 'auction', label: 'Auction Mode' },
  { id: 'draft', label: 'Draft Battle' },
  { id: 'prediction', label: 'Prediction League' },
] as const

export type LadderMode = (typeof LADDER_MODES)[number]['id']
export type Ladders = Record<LiveSportId, Record<LadderMode, number>>

export function startingLadders(): Ladders {
  const one = () => Object.fromEntries(LADDER_MODES.map((m) => [m.id, STARTING_RATING])) as Record<LadderMode, number>
  return Object.fromEntries(LIVE_SPORT_IDS.map((s) => [s, one()])) as Ladders
}

/** Sport rating = average of that sport's ladders. */
export function sportRating(l: Ladders, sport: LiveSportId): number {
  const vals = Object.values(l[sport] ?? {})
  return vals.length ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : STARTING_RATING
}

export function isLadderMode(v: unknown): v is LadderMode {
  return typeof v === 'string' && LADDER_MODES.some((m) => m.id === v)
}

// ---------------------------------------------------------------- XP and level

export const XP = { win: 30, draw: 20, loss: 12, practiceWin: 12, practiceDraw: 8, practiceLoss: 5 }

/** Level n needs 50·n·(n−1) XP: L2 at 100, L5 at 1000, L10 at 4500. */
export function levelFor(xp: number): { level: number; into: number; span: number } {
  let level = 1
  while (50 * (level + 1) * level <= xp) level++
  const base = 50 * level * (level - 1)
  const next = 50 * (level + 1) * level
  return { level, into: xp - base, span: next - base }
}
