/**
 * Rating logic shared by the client (for previews) and, later, by Cloud
 * Functions (the only place a ranked result may actually be written).
 */

export interface Division {
  name: string
  min: number
}

export const DIVISIONS: Division[] = [
  { name: 'Rookie', min: 0 },
  { name: 'Sunday League', min: 800 },
  { name: 'Academy', min: 1000 },
  { name: 'Professional', min: 1200 },
  { name: 'World Class', min: 1400 },
  { name: 'Elite', min: 1600 },
  { name: 'Generational', min: 1800 },
]

export const STARTING_RATING = 1000

export interface DivisionInfo {
  division: Division
  next: Division | null
  /** 0..1 progress through the current band; 1 at the top division. */
  progress: number
  pointsToNext: number
}

export function divisionFor(rating: number): DivisionInfo {
  let index = 0
  for (let i = 0; i < DIVISIONS.length; i++) {
    if (rating >= DIVISIONS[i].min) index = i
  }
  const division = DIVISIONS[index]
  const next = DIVISIONS[index + 1] ?? null
  if (!next) return { division, next, progress: 1, pointsToNext: 0 }
  const span = next.min - division.min
  const progress = Math.min(1, Math.max(0, (rating - division.min) / span))
  return { division, next, progress, pointsToNext: next.min - rating }
}

/** Probability that A beats B. */
export function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + 10 ** ((ratingB - ratingA) / 400))
}

/** New players move faster; top players move slower. */
export function kFactor(rating: number, gamesPlayed: number): number {
  if (gamesPlayed < 10) return 40
  if (rating >= 1800) return 16
  return 24
}

export interface EloResult {
  deltaA: number
  deltaB: number
  newA: number
  newB: number
}

/**
 * @param scoreA 1 = A won, 0.5 = draw, 0 = A lost
 */
export function eloUpdate(
  ratingA: number,
  ratingB: number,
  scoreA: 0 | 0.5 | 1,
  kA = 24,
  kB = kA,
): EloResult {
  const expA = expectedScore(ratingA, ratingB)
  const deltaA = Math.round(kA * (scoreA - expA))
  const deltaB = Math.round(kB * (1 - scoreA - (1 - expA)))
  return {
    deltaA,
    deltaB,
    newA: Math.max(0, ratingA + deltaA),
    newB: Math.max(0, ratingB + deltaB),
  }
}

/** End-of-season soft reset: pull everyone halfway back toward the starting rating. */
export function softReset(rating: number, keep = 0.5, base = STARTING_RATING): number {
  return Math.round(base + (rating - base) * keep)
}
