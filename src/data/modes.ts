import type { Mode } from '../types'

export const MODE_LABEL: Record<Mode, string> = {
  debate: 'Debate',
  knowledge: 'Knowledge Duel',
  auction: 'Auction',
  draft: 'Draft Battle',
  prediction: 'Prediction League',
  challenge: 'Career Challenge',
  quiz: 'Cross-Sport Challenge',
}

export interface GameMode {
  id: string
  to: string
  title: string
  icon: string
  blurb: string
  /** How it's played today: "online" (ranked vs people) or "bots" (practice vs AI). */
  play: 'online' | 'bots' | 'community'
  flagship?: boolean
}

export const GAME_MODES: GameMode[] = [
  { id: 'auction', to: '/games/auction', title: 'Auction Mode', icon: '🔨', blurb: 'Equal budgets. Bid for players one at a time, build the best squad, win the Squad Battle.', play: 'bots', flagship: true },
  { id: 'draft', to: '/games/draft', title: 'Draft Battle', icon: '📋', blurb: 'Snake draft from a themed pool. No duplicates. Best lineup wins.', play: 'bots' },
  { id: 'debate', to: '/arena', title: 'Debate Arena', icon: '⚔️', blurb: 'Timed 1v1 debates judged on a rubric. Ranked and verified by the server.', play: 'online' },
  { id: 'knowledge', to: '/games/knowledge', title: 'Guess the Player', icon: '🧠', blurb: 'Three clues, fewer clues = more points. Race the bots.', play: 'bots' },
  { id: 'challenge', to: '/games/challenge', title: 'Career Challenge', icon: '🎯', blurb: 'Build a squad under constraints: one nation, under budget, born after 1998…', play: 'bots' },
  { id: 'goat', to: '/games/goat', title: 'GOAT Rankings', icon: '🐐', blurb: 'Submit your top 10. The community ranking updates live. Disagree? Challenge it to a debate.', play: 'community' },
  { id: 'predictions', to: '/games/predictions', title: 'Prediction League', icon: '🔮', blurb: 'Call match winners, scores and season champions before they lock.', play: 'community' },
  { id: 'cross', to: '/games/cross-sport', title: 'Cross-Sport Challenge', icon: '🌍', blurb: 'Football, basketball, NFL, tennis and random sports. Find your specialization.', play: 'bots' },
]

export const PLAY_LABEL: Record<GameMode['play'], string> = { online: 'Ranked online', bots: 'vs AI bots', community: 'Community' }
