import { athletes } from './helpers'
import type { SportConfig } from './types'

/** Basketball (NBA). Ratings are BALL KNOWLEDGE game ratings; "team" is the franchise most associated with the player. */

export const BASKETBALL_ATHLETES = athletes('bb', [
  // ---- current
  ['Nikola Jokić', 'C', 96, 'Denver Nuggets', 'Serbia', 1995, 'current'],
  ['Shai Gilgeous-Alexander', 'G', 95, 'Oklahoma City Thunder', 'Canada', 1998, 'current'],
  ['Giannis Antetokounmpo', 'F', 95, 'Milwaukee Bucks', 'Greece', 1994, 'current'],
  ['Luka Dončić', 'G', 94, 'Dallas Mavericks', 'Slovenia', 1999, 'current'],
  ['Stephen Curry', 'G', 94, 'Golden State Warriors', 'USA', 1988, 'current'],
  ['LeBron James', 'F', 95, 'Cleveland Cavaliers', 'USA', 1984, 'current'],
  ['Kevin Durant', 'F', 93, 'Oklahoma City Thunder', 'USA', 1988, 'current'],
  ['Victor Wembanyama', 'C', 92, 'San Antonio Spurs', 'France', 2004, 'current'],
  ['Jayson Tatum', 'F', 92, 'Boston Celtics', 'USA', 1998, 'current'],
  ['Anthony Edwards', 'G', 91, 'Minnesota Timberwolves', 'USA', 2001, 'current'],
  ['Joel Embiid', 'C', 91, 'Philadelphia 76ers', 'Cameroon', 1994, 'current'],
  ['Anthony Davis', 'F/C', 90, 'LA Lakers', 'USA', 1993, 'current'],
  ['Jalen Brunson', 'G', 89, 'New York Knicks', 'USA', 1996, 'current'],
  ['Donovan Mitchell', 'G', 89, 'Cleveland Cavaliers', 'USA', 1996, 'current'],
  ['Devin Booker', 'G', 88, 'Phoenix Suns', 'USA', 1996, 'current'],
  ['Jaylen Brown', 'F/G', 88, 'Boston Celtics', 'USA', 1996, 'current'],
  ['Kawhi Leonard', 'F', 89, 'San Antonio Spurs', 'USA', 1991, 'current'],
  ['Damian Lillard', 'G', 88, 'Portland Trail Blazers', 'USA', 1990, 'current'],
  ['Domantas Sabonis', 'C', 86, 'Sacramento Kings', 'Lithuania', 1996, 'current'],
  ['Tyrese Haliburton', 'G', 87, 'Indiana Pacers', 'USA', 2000, 'current'],
  ['Bam Adebayo', 'C', 86, 'Miami Heat', 'USA', 1997, 'current'],
  ['Paolo Banchero', 'F', 86, 'Orlando Magic', 'USA', 2002, 'current'],
  ['Chet Holmgren', 'C', 85, 'Oklahoma City Thunder', 'USA', 2002, 'current'],
  ['Cade Cunningham', 'G', 87, 'Detroit Pistons', 'USA', 2001, 'current'],
  // ---- legends
  ['Michael Jordan', 'G', 99, 'Chicago Bulls', 'USA', 1963, 'legend'],
  ['Kareem Abdul-Jabbar', 'C', 97, 'LA Lakers', 'USA', 1947, 'legend'],
  ['Magic Johnson', 'G', 96, 'LA Lakers', 'USA', 1959, 'legend'],
  ['Larry Bird', 'F', 96, 'Boston Celtics', 'USA', 1956, 'legend'],
  ['Kobe Bryant', 'G', 95, 'LA Lakers', 'USA', 1978, 'legend'],
  ['Tim Duncan', 'F/C', 95, 'San Antonio Spurs', 'USA', 1976, 'legend'],
  ["Shaquille O'Neal", 'C', 95, 'LA Lakers', 'USA', 1972, 'legend'],
  ['Wilt Chamberlain', 'C', 95, 'Philadelphia 76ers', 'USA', 1936, 'legend'],
  ['Bill Russell', 'C', 94, 'Boston Celtics', 'USA', 1934, 'legend'],
  ['Hakeem Olajuwon', 'C', 94, 'Houston Rockets', 'Nigeria', 1963, 'legend'],
  ['Dirk Nowitzki', 'F', 92, 'Dallas Mavericks', 'Germany', 1978, 'legend'],
  ['Kevin Garnett', 'F', 91, 'Minnesota Timberwolves', 'USA', 1976, 'legend'],
  ['Steve Nash', 'G', 90, 'Phoenix Suns', 'Canada', 1974, 'legend'],
  ['Allen Iverson', 'G', 90, 'Philadelphia 76ers', 'USA', 1975, 'legend'],
  ['Dwyane Wade', 'G', 91, 'Miami Heat', 'USA', 1982, 'legend'],
  ['Charles Barkley', 'F', 91, 'Phoenix Suns', 'USA', 1963, 'legend'],
  ['Scottie Pippen', 'F', 90, 'Chicago Bulls', 'USA', 1965, 'legend'],
  ['Dennis Rodman', 'F', 86, 'Chicago Bulls', 'USA', 1961, 'legend'],
  ['Manu Ginóbili', 'G', 87, 'San Antonio Spurs', 'Argentina', 1977, 'legend'],
  ['Pau Gasol', 'F/C', 88, 'LA Lakers', 'Spain', 1980, 'legend'],
])

