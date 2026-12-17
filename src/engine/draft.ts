import { athleteById, athleteValue } from '../sports'
import type { Athlete, LiveSport } from '../sports/types'
import { positionNeeds } from './squad'

/** Draft Battle: snake draft, one pick per seat per round, no athlete twice. */

export interface Seat {
  id: string
  name: string
  isBot: boolean
}

export interface DraftState {
  sportId: string
  poolId: string
  seats: Seat[]
  /** Seat index for every pick, in order (snake). */
  order: number[]
  picks: { seatId: string; athleteId: string }[]
  available: string[]
}

export function createDraft(sport: LiveSport, poolId: string, seats: Seat[], rand: () => number = Math.random): DraftState {
  const pool = sport.draftPools.find((p) => p.id === poolId) ?? sport.draftPools[0]
  const available = sport.athletes.filter(pool.filter).map((a) => a.id)
  // Random draft order, then snake: 1-2-3-4, 4-3-2-1, ...
  const first = seats.map((_, i) => i).sort(() => rand() - 0.5)
  const order: number[] = []
  for (let r = 0; r < sport.squad.rosterSize; r++) order.push(...(r % 2 === 0 ? first : [...first].reverse()))
  return { sportId: sport.id, poolId: pool.id, seats, order, picks: [], available }
}

export function draftDone(state: DraftState): boolean {
  return state.picks.length >= state.order.length || state.available.length === 0
}

export function seatOnTheClock(state: DraftState): Seat | null {
  return draftDone(state) ? null : state.seats[state.order[state.picks.length]]
}

export function roundOf(state: DraftState): number {
  return Math.floor(state.picks.length / state.seats.length) + 1
}

export function seatSquad(sport: LiveSport, state: DraftState, seatId: string): Athlete[] {
  return state.picks.filter((p) => p.seatId === seatId).map((p) => athleteById(sport, p.athleteId)!)
}

export function makePick(state: DraftState, seatId: string, athleteId: string): DraftState {
  const seat = seatOnTheClock(state)
  if (!seat || seat.id !== seatId) throw new Error("It isn't your pick")
  if (!state.available.includes(athleteId)) throw new Error('That player has already been picked')
  return { ...state, picks: [...state.picks, { seatId, athleteId }], available: state.available.filter((a) => a !== athleteId) }
}

/** Bot pick: best player for a position it still needs, with a little randomness. */
export function botPick(sport: LiveSport, state: DraftState, seatId: string, rand: () => number = Math.random): string {
  const needs = positionNeeds(sport, seatSquad(sport, state, seatId))
  const totalNeed = [...needs.values()].reduce((s, n) => s + n, 0)
  const scored = state.available
    .map((id) => athleteById(sport, id)!)
    .map((a) => {
      const fills = a.positions.some((p) => (needs.get(p) ?? 0) > 0)
      return { a, score: athleteValue(a) * (totalNeed === 0 || fills ? 1 : 0.1) * (0.85 + rand() * 0.3) }
    })
    .sort((x, y) => y.score - x.score)
  return scored[0].a.id
}
