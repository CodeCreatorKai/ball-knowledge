import { athleteValue } from '../sports'
import type { Athlete, CareerChallenge, LiveSport } from '../sports/types'
import { evaluateSquad, type Lineup } from './squad'

export function challengeError(c: CareerChallenge, lineup: Lineup): string | null {
  const squad = lineup.filter((a): a is Athlete => !!a)
  if (c.eligible) {
    const bad = squad.find((a) => !c.eligible!(a))
    if (bad) return `${bad.name} isn't allowed in this challenge`
  }
  if (squad.length < lineup.length) return 'Fill every slot'
  return c.squadRule ? c.squadRule(squad, athleteValue) : null
}

/**
 * The AI bot's answer to a challenge: a greedy search over nation/team groups
 * and a few orderings, keeping the best-scoring squad that passes the rules.
 * Returns null if it finds nothing (the tests make sure every challenge is solvable).
 */
export function benchmarkSquad(sport: LiveSport, c: CareerChallenge) {
  const eligible = sport.athletes.filter((a) => !c.eligible || c.eligible(a))
  const teamSize = (a: Athlete) => sport.athletes.filter((b) => b.team === a.team).length
  const orders: ((x: Athlete, y: Athlete) => number)[] = [
    (x, y) => y.rating - x.rating,
    (x, y) => y.rating / athleteValue(y) - x.rating / athleteValue(x),
    (x, y) => athleteValue(x) - athleteValue(y),
    (x, y) => teamSize(x) - teamSize(y) || y.rating - x.rating,
  ]
  const groups = [eligible, ...[...new Set(eligible.map((a) => a.nation))].map((n) => eligible.filter((a) => a.nation === n)), ...[...new Set(eligible.map((a) => a.team))].map((t) => eligible.filter((a) => a.team === t))]
  let best: { formation: LiveSport['squad']['formations'][number]; lineup: Lineup; score: ReturnType<typeof evaluateSquad> } | null = null
  for (const g of groups)
    for (const order of orders) {
      const sorted = [...g].sort(order)
      for (const f of sport.squad.formations) {
        const used = new Set<string>()
        const lineup: Lineup = []
        for (const slot of f.slots) {
          const pick = sorted.find((a) => !used.has(a.id) && a.positions.includes(slot))
          if (!pick) break
          used.add(pick.id)
          lineup.push(pick)
        }
        if (lineup.length !== f.slots.length || challengeError(c, lineup)) continue
        const score = evaluateSquad(sport, f, lineup)
        if (!best || score.total > best.score.total) best = { formation: f, lineup, score }
      }
    }
  return best
}
