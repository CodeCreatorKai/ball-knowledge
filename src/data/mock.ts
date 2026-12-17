/** Sample community players for the local emulator (npm run seed). All usernames are made up. */
export interface SamplePlayer {
  username: string
  favoriteTeam: string
  /** Rough skill; the seed spreads it across ladders. */
  base: number
  /** Which sport they mostly play. */
  lean: 'football' | 'basketball' | 'both'
  wins: number
  losses: number
  isFriend?: boolean
}

export const PLAYERS: SamplePlayer[] = [
  { username: 'TikiTakaTom', favoriteTeam: 'Barcelona', base: 1780, lean: 'football', wins: 61, losses: 19 },
  { username: 'FalseNine', favoriteTeam: 'Arsenal', base: 1700, lean: 'both', wins: 54, losses: 23, isFriend: true },
  { username: 'SkyhookSid', favoriteTeam: 'LA Lakers', base: 1690, lean: 'basketball', wins: 50, losses: 22 },
  { username: 'GegenPressGabi', favoriteTeam: 'Liverpool', base: 1600, lean: 'football', wins: 47, losses: 25 },
  { username: 'xG_Merchant', favoriteTeam: 'Man City', base: 1580, lean: 'both', wins: 39, losses: 22, isFriend: true },
  { username: 'PickAndRollPat', favoriteTeam: 'Boston Celtics', base: 1520, lean: 'basketball', wins: 36, losses: 24, isFriend: true },
  { username: 'Regista8', favoriteTeam: 'Juventus', base: 1450, lean: 'football', wins: 33, losses: 24 },
  { username: 'TopBinsTariq', favoriteTeam: 'Chelsea', base: 1380, lean: 'football', wins: 28, losses: 21, isFriend: true },
  { username: 'SplashZone', favoriteTeam: 'Golden State Warriors', base: 1340, lean: 'basketball', wins: 26, losses: 22 },
  { username: 'ParkTheBus', favoriteTeam: 'Inter', base: 1300, lean: 'both', wins: 25, losses: 26 },
  { username: 'NutmegNadia', favoriteTeam: 'Real Madrid', base: 1240, lean: 'football', wins: 19, losses: 17, isFriend: true },
  { username: 'OffsideOllie', favoriteTeam: 'Tottenham', base: 1110, lean: 'football', wins: 14, losses: 18, isFriend: true },
  { username: 'BoxToBoxBen', favoriteTeam: 'Man United', base: 990, lean: 'both', wins: 9, losses: 14 },
]

export const FRIENDS = PLAYERS.filter((p) => p.isFriend)

const LADDER_IDS = ['debate', 'knowledge', 'auction', 'draft', 'prediction'] as const
const OFFSETS: Record<(typeof LADDER_IDS)[number], number> = { debate: 40, knowledge: -30, auction: 10, draft: -60, prediction: -120 }

/**
 * A sample player as a users/{uid} document. Pure (no imports), so both the
 * emulator seed script and the in-browser demo can use it.
 */
export function sampleUserDoc(p: SamplePlayer) {
  const ladders: Record<string, Record<string, number>> = {}
  const ladderGames: Record<string, Record<string, number>> = {}
  const played: number[] = []
  for (const sport of ['football', 'basketball']) {
    const main = p.lean === 'both' || p.lean === sport
    ladders[sport] = {}
    ladderGames[sport] = {}
    for (const m of LADDER_IDS) {
      const wobble = ((p.username.length * 37 + m.length * 11 + sport.length * 7) % 90) - 45
      ladders[sport][m] = Math.max(0, main ? p.base + OFFSETS[m] + wobble : 1000)
      ladderGames[sport][m] = main ? 12 + (p.wins % 9) : 0
      if (main) played.push(ladders[sport][m])
    }
  }
  return {
    username: p.username,
    usernameLower: p.username.toLowerCase(),
    favoriteTeam: p.favoriteTeam,
    ladders,
    ladderGames,
    overall: Math.round(played.reduce((a, b) => a + b, 0) / played.length),
    xp: (p.wins * 30 + p.losses * 12) * 2,
    wins: p.wins,
    losses: p.losses,
    draws: 0,
    practice: { day: '', xpToday: 0, lastAtMs: 0 },
    createdAtMs: 0,
  }
}

