import type { DebateTopic } from '../types'
import { basketball } from './basketball'
import { football } from './football'
import type { Athlete, LiveSport, LiveSportId, SportConfig, SportId } from './types'

export * from './types'

const soon = (id: SportId, name: string, icon: string, tagline: string): SportConfig => ({ id, name, icon, status: 'soon', tagline })

/** Every sport on the platform. Add a config file + one line here to launch a new sport. */
export const SPORTS: SportConfig[] = [
  football,
  basketball,
  soon('nfl', 'American Football', '🏈', 'NFL debates, roster building and knowledge.'),
  soon('tennis', 'Tennis', '🎾', 'GOAT debates, rankings and rivalries.'),
  soon('baseball', 'Baseball', '⚾', 'MLB debates, drafts and trivia.'),
  soon('f1', 'Formula 1', '🏎️', 'Team and driver auctions, predictions.'),
  soon('cricket', 'Cricket', '🏏', 'IPL-style auctions and debates.'),
  soon('hockey', 'Hockey', '🏒', 'NHL drafts and debates.'),
  soon('combat', 'Boxing & MMA', '🥊', 'Pound-for-pound debates and predictions.'),
]

export const LIVE_SPORT_IDS: LiveSportId[] = ['football', 'basketball']
export const LIVE_SPORTS = SPORTS.filter((s) => s.status === 'live') as LiveSport[]

export function sportById(id: string | null | undefined): LiveSport {
  return (LIVE_SPORTS.find((s) => s.id === id) ?? LIVE_SPORTS[0]) as LiveSport
}

export function isLiveSport(id: unknown): id is LiveSportId {
  return typeof id === 'string' && (LIVE_SPORT_IDS as string[]).includes(id)
}

/** Debate topic lookup across every sport (ids are unique platform-wide). */
export function findTopic(id: string | null | undefined): { topic: DebateTopic; sport: LiveSportId } | undefined {
  for (const s of LIVE_SPORTS) {
    const topic = s.debates.find((t) => t.id === id)
    if (topic) return { topic, sport: s.id as LiveSportId }
  }
  return undefined
}

export function athleteById(sport: LiveSport, id: string): Athlete | undefined {
  return sport.athletes.find((a) => a.id === id)
}

/**
 * BK value in $M, derived from rating so every sport prices players the same way.
 * Doubles every 3 rating points: 99 → $81M, 96 → $40M, 92 → $16M, 88 → $6M, 84 → $3M.
 */
export function athleteValue(a: Pick<Athlete, 'rating'>): number {
  return Math.max(1, Math.round(2 ** ((a.rating - 80) / 3)))
}

/** Daily debate rotates across all live sports' topics. */
export function dailyTopic(sport: LiveSport, date = new Date()): DebateTopic {
  const day = Math.floor(date.getTime() / 86_400_000)
  return sport.debates[day % sport.debates.length]
}
