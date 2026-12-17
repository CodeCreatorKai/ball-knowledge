import { describe, expect, it } from 'vitest'
import { findTopic, LIVE_SPORTS } from '../sports'
import type { LiveSport } from '../sports/types'
import { AUCTION_FORMATS, botMoves, closeLot, createAuction, lotSettled, maxBid, nominate, pass, placeBid, squadOf, type AuctionState } from './auction'
import { aggregateGoat, scorePick, validatePick } from './community'
import { botPick, createDraft, draftDone, makePick, seatOnTheClock, seatSquad } from './draft'
import { levelFor, sportRating, startingLadders } from './ladders'
import { bestLineup, evaluateSquad } from './squad'
import { benchmarkSquad, challengeError } from './challenge'

// Deterministic randomness so tests are repeatable.
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

const bots = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `b${i}`, name: `Bot ${i}`, isBot: true, appetite: 0.9 + i * 0.12 }))

/** Plays an auction with only bots until it ends, advancing a fake clock. */
function simulate(sport: LiveSport, s: AuctionState, rand: () => number): AuctionState {
  let now = 0
  for (let step = 0; step < 20000 && s.status !== 'done'; step++) {
    now += 700
    if (s.status === 'nominating') {
      if (s.format === 'draft') {
        const m = botMoves(sport, s, now, rand).find((x) => x.kind === 'nominate')
        if (m && m.kind === 'nominate') s = nominate(sport, s, now, m.managerId, m.athleteId)
      } else s = nominate(sport, s, now)
      continue
    }
    for (const m of botMoves(sport, s, now, rand)) {
      if (m.kind === 'bid') s = placeBid(sport, s, m.managerId, m.amount, now)
      if (m.kind === 'pass') s = pass(s, m.managerId)
    }
    if (lotSettled(sport, s) || now > s.lot!.endsAt) s = closeLot(sport, s)
  }
  return s
}

describe.each(LIVE_SPORTS.map((s) => [s.name, s] as const))('%s config', (_, sport) => {
  it('has valid data', () => {
    const ids = new Set(sport.athletes.map((a) => a.id))
    expect(ids.size).toBe(sport.athletes.length)
    const posIds = sport.positions.map((p) => p.id)
    for (const a of sport.athletes) {
      expect(a.positions.every((p) => posIds.includes(p)), a.name).toBe(true)
      expect(a.rating).toBeGreaterThanOrEqual(60)
      expect(a.rating).toBeLessThanOrEqual(99)
    }
    for (const f of sport.squad.formations) expect(f.slots).toHaveLength(sport.squad.rosterSize)
    for (const l of sport.goatLists) expect(l.items.every((i) => i.id && i.label)).toBe(true)
    for (const t of sport.debates) expect(findTopic(t.id)?.sport).toBe(sport.id)
  })

  it.each(AUCTION_FORMATS.map((f) => f.id))('a %s auction with 4 bots finishes within budget', (format) => {
    const rand = seeded(7)
    const end = simulate(sport, createAuction(sport, format, bots(4), rand), rand)
    expect(end.status).toBe('done')
    for (const m of end.managers) {
      expect(m.budget).toBeGreaterThanOrEqual(0)
      expect(m.squad.length).toBeLessThanOrEqual(sport.squad.rosterSize)
      const spent = m.squad.reduce((t, x) => t + x.price, 0)
      expect(spent + m.budget).toBe(sport.auction.budget)
    }
    if (format !== 'legends') for (const m of end.managers) expect(m.squad.length).toBe(sport.squad.rosterSize)
    const best = bestLineup(sport, squadOf(sport, end.managers[0]), 1)
    expect(best.score.total).toBeGreaterThan(0)
  })

  it('a 4-seat draft fills every roster with no duplicates', () => {
    const rand = seeded(3)
    let d = createDraft(sport, 'all-time', bots(4), rand)
    while (!draftDone(d)) {
      const seat = seatOnTheClock(d)!
      d = makePick(d, seat.id, botPick(sport, d, seat.id, rand))
    }
    expect(new Set(d.picks.map((p) => p.athleteId)).size).toBe(d.picks.length)
    for (const s of d.seats) expect(seatSquad(sport, d, s.id)).toHaveLength(sport.squad.rosterSize)
    expect(() => makePick(d, d.seats[0].id, d.available[0])).toThrow()
  })

  it.each(sport.challenges.map((c) => [c.title, c] as const))('career challenge "%s" has a valid AI benchmark', (_, c) => {
    const best = benchmarkSquad(sport, c)
    expect(best).not.toBeNull()
    expect(challengeError(c, best!.lineup)).toBeNull()
    expect(best!.score.balance).toBeGreaterThanOrEqual(90)
  })
})