export const FRIEND_ACTIVITY = [
  { who: 'FalseNine', text: 'won a ranked debate on Henry vs. Salah', when: '12m', tone: 'win' as const },
  { who: 'PickAndRollPat', text: 'won a basketball auction with a $38M starting five', when: '40m', tone: 'win' as const },
  { who: 'NutmegNadia', text: 'reached Professional division', when: '1h', tone: 'gold' as const },
  { who: 'xG_Merchant', text: 'scored 380 in a Knowledge Duel', when: '3h', tone: 'win' as const },
  { who: 'OffsideOllie', text: 'lost a Hot Seat on "Kane is the best English striker ever"', when: '5h', tone: 'loss' as const },
  { who: 'TopBinsTariq', text: 'entered the Class Championship', when: '1d', tone: 'neutral' as const },
]

export interface Tournament {
  id: string
  name: string
  format: 'Knockout' | 'League' | 'Groups' | 'Grand Final'
  mode: 'Debate' | 'Knowledge'
  entrants: number
  capacity: number
  starts: string
  status: 'Open' | 'Live' | 'Finished'
  isPrivate: boolean
}

export const TOURNAMENTS: Tournament[] = [
  { id: 'class-champ', name: 'Class Championship', format: 'Knockout', mode: 'Debate', entrants: 16, capacity: 16, starts: 'Live now', status: 'Live', isPrivate: true },
  { id: 'friday-league', name: 'Friday Night League', format: 'League', mode: 'Knowledge', entrants: 6, capacity: 8, starts: 'Fri 19:00', status: 'Open', isPrivate: true },
  { id: 's1-open', name: 'Season 1 Open', format: 'Groups', mode: 'Debate', entrants: 41, capacity: 64, starts: 'Jan 10', status: 'Open', isPrivate: false },
  { id: 'trivia-final', name: 'Statistical Genius Grand Final', format: 'Grand Final', mode: 'Knowledge', entrants: 8, capacity: 8, starts: 'Dec 2', status: 'Finished', isPrivate: false },
]

/** Round-of-16 bracket for the Class Championship. `null` = not played yet. */
export const CLASS_BRACKET: { a: string; b: string; winner: 'a' | 'b' | null }[][] = [
  [
    { a: 'TikiTakaTom', b: 'BoxToBoxBen', winner: 'a' },
    { a: 'Regista8', b: 'OffsideOllie', winner: 'a' },
    { a: 'FalseNine', b: 'Libero_Lu', winner: 'a' },
    { a: 'NutmegNadia', b: 'ParkTheBus', winner: 'a' },
    { a: 'xG_Merchant', b: 'PanenkaPete', winner: 'a' },
    { a: 'TopBinsTariq', b: 'Trequartista', winner: 'b' },
    { a: 'GegenPressGabi', b: 'CleanSheetCal', winner: 'a' },
    { a: 'You', b: 'StoppageTimeSam', winner: 'a' },
  ],
  [
    { a: 'TikiTakaTom', b: 'Regista8', winner: 'a' },
    { a: 'FalseNine', b: 'NutmegNadia', winner: 'b' },
    { a: 'xG_Merchant', b: 'Trequartista', winner: null },
    { a: 'GegenPressGabi', b: 'You', winner: null },
  ],
  [
    { a: 'TikiTakaTom', b: 'NutmegNadia', winner: null },
    { a: 'TBD', b: 'TBD', winner: null },
  ],
  [{ a: 'TBD', b: 'TBD', winner: null }],
]

export const ACHIEVEMENTS = [
  { id: 'first-victory', name: 'First Victory', desc: 'Win your first match in any mode', icon: '🏁' },
  { id: 'debate-streak', name: 'Debate Streak', desc: 'Win 3 debates in a row', icon: '🔥' },
  { id: 'trivia-specialist', name: 'Trivia Specialist', desc: 'Score 400+ in a Knowledge Duel', icon: '🧠' },
  { id: 'giant-killer', name: 'Giant Killer', desc: 'Beat someone rated 200+ above you', icon: '🗡️' },
  { id: 'comeback', name: 'Comeback Win', desc: 'Win after losing your previous two', icon: '↩️' },
  { id: 'champion', name: 'Tournament Champion', desc: 'Win any tournament', icon: '🏆' },
  { id: 'founder', name: 'Season One Founder', desc: 'Joined during Season 1', icon: '⭐' },
  { id: 'auctioneer', name: 'Auction Master', desc: 'Win an Auction Squad Battle', icon: '🔨' },
  { id: 'draft-king', name: 'Draft King', desc: 'Win a Draft Battle', icon: '📋' },
  { id: 'all-rounder', name: 'All-Rounder', desc: 'Play in both football and basketball', icon: '🌍' },
] as const

export const SEASON = { name: 'Season 1: The First Generation', week: 3, totalWeeks: 8, endsIn: '5 weeks' }
