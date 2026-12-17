import type { MatchRecord } from '../types'

/**
 * A light-touch identity tag from what you actually play, e.g.
 * "Football Specialist", "Basketball Expert", "All-Rounder".
 */
export function specialization(history: Pick<MatchRecord, 'sport' | 'mode' | 'outcome'>[]): { title: string; detail: string } {
  const bySport = { football: 0, basketball: 0 }
  const wins = { football: 0, basketball: 0 }
  for (const m of history) {
    if (m.sport === 'football' || m.sport === 'basketball') {
      bySport[m.sport]++
      if (m.outcome === 'W') wins[m.sport]++
    }
  }
  const total = bySport.football + bySport.basketball
  if (total < 3) return { title: 'Rookie Scout', detail: 'Play a few games to earn a specialization' }
  const share = bySport.football / total
  if (share > 0.35 && share < 0.65) return { title: 'All-Rounder', detail: 'Plays football and basketball equally' }
  const main = share >= 0.65 ? 'football' : 'basketball'
  const label = main === 'football' ? 'Football' : 'Basketball'
  const winRate = wins[main] / Math.max(1, bySport[main])
  return winRate >= 0.6 && bySport[main] >= 5 ? { title: `${label} Expert`, detail: `Wins ${Math.round(winRate * 100)}% of ${label.toLowerCase()} games` } : { title: `${label} Specialist`, detail: `${Math.round((main === 'football' ? share : 1 - share) * 100)}% of games are ${label.toLowerCase()}` }
}

/** Cross-Sport quiz: which category you're strongest in. */
export function quizSpecialization(byCategory: Record<string, { right: number; asked: number }>): string {
  const entries = Object.entries(byCategory).filter(([, v]) => v.asked > 0)
  const all = entries.every(([, v]) => v.right / v.asked >= 0.75)
  if (entries.length >= 4 && all) return 'All-Rounder'
  const best = entries.sort((a, b) => b[1].right / b[1].asked - a[1].right / a[1].asked || b[1].right - a[1].right)[0]
  const names: Record<string, string> = { football: 'Football Specialist', basketball: 'Basketball Expert', nfl: 'Gridiron Brain', tennis: 'Tennis Analyst', general: 'Sports Polymath' }
  return best && best[1].right > 0 ? names[best[0]] : 'Rookie Scout'
}
