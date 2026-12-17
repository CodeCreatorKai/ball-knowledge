import type { DebateTopic, GuessQuestion } from '../types'

/**
 * A sport is pure configuration. Every game mode (auction, draft, debates,
 * trivia, predictions, GOAT rankings) reads these fields instead of
 * hard-coding football, so a new sport = one new config file.
 */

export type SportId = 'football' | 'basketball' | 'nfl' | 'tennis' | 'baseball' | 'f1' | 'cricket' | 'hockey' | 'combat'
export type LiveSportId = 'football' | 'basketball'

export interface Position {
  id: string
  label: string
}

export interface Formation {
  id: string
  label: string
  /** One entry per roster slot: the position id that slot needs. */
  slots: string[]
}

export interface Athlete {
  id: string
  name: string
  /** Positions this athlete can play; the first is their main one. */
  positions: string[]
  /** BALL KNOWLEDGE rating 60–99 (a game rating, not an official one). */
  rating: number
  /** The club/franchise most associated with them (used for chemistry). */
  team: string
  nation: string
  born: number
  era: 'current' | 'legend'
}

export interface SquadRules {
  /** Football XI = 11, basketball starting five = 5. */
  rosterSize: number
  formations: Formation[]
  /** Max players from one team before chemistry stops helping (keeps it honest). */
  chemistryCap: number
}

export interface AuctionRules {
  budget: number
  minBid: number
  increments: number[]
}

export interface CareerChallenge {
  id: string
  title: string
  description: string
  /** Every athlete in the squad must pass this. */
  eligible?: (a: Athlete) => boolean
  /** The whole squad must pass this (e.g. one nation, total value cap). Returns an error or null. */
  squadRule?: (squad: Athlete[], valueOf: (a: Athlete) => number) => string | null
}

export interface DraftPool {
  id: string
  label: string
  description: string
  filter: (a: Athlete) => boolean
}

export interface GoatList {
  id: string
  title: string
  /** Candidates: athlete ids from this sport's pool, or free-text items (e.g. teams). */
  items: { id: string; label: string }[]
}

export interface PredictionEvent {
  id: string
  title: string
  kind: 'match' | 'future'
  /** For matches: the two sides. For futures: the options. */
  options: string[]
  /** Football matches also take an exact score. */
  withScore: boolean
  lockAt: string
  /** Demo events are made up for testing scoring; real ones settle from a results feed. */
  demo: boolean
  result?: { winner: string; score?: [number, number] }
}

export interface SportConfig {
  id: SportId
  name: string
  icon: string
  status: 'live' | 'soon'
  tagline: string
  /** What a roster is called: "XI", "Starting Five". */
  rosterName?: string
  positions?: Position[]
  squad?: SquadRules
  auction?: AuctionRules
  athletes?: Athlete[]
  draftPools?: DraftPool[]
  challenges?: CareerChallenge[]
  debates?: DebateTopic[]
  trivia?: GuessQuestion[]
  goatLists?: GoatList[]
  predictions?: PredictionEvent[]
}

export type LiveSport = SportConfig & Required<Omit<SportConfig, 'rosterName'>> & { rosterName: string }
