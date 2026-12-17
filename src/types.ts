import type { LadderMode, Ladders } from './engine/ladders'
import type { LiveSportId } from './sports/types'

/** Ladder modes plus practice-only modes that have no ladder of their own. */
export type Mode = LadderMode | 'challenge' | 'quiz'

export type Outcome = 'W' | 'L' | 'D'

export interface MatchRecord {
  id: string
  /** 'cross' for Cross-Sport Challenges. */
  sport: LiveSportId | 'cross'
  mode: Mode
  opponent: string
  outcome: Outcome
  ratingDelta: number
  ratingBefore: number
  opponentRating: number
  points?: number
  ranked: boolean
  detail: string
  date: string
  xp?: number
}

export interface UserProfile {
  username: string
  favoriteTeam: string
  ladders: Ladders
  ladderGames: Record<LiveSportId, Record<LadderMode, number>>
  overall: number
  xp: number
  wins: number
  losses: number
  draws: number
  history: MatchRecord[]
  createdAt: string
}

export interface DebateTopic {
  id: string
  title: string
  sideA: string
  sideB: string
  category: string
  hot?: boolean
}

export interface GuessQuestion {
  id: string
  clues: [string, string, string]
  answer: string
  aliases: string[]
}
