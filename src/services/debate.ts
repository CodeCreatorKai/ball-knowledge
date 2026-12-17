export type Side = 'A' | 'B'

export const STAGES = [
  { id: 'opening', label: 'Opening Argument', seconds: 90 },
  { id: 'rebuttal', label: 'Rebuttal', seconds: 60 },
  { id: 'closing', label: 'Final Statement', seconds: 30 },
] as const

export type StageId = (typeof STAGES)[number]['id']

export interface Turn {
  stage: StageId
  side: Side
}

/** Opening A, Opening B, Rebuttal A, Rebuttal B, Closing A, Closing B. */
export function turnSequence(): Turn[] {
  return STAGES.flatMap((s) => [
    { stage: s.id, side: 'A' as Side },
    { stage: s.id, side: 'B' as Side },
  ])
}

export const RUBRIC = [
  { id: 'evidence', label: 'Evidence & statistics', weight: 0.3 },
  { id: 'knowledge', label: 'Subject knowledge', weight: 0.25 },
  { id: 'reasoning', label: 'Argument quality & reasoning', weight: 0.25 },
  { id: 'rebuttal', label: 'Rebuttal quality', weight: 0.2 },
] as const

export type RubricId = (typeof RUBRIC)[number]['id']
/** Each category scored 0–10 by a judge. */
export type RubricScores = Record<RubricId, number>

export function emptyScores(value = 5): RubricScores {
  return { evidence: value, knowledge: value, reasoning: value, rebuttal: value }
}

/** Weighted score on a 0–100 scale. */
export function weightedScore(s: RubricScores): number {
  const total = RUBRIC.reduce((sum, c) => sum + clamp(s[c.id]) * c.weight, 0)
  return Math.round(total * 100) / 10
}

export interface JudgeCard {
  A: RubricScores
  B: RubricScores
}

export interface Verdict {
  winner: Side | 'draw'
  scoreA: number
  scoreB: number
  /** Average per-category scores, for the post-match breakdown. */
  breakdown: Record<RubricId, { A: number; B: number }>
}

/** Average all judges. A gap under 1 point (out of 100) is a draw. */
export function decideVerdict(cards: JudgeCard[]): Verdict {
  if (cards.length === 0) throw new Error('At least one judge is required')
  const avg = (side: Side, id: RubricId) =>
    round1(cards.reduce((s, c) => s + clamp(c[side][id]), 0) / cards.length)
  const scoreA = round1(cards.reduce((s, c) => s + weightedScore(c.A), 0) / cards.length)
  const scoreB = round1(cards.reduce((s, c) => s + weightedScore(c.B), 0) / cards.length)
  const breakdown = Object.fromEntries(
    RUBRIC.map((c) => [c.id, { A: avg('A', c.id), B: avg('B', c.id) }]),
  ) as Verdict['breakdown']
  const gap = scoreA - scoreB
  const winner = Math.abs(gap) < 1 ? 'draw' : gap > 0 ? 'A' : 'B'
  return { winner, scoreA, scoreB, breakdown }
}

function clamp(n: number) {
  return Math.min(10, Math.max(0, n))
}
function round1(n: number) {
  return Math.round(n * 10) / 10
}
