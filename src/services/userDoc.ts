import { LADDER_MODES, startingLadders, type LadderMode, type Ladders } from '../engine/ladders'
import { LIVE_SPORT_IDS } from '../sports'
import type { LiveSportId } from '../sports/types'
import { STARTING_RATING } from './ratings'

/**
 * users/{uid}: shared by the web app (read-only) and Cloud Functions (the only writer,
 * except favoriteTeam). One rating per sport and mode, plus XP for the profile level.
 */
export interface UserDoc {
  username: string
  usernameLower: string
  favoriteTeam: string
  ladders: Ladders
  /** Ranked games played per ladder (drives the Elo K-factor). */
  ladderGames: Record<LiveSportId, Record<LadderMode, number>>
  /** Average of the ladders you've actually played; 1000 until then. */
  overall: number
  xp: number
  wins: number
  losses: number
  draws: number
  /** Practice saves are rate-limited and XP from them is capped per day. */
  practice: { day: string; xpToday: number; lastAtMs: number }
  createdAtMs: number
}

export function zeroGames(): UserDoc['ladderGames'] {
  const one = () => Object.fromEntries(LADDER_MODES.map((m) => [m.id, 0])) as Record<LadderMode, number>
  return Object.fromEntries(LIVE_SPORT_IDS.map((s) => [s, one()])) as UserDoc['ladderGames']
}

export function newUserDoc(username: string, favoriteTeam: string, now: number): UserDoc {
  return {
    username,
    usernameLower: username.toLowerCase(),
    favoriteTeam,
    ladders: startingLadders(),
    ladderGames: zeroGames(),
    overall: STARTING_RATING,
    xp: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    practice: { day: '', xpToday: 0, lastAtMs: 0 },
    createdAtMs: now,
  }
}

export function overallFrom(ladders: Ladders, games: UserDoc['ladderGames']): number {
  const played: number[] = []
  for (const s of LIVE_SPORT_IDS) for (const m of LADDER_MODES) if ((games[s]?.[m.id] ?? 0) > 0) played.push(ladders[s][m.id])
  return played.length ? Math.round(played.reduce((a, b) => a + b, 0) / played.length) : STARTING_RATING
}

/** Field path for Firestore queries/updates, e.g. "ladders.basketball.auction". */
export const ladderPath = (sport: LiveSportId, mode: LadderMode) => `ladders.${sport}.${mode}`

export const PRACTICE_XP_DAILY_CAP = 300
export const PRACTICE_MIN_GAP_MS = 5_000
