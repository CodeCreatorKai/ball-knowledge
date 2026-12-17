import { athleteById, athleteValue } from '../sports'
import type { Athlete, LiveSport } from '../sports/types'
import { positionNeeds } from './squad'

/**
 * Auction engine: a pure state machine. The UI (or, later, a Cloud Function)
 * calls these with the current time; nothing here touches the DOM or network.
 */

export type AuctionFormat = 'classic' | 'blind' | 'speed' | 'draft' | 'legends'

export const AUCTION_FORMATS: { id: AuctionFormat; label: string; description: string; lotSeconds: number }[] = [
  { id: 'classic', label: 'Classic Auction', description: 'Everyone bids for each player. Bids reset the clock.', lotSeconds: 10 },
  { id: 'blind', label: 'Blind Auction', description: 'One secret bid each. Bids are revealed together.', lotSeconds: 15 },
  { id: 'speed', label: 'Speed Auction', description: 'Same as classic, with a 5-second clock.', lotSeconds: 5 },
  { id: 'draft', label: 'Draft Auction', description: 'Managers take turns nominating who goes up next.', lotSeconds: 10 },
  { id: 'legends', label: 'Legends Auction', description: 'Only historical greats are available.', lotSeconds: 10 },
]

/** A bid in the last few seconds pushes the clock back to this, so nobody wins by sniping. */
export const ANTI_SNIPE_MS = 4000

export interface Manager {
  id: string
  name: string
  isBot: boolean
  /** Bots only: how much over value they'll pay (0.85 = bargain hunter, 1.3 = big spender). */
  appetite: number
  budget: number
  squad: { athleteId: string; price: number }[]
}

export interface Lot {
  athleteId: string
  nominatedBy: string | null
  highBid: number
  highBidder: string | null
  endsAt: number
  /** Blind auctions: sealed bids by manager id. */
  sealed: Record<string, number>
  /** Managers who said they're out for this lot (lets the lot close early). */
  passed: string[]
}

export interface Sale {
  athleteId: string
  winner: string | null
  price: number
}

export interface AuctionState {
  sportId: string
  format: AuctionFormat
  managers: Manager[]
  /** Athletes still available, in nomination order. */
  pool: string[]
  lot: Lot | null
  sales: Sale[]
  /** Draft format: index into managers of who nominates next. */
  nominator: number
  status: 'nominating' | 'bidding' | 'done'
}

export function lotMs(format: AuctionFormat): number {
  return AUCTION_FORMATS.find((f) => f.id === format)!.lotSeconds * 1000
}

function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function createAuction(
  sport: LiveSport,
  format: AuctionFormat,
  managers: Omit<Manager, 'budget' | 'squad'>[],
  rand: () => number = Math.random,
): AuctionState {
  const pool = sport.athletes.filter((a) => (format === 'legends' ? a.era === 'legend' : true))
  // Stars spread through the auction instead of all at the start: shuffle, then interleave by tier.
  const tiers = [pool.filter((a) => a.rating >= 92), pool.filter((a) => a.rating >= 88 && a.rating < 92), pool.filter((a) => a.rating < 88)].map((t) => shuffle(t, rand))
  const ordered: Athlete[] = []
  while (tiers.some((t) => t.length)) for (const t of tiers) if (t.length) ordered.push(t.shift()!)
  return {
    sportId: sport.id,
    format,
    managers: managers.map((m) => ({ ...m, budget: sport.auction.budget, squad: [] })),
    pool: ordered.map((a) => a.id),
    lot: null,
    sales: [],
    nominator: 0,
    status: 'nominating',
  }
}

export function slotsLeft(sport: LiveSport, m: Manager): number {
  return sport.squad.rosterSize - m.squad.length
}

/** Most a manager can bid while still affording the minimum bid for every other open slot. */
export function maxBid(sport: LiveSport, m: Manager): number {
  const left = slotsLeft(sport, m)
  if (left <= 0) return 0
  return Math.max(0, m.budget - sport.auction.minBid * (left - 1))
}

export function squadOf(sport: LiveSport, m: Manager): Athlete[] {
  return m.squad.map((s) => athleteById(sport, s.athleteId)!).filter(Boolean)
}

/** Is anybody still shopping for this athlete's position? */
function wanted(sport: LiveSport, state: AuctionState, a: Athlete): boolean {
  return state.managers.some((m) => {
    if (slotsLeft(sport, m) <= 0) return false
    const needs = positionNeeds(sport, squadOf(sport, m))
    const totalNeed = [...needs.values()].reduce((s, n) => s + n, 0)
    // Once a manager's template is full, any position will do for the last slots.
    return totalNeed === 0 || a.positions.some((p) => (needs.get(p) ?? 0) > 0)
  })
}

