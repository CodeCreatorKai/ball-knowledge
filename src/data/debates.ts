import type { DebateTopic } from '../types'

export const DEBATE_TOPICS: DebateTopic[] = [
  {
    id: 'messi-ronaldo',
    title: 'Prime Messi vs. prime Cristiano Ronaldo',
    sideA: 'Prime Messi',
    sideB: 'Prime Ronaldo',
    category: 'GOAT Debate',
    hot: true,
  },
  {
    id: 'henry-salah',
    title: 'Henry vs. Salah: greatest Premier League attacker?',
    sideA: 'Thierry Henry',
    sideB: 'Mohamed Salah',
    category: 'Premier League',
  },
  {
    id: 'rodri-dm',
    title: 'Is Rodri the best defensive midfielder of his generation?',
    sideA: 'Yes, Rodri is',
    sideB: 'No, someone else is',
    category: 'Tactics',
  },
  {
    id: 'ucl-vs-wc',
    title: 'Is the Champions League harder to win than the World Cup?',
    sideA: 'Champions League is harder',
    sideB: 'World Cup is harder',
    category: 'Competitions',
    hot: true,
  },
  {
    id: 'neymar-ronaldinho',
    title: 'Was Neymar more talented than Ronaldinho?',
    sideA: 'Neymar',
    sideB: 'Ronaldinho',
    category: 'Talent',
  },
  {
    id: 'gerrard-lampard',
    title: 'Gerrard vs. Lampard: better midfielder at their peak?',
    sideA: 'Steven Gerrard',
    sideB: 'Frank Lampard',
    category: 'Premier League',
  },
]

/** Rotates daily so everyone sees the same Daily Debate. */
export function dailyTopic(date = new Date()): DebateTopic {
  const day = Math.floor(date.getTime() / 86_400_000)
  return DEBATE_TOPICS[day % DEBATE_TOPICS.length]
}

export function topicById(id: string | null | undefined): DebateTopic | undefined {
  return DEBATE_TOPICS.find((t) => t.id === id)
}