describe('squad scoring', () => {
  it('rewards real club links more than a shared nation', () => {
    const bb = LIVE_SPORTS.find((s) => s.id === 'basketball')!
    const f = bb.squad.formations[0]
    const pick = (...n: string[]) => n.map((x) => bb.athletes.find((a) => a.name === x)!)
    const spread = evaluateSquad(bb, f, pick('Cade Cunningham', 'Tyrese Haliburton', 'Tim Duncan', 'Jayson Tatum', 'Bam Adebayo'))
    const bulls = evaluateSquad(bb, f, pick('Michael Jordan', 'Allen Iverson', 'Scottie Pippen', 'Dennis Rodman', 'Bill Russell'))
    expect(spread.chemistry).toBeLessThan(40)
    expect(bulls.chemistry).toBeGreaterThan(spread.chemistry)
  })
})

describe('auction rules', () => {
  const sport = LIVE_SPORTS[0]
  it('enforces budget, minimum bids and outbidding', () => {
    let s = createAuction(sport, 'classic', [{ id: 'me', name: 'Me', isBot: false, appetite: 1 }, ...bots(1)], seeded(1))
    s = nominate(sport, s, 0)
    expect(maxBid(sport, s.managers[0])).toBe(sport.auction.budget - (sport.squad.rosterSize - 1) * sport.auction.minBid)
    expect(() => placeBid(sport, s, 'me', 0, 1)).toThrow(/Minimum/)
    expect(() => placeBid(sport, s, 'me', 999, 1)).toThrow(/at most/)
    s = placeBid(sport, s, 'me', 10, 1)
    expect(() => placeBid(sport, s, 'me', 11, 2)).toThrow(/already/)
    expect(() => placeBid(sport, s, 'b0', 10, 2)).toThrow(/more than/)
    s = placeBid(sport, s, 'b0', 12, 2)
    s = closeLot(sport, s)
    expect(s.managers[1].budget).toBe(sport.auction.budget - 12)
    expect(s.sales[0]).toMatchObject({ winner: 'b0', price: 12 })
  })
  it('blind auctions reveal the highest sealed bid', () => {
    let s = createAuction(sport, 'blind', [{ id: 'me', name: 'Me', isBot: false, appetite: 1 }, ...bots(1)], seeded(2))
    s = nominate(sport, s, 0)
    s = placeBid(sport, s, 'me', 20, 1)
    expect(() => placeBid(sport, s, 'me', 25, 2)).toThrow(/already/)
    s = placeBid(sport, s, 'b0', 15, 2)
    expect(lotSettled(sport, s)).toBe(true)
    s = closeLot(sport, s)
    expect(s.sales[0]).toMatchObject({ winner: 'me', price: 20 })
  })
})

describe('community + progression', () => {
  it('aggregates GOAT ballots with a Borda count', () => {
    const list = { id: 'x', title: 'x', items: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }] }
    const r = aggregateGoat(list, [['a', 'b'], ['b', 'a', 'c'], ['b', 'zzz', 'b']])
    expect(r.map((e) => e.id)).toEqual(['b', 'a', 'c'])
    expect(r[0]).toMatchObject({ points: 29, votes: 3 }) // 9 + 10 + 10, duplicates ignored
  })
  it('validates and scores predictions', () => {
    const e = { id: 'm', title: 'm', kind: 'match' as const, options: ['H', 'A'], withScore: true, lockAt: '2026-01-01', demo: true, result: { winner: 'H', score: [2, 1] as [number, number] } }
    expect(validatePick(e, { winner: 'H', score: [1, 2] })).toMatch(/match/)
    expect(scorePick(e, { winner: 'H', score: [2, 1] })).toBe(5)
    expect(scorePick(e, { winner: 'H', score: [3, 2] })).toBe(3)
    expect(scorePick(e, { winner: 'H', score: [3, 0] })).toBe(2)
    expect(scorePick(e, { winner: 'A', score: [0, 1] })).toBe(0)
  })
  it('levels and ladders', () => {
    expect(levelFor(0).level).toBe(1)
    expect(levelFor(100).level).toBe(2)
    expect(levelFor(1000).level).toBe(5)
    expect(sportRating(startingLadders(), 'basketball')).toBe(1000)
  })
})