function finished(sport: LiveSport, state: AuctionState): boolean {
  const shopping = state.managers.filter((m) => slotsLeft(sport, m) > 0)
  return shopping.length === 0 || state.pool.length === 0
}

/** Managers who still need players, in nomination order (draft format). */
export function currentNominator(sport: LiveSport, state: AuctionState): Manager | null {
  if (state.format !== 'draft') return null
  for (let k = 0; k < state.managers.length; k++) {
    const m = state.managers[(state.nominator + k) % state.managers.length]
    if (slotsLeft(sport, m) > 0) return m
  }
  return null
}

/** Puts the next athlete up. In draft format, `athleteId` and `by` are the nominating manager's choice. */
export function nominate(sport: LiveSport, state: AuctionState, now: number, by?: string, athleteId?: string): AuctionState {
  if (state.status !== 'nominating') throw new Error('Not nominating now')
  if (finished(sport, state)) return { ...state, status: 'done', lot: null }

  let id: string | undefined
  let nominatedBy: string | null = null
  if (state.format === 'draft') {
    const nom = currentNominator(sport, state)
    if (!nom || nom.id !== by) throw new Error("It isn't your turn to nominate")
    if (!athleteId || !state.pool.includes(athleteId)) throw new Error('That player is not available')
    id = athleteId
    nominatedBy = nom.id
  } else {
    id = state.pool.find((pid) => wanted(sport, state, athleteById(sport, pid)!))
    if (!id) return { ...state, status: 'done', lot: null }
  }
  const lot: Lot = { athleteId: id, nominatedBy, highBid: 0, highBidder: null, endsAt: now + lotMs(state.format), sealed: {}, passed: [] }
  // In a draft auction the nominator opens at the minimum bid.
  if (nominatedBy) {
    lot.highBid = sport.auction.minBid
    lot.highBidder = nominatedBy
  }
  return { ...state, status: 'bidding', lot, pool: state.pool.filter((p) => p !== id) }
}

export function bidError(sport: LiveSport, state: AuctionState, managerId: string, amount: number, now: number): string | null {
  const lot = state.lot
  const m = state.managers.find((x) => x.id === managerId)
  if (state.status !== 'bidding' || !lot) return 'No player is up for auction'
  if (!m) return 'Unknown manager'
  if (now > lot.endsAt) return 'Bidding has closed'
  if (!Number.isInteger(amount) || amount < sport.auction.minBid) return `Minimum bid is $${sport.auction.minBid}M`
  if (amount > maxBid(sport, m)) return slotsLeft(sport, m) <= 0 ? 'Your squad is full' : `You can bid at most $${maxBid(sport, m)}M`
  if (state.format === 'blind') return lot.sealed[managerId] !== undefined ? 'You already placed your secret bid' : null
  if (lot.highBidder === managerId) return "You're already the highest bidder"
  if (amount <= lot.highBid) return `Bid more than $${lot.highBid}M`
  return null
}

export function placeBid(sport: LiveSport, state: AuctionState, managerId: string, amount: number, now: number): AuctionState {
  const err = bidError(sport, state, managerId, amount, now)
  if (err) throw new Error(err)
  const lot = state.lot!
  if (state.format === 'blind') {
    return { ...state, lot: { ...lot, sealed: { ...lot.sealed, [managerId]: amount } } }
  }
  return {
    ...state,
    lot: { ...lot, highBid: amount, highBidder: managerId, endsAt: Math.max(lot.endsAt, now + ANTI_SNIPE_MS), passed: lot.passed.filter((p) => p !== managerId) },
  }
}

export function pass(state: AuctionState, managerId: string): AuctionState {
  if (!state.lot || state.lot.passed.includes(managerId)) return state
  return { ...state, lot: { ...state.lot, passed: [...state.lot.passed, managerId] } }
}

/** True when nobody else can or will act, so the lot can close before the clock runs out. */
export function lotSettled(sport: LiveSport, state: AuctionState): boolean {
  const lot = state.lot
  if (!lot) return false
  const active = state.managers.filter((m) => slotsLeft(sport, m) > 0 && maxBid(sport, m) > lot.highBid)
  if (state.format === 'blind') return active.every((m) => lot.sealed[m.id] !== undefined || lot.passed.includes(m.id))
  return active.every((m) => m.id === lot.highBidder || lot.passed.includes(m.id))
}