const byName = (n: string) => BASKETBALL_ATHLETES.find((a) => a.name === n)!.id
const named = (...names: string[]) => names.map((n) => ({ id: byName(n), label: n }))

export const basketball: SportConfig = {
  id: 'basketball',
  name: 'Basketball',
  icon: '🏀',
  status: 'live',
  tagline: 'NBA debates, auctions, drafts and trivia.',
  rosterName: 'Starting Five',
  positions: [
    { id: 'G', label: 'Guard' },
    { id: 'F', label: 'Forward' },
    { id: 'C', label: 'Center' },
  ],
  squad: {
    rosterSize: 5,
    chemistryCap: 3,
    formations: [
      { id: 'standard', label: 'Standard (2G · 2F · C)', slots: ['G', 'G', 'F', 'F', 'C'] },
      { id: 'small-ball', label: 'Small ball (2G · 3F)', slots: ['G', 'G', 'F', 'F', 'F'] },
      { id: 'twin-towers', label: 'Twin towers (2G · F · 2C)', slots: ['G', 'G', 'F', 'C', 'C'] },
    ],
  },
  auction: { budget: 120, minBid: 1, increments: [1, 5, 10] },
  athletes: BASKETBALL_ATHLETES,
  draftPools: [
    { id: 'all-time', label: 'All-time draft', description: 'Every player, every era.', filter: () => true },
    { id: 'current', label: 'Current stars draft', description: "Today's players only.", filter: (a) => a.era === 'current' },
    { id: 'legends', label: 'Legends draft', description: 'Historical greats only.', filter: (a) => a.era === 'legend' },
    { id: 'international', label: 'International draft', description: 'Players from outside the USA.', filter: (a) => a.nation !== 'USA' },
  ],
  challenges: [
    { id: 'bb-international', title: 'International Five', description: 'Only players from outside the USA.', eligible: (a) => a.nation !== 'USA' },
    { id: 'bb-new-gen', title: 'New Generation Five', description: 'Only players born in 1998 or later.', eligible: (a) => a.born >= 1998 },
    {
      id: 'bb-franchise',
      title: 'Franchise Five',
      description: 'All five players must be best known for the same franchise.',
      squadRule: (s) => (new Set(s.map((a) => a.team)).size > 1 ? 'Players come from more than one franchise' : null),
    },
    {
      id: 'bb-budget',
      title: 'Moneyball Five',
      description: 'Build the best five with a total BK value of $30M or less.',
      squadRule: (s, v) => (s.reduce((t, a) => t + v(a), 0) > 30 ? 'Total value is over $30M' : null),
    },
  ],
  debates: [
    { id: 'bb-jordan-lebron', title: 'Michael Jordan vs. LeBron James: the GOAT?', sideA: 'Michael Jordan', sideB: 'LeBron James', category: 'GOAT Debate', hot: true },
    { id: 'bb-curry-shooter', title: 'Is Stephen Curry the greatest shooter ever?', sideA: 'Yes, Curry is', sideB: 'No, someone else is', category: 'Legacy' },
    { id: 'bb-jokic-big', title: 'Is Nikola Jokić the best passing big man ever?', sideA: 'Yes, Jokić is', sideB: 'No, someone else is', category: 'Skills' },
    { id: 'bb-bulls-warriors', title: '1996 Bulls vs. 2017 Warriors: who wins a series?', sideA: '1996 Bulls', sideB: '2017 Warriors', category: 'Dream Matchup', hot: true },
    { id: 'bb-kobe-shaq', title: 'Who mattered more to the 2000–02 Lakers: Kobe or Shaq?', sideA: 'Kobe Bryant', sideB: "Shaquille O'Neal", category: 'Dynasties' },
    { id: 'bb-eras', title: 'Is the NBA better now than in the 1990s?', sideA: 'Today is better', sideB: 'The 90s were better', category: 'Eras' },
  ],
  trivia: [
    { id: 'bb-jokic', clues: ['Drafted 41st overall in 2014', 'Won MVP in 2021, 2022 and 2024', 'Serbian center'], answer: 'Nikola Jokić', aliases: ['jokic', 'nikola jokic'] },
    { id: 'bb-dirk', clues: ['Spent all 21 seasons with one franchise', 'Finals MVP in 2011', 'German forward'], answer: 'Dirk Nowitzki', aliases: ['dirk', 'nowitzki'] },
    { id: 'bb-kobe', clues: ['Drafted by Charlotte and traded on draft night', 'Scored 81 points in a game in 2006', 'Five-time champion shooting guard'], answer: 'Kobe Bryant', aliases: ['kobe', 'bryant'] },
    { id: 'bb-curry', clues: ['Played college basketball at Davidson', 'First unanimous MVP, in 2016', 'Golden State point guard'], answer: 'Stephen Curry', aliases: ['steph curry', 'curry', 'steph'] },
    { id: 'bb-giannis', clues: ['Drafted 15th overall in 2013', 'Scored 50 in the 2021 title-clinching game', 'Greek forward'], answer: 'Giannis Antetokounmpo', aliases: ['giannis', 'antetokounmpo'] },
    { id: 'bb-hakeem', clues: ['Born in Lagos', 'First pick in 1984, ahead of Michael Jordan', 'Houston center with back-to-back titles'], answer: 'Hakeem Olajuwon', aliases: ['hakeem', 'olajuwon'] },
    { id: 'bb-wemby', clues: ['Played for Metropolitans 92 in France', 'First overall pick in 2023', 'French center in San Antonio'], answer: 'Victor Wembanyama', aliases: ['wembanyama', 'wemby'] },
    { id: 'bb-duncan', clues: ['Played college basketball at Wake Forest', 'Won five titles with one franchise', 'Nicknamed "The Big Fundamental"'], answer: 'Tim Duncan', aliases: ['duncan'] },
  ],
  goatLists: [
    {
      id: 'bb-goat',
      title: 'Greatest NBA players ever',
      items: named('Michael Jordan', 'LeBron James', 'Kareem Abdul-Jabbar', 'Magic Johnson', 'Larry Bird', 'Bill Russell', 'Wilt Chamberlain', 'Kobe Bryant', 'Tim Duncan', "Shaquille O'Neal", 'Hakeem Olajuwon', 'Stephen Curry', 'Kevin Durant', 'Nikola Jokić'),
    },
    {
      id: 'bb-guards',
      title: 'Best guards ever',
      items: named('Michael Jordan', 'Magic Johnson', 'Stephen Curry', 'Kobe Bryant', 'Dwyane Wade', 'Allen Iverson', 'Steve Nash', 'Shai Gilgeous-Alexander', 'Luka Dončić', 'Damian Lillard', 'Manu Ginóbili'),
    },
  ],
  predictions: [
    { id: 'bb-champ-2027', title: 'NBA champions 2026–27', kind: 'future', options: ['Oklahoma City Thunder', 'Boston Celtics', 'Denver Nuggets', 'New York Knicks', 'Cleveland Cavaliers', 'San Antonio Spurs', 'Other'], withScore: false, lockAt: '2027-03-01T23:59:00Z', demo: false },
    { id: 'bb-mvp-2027', title: 'NBA MVP 2026–27', kind: 'future', options: ['Shai Gilgeous-Alexander', 'Nikola Jokić', 'Victor Wembanyama', 'Luka Dončić', 'Giannis Antetokounmpo', 'Other'], withScore: false, lockAt: '2027-03-01T23:59:00Z', demo: false },
    { id: 'bb-demo-classic', title: 'Demo: Celtics vs Lakers', kind: 'match', options: ['Boston Celtics', 'LA Lakers'], withScore: false, lockAt: '2027-06-30T18:00:00Z', demo: true },
    { id: 'bb-demo-settled', title: 'Demo (settled): Knicks vs Heat', kind: 'match', options: ['New York Knicks', 'Miami Heat'], withScore: false, lockAt: '2026-01-01T15:00:00Z', demo: true, result: { winner: 'New York Knicks' } },
  ],
}