/** Awards the current lot (call when the clock has run out or the lot is settled). */
export function closeLot(sport: LiveSport, state: AuctionState): AuctionState {
  const lot = state.lot
  if (state.status !== 'bidding' || !lot) return state
  let winner = lot.highBidder
  let price = lot.highBid
  if (state.format === 'blind') {
    // Highest sealed bid wins; ties go to whoever bid first (insertion order).
    const best = Object.entries(lot.sealed).sort((x, y) => y[1] - x[1])[0]
    winner = best ? best[0] : null
    price = best ? best[1] : 0
  }
  const managers = state.managers.map((m) =>
    m.id === winner ? { ...m, budget: m.budget - price, squad: [...m.squad, { athleteId: lot.athleteId, price }] } : m,
  )
  const next: AuctionState = {
    ...state,
    managers,
    lot: null,
    sales: [...state.sales, { athleteId: lot.athleteId, winner, price: winner ? price : 0 }],
    nominator: (state.nominator + 1) % state.managers.length,
    status: 'nominating',
  }
  return finished(sport, next) ? { ...next, status: 'done' } : next
}

// ---------------------------------------------------------------- bots

/** What a bot thinks a player is worth to *its* squad right now. */
export function botValuation(sport: LiveSport, bot: Manager, a: Athlete): number {
  const needs = positionNeeds(sport, squadOf(sport, bot))
  const totalNeed = [...needs.values()].reduce((s, n) => s + n, 0)
  const fills = a.positions.some((p) => (needs.get(p) ?? 0) > 0)
  const needFactor = totalNeed === 0 ? 0.8 : fills ? 1.15 : 0.15
  // Spread the remaining budget sensibly across remaining slots.
  const left = slotsLeft(sport, bot)
  const fairShare = left > 0 ? bot.budget / left : 0
  const base = athleteValue(a) * bot.appetite * needFactor
  const cap = Math.min(maxBid(sport, bot), Math.max(base, fairShare * 0.6), fairShare * 2.6)
  return Math.floor(Math.min(base, cap))
}

export type BotMove = { kind: 'bid'; managerId: string; amount: number } | { kind: 'pass'; managerId: string } | { kind: 'nominate'; managerId: string; athleteId: string }

/** One decision per bot per tick. The UI calls this every ~0.7s with randomness to feel human. */
export function botMoves(sport: LiveSport, state: AuctionState, now: number, rand: () => number = Math.random): BotMove[] {
  const moves: BotMove[] = []
  if (state.status === 'nominating' && state.format === 'draft') {
    const nom = currentNominator(sport, state)
    if (nom?.isBot) {
      const options = state.pool.map((id) => athleteById(sport, id)!).sort((x, y) => botValuation(sport, nom, y) - botValuation(sport, nom, x))
      if (options[0]) moves.push({ kind: 'nominate', managerId: nom.id, athleteId: options[Math.floor(rand() * Math.min(3, options.length))].id })
    }
    return moves
  }
  const lot = state.lot
  if (state.status !== 'bidding' || !lot) return moves
  const a = athleteById(sport, lot.athleteId)!
  for (const bot of state.managers.filter((m) => m.isBot)) {
    if (lot.passed.includes(bot.id) || slotsLeft(sport, bot) <= 0) continue
    const worth = botValuation(sport, bot, a)
    if (state.format === 'blind') {
      if (lot.sealed[bot.id] !== undefined) continue
      if (rand() < 0.5) continue // think about it
      if (worth < sport.auction.minBid) moves.push({ kind: 'pass', managerId: bot.id })
      else moves.push({ kind: 'bid', managerId: bot.id, amount: Math.max(sport.auction.minBid, Math.floor(worth * (0.8 + rand() * 0.2))) })
      continue
    }
    if (lot.highBidder === bot.id) continue
    const step = worth - lot.highBid > 15 ? 5 : 1
    const amount = Math.max(sport.auction.minBid, lot.highBid + step)
    if (amount > worth || bidError(sport, state, bot.id, amount, now)) {
      moves.push({ kind: 'pass', managerId: bot.id })
      continue
    }
    // Hesitate sometimes, more as the price climbs toward their limit.
    if (rand() < 0.35 + (lot.highBid / Math.max(1, worth)) * 0.3) continue
    moves.push({ kind: 'bid', managerId: bot.id, amount })
    break // one bot at a time keeps the auction readable
  }
  return moves
}
