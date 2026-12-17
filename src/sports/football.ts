import { DEBATE_TOPICS } from '../data/debates'
import { GUESS_THE_PLAYER } from '../data/questions'
import { athletes } from './helpers'
import type { SportConfig } from './types'

/**
 * Football. Ratings are BALL KNOWLEDGE game ratings (our own judgement, for
 * gameplay). "team" is the club a player is most associated with, not
 * necessarily their current club, so chemistry stays stable through transfers.
 */

const PREMIER_LEAGUE = ['Arsenal', 'Chelsea', 'Liverpool', 'Man City', 'Man United', 'Tottenham', 'West Ham']
const SERIE_A = ['AC Milan', 'Inter', 'Juventus', 'Napoli', 'Roma']
const TOP_FIVE = [...PREMIER_LEAGUE, 'Stoke City', ...SERIE_A, 'Barcelona', 'Real Madrid', 'PSG', 'Bayern Munich', 'Leverkusen']

export const FOOTBALL_ATHLETES = athletes('fb', [
  // ---- current
  ['Erling Haaland', 'FWD', 91, 'Man City', 'Norway', 2000, 'current'],
  ['Kylian Mbappé', 'FWD', 91, 'PSG', 'France', 1998, 'current'],
  ['Mohamed Salah', 'FWD', 89, 'Liverpool', 'Egypt', 1992, 'current'],
  ['Harry Kane', 'FWD', 89, 'Tottenham', 'England', 1993, 'current'],
  ['Vinícius Júnior', 'FWD', 89, 'Real Madrid', 'Brazil', 2000, 'current'],
  ['Lamine Yamal', 'FWD', 88, 'Barcelona', 'Spain', 2007, 'current'],
  ['Bukayo Saka', 'FWD', 87, 'Arsenal', 'England', 2001, 'current'],
  ['Lautaro Martínez', 'FWD', 87, 'Inter', 'Argentina', 1997, 'current'],
  ['Khvicha Kvaratskhelia', 'FWD', 86, 'Napoli', 'Georgia', 2001, 'current'],
  ['Victor Osimhen', 'FWD', 85, 'Napoli', 'Nigeria', 1998, 'current'],
  ['Son Heung-min', 'FWD', 86, 'Tottenham', 'South Korea', 1992, 'current'],
  ['Kevin De Bruyne', 'MID', 89, 'Man City', 'Belgium', 1991, 'current'],
  ['Rodri', 'MID', 90, 'Man City', 'Spain', 1996, 'current'],
  ['Jude Bellingham', 'MID', 89, 'Real Madrid', 'England', 2003, 'current'],
  ['Pedri', 'MID', 88, 'Barcelona', 'Spain', 2002, 'current'],
  ['Martin Ødegaard', 'MID', 87, 'Arsenal', 'Norway', 1998, 'current'],
  ['Declan Rice', 'MID', 87, 'Arsenal', 'England', 1999, 'current'],
  ['Florian Wirtz', 'MID', 88, 'Leverkusen', 'Germany', 2003, 'current'],
  ['Jamal Musiala', 'MID/FWD', 88, 'Bayern Munich', 'Germany', 2003, 'current'],
  ['Federico Valverde', 'MID', 87, 'Real Madrid', 'Uruguay', 1998, 'current'],
  ['Virgil van Dijk', 'DEF', 89, 'Liverpool', 'Netherlands', 1991, 'current'],
  ['Rúben Dias', 'DEF', 87, 'Man City', 'Portugal', 1997, 'current'],
  ['William Saliba', 'DEF', 87, 'Arsenal', 'France', 2001, 'current'],
  ['Achraf Hakimi', 'DEF', 86, 'PSG', 'Morocco', 1998, 'current'],
  ['Trent Alexander-Arnold', 'DEF/MID', 86, 'Liverpool', 'England', 1998, 'current'],
  ['Alphonso Davies', 'DEF', 84, 'Bayern Munich', 'Canada', 2000, 'current'],
  ['Joško Gvardiol', 'DEF', 85, 'Man City', 'Croatia', 2002, 'current'],
  ['Thibaut Courtois', 'GK', 89, 'Real Madrid', 'Belgium', 1992, 'current'],
  ['Alisson Becker', 'GK', 89, 'Liverpool', 'Brazil', 1992, 'current'],
  ['Gianluigi Donnarumma', 'GK', 87, 'PSG', 'Italy', 1999, 'current'],
  ['Mike Maignan', 'GK', 87, 'AC Milan', 'France', 1995, 'current'],
  // ---- legends
  ['Lionel Messi', 'FWD/MID', 98, 'Barcelona', 'Argentina', 1987, 'legend'],
  ['Cristiano Ronaldo', 'FWD', 97, 'Real Madrid', 'Portugal', 1985, 'legend'],
  ['Pelé', 'FWD', 98, 'Santos', 'Brazil', 1940, 'legend'],
  ['Diego Maradona', 'FWD/MID', 97, 'Napoli', 'Argentina', 1960, 'legend'],
  ['Johan Cruyff', 'FWD/MID', 96, 'Ajax', 'Netherlands', 1947, 'legend'],
  ['Alfredo Di Stéfano', 'FWD', 95, 'Real Madrid', 'Argentina', 1926, 'legend'],
  ['Ronaldo Nazário', 'FWD', 95, 'Inter', 'Brazil', 1976, 'legend'],
  ['Ronaldinho', 'FWD/MID', 93, 'Barcelona', 'Brazil', 1980, 'legend'],
  ['Thierry Henry', 'FWD', 93, 'Arsenal', 'France', 1977, 'legend'],
  ['Marco van Basten', 'FWD', 93, 'AC Milan', 'Netherlands', 1964, 'legend'],
  ['Eusébio', 'FWD', 93, 'Benfica', 'Portugal', 1942, 'legend'],
  ['Zlatan Ibrahimović', 'FWD', 91, 'AC Milan', 'Sweden', 1981, 'legend'],
  ['Didier Drogba', 'FWD', 90, 'Chelsea', 'Ivory Coast', 1978, 'legend'],
  ['Wayne Rooney', 'FWD', 90, 'Man United', 'England', 1985, 'legend'],
  ['George Weah', 'FWD', 90, 'AC Milan', 'Liberia', 1966, 'legend'],
  ['Zinedine Zidane', 'MID', 96, 'Real Madrid', 'France', 1972, 'legend'],
  ['Andrés Iniesta', 'MID', 94, 'Barcelona', 'Spain', 1984, 'legend'],
  ['Xavi', 'MID', 93, 'Barcelona', 'Spain', 1980, 'legend'],
  ['Kaká', 'MID', 92, 'AC Milan', 'Brazil', 1982, 'legend'],
  ['Luka Modrić', 'MID', 92, 'Real Madrid', 'Croatia', 1985, 'legend'],
  ['Andrea Pirlo', 'MID', 92, 'AC Milan', 'Italy', 1979, 'legend'],
  ['Steven Gerrard', 'MID', 91, 'Liverpool', 'England', 1980, 'legend'],
  ['Frank Lampard', 'MID', 90, 'Chelsea', 'England', 1978, 'legend'],
  ['Paul Scholes', 'MID', 90, 'Man United', 'England', 1974, 'legend'],
  ['Patrick Vieira', 'MID', 90, 'Arsenal', 'France', 1976, 'legend'],
  ['Franz Beckenbauer', 'DEF/MID', 96, 'Bayern Munich', 'Germany', 1945, 'legend'],
  ['Paolo Maldini', 'DEF', 95, 'AC Milan', 'Italy', 1968, 'legend'],
  ['Franco Baresi', 'DEF', 94, 'AC Milan', 'Italy', 1960, 'legend'],
  ['Cafu', 'DEF', 92, 'AC Milan', 'Brazil', 1970, 'legend'],
  ['Roberto Carlos', 'DEF', 92, 'Real Madrid', 'Brazil', 1973, 'legend'],
  ['Sergio Ramos', 'DEF', 92, 'Real Madrid', 'Spain', 1986, 'legend'],
  ['Fabio Cannavaro', 'DEF', 91, 'Juventus', 'Italy', 1973, 'legend'],
  ['John Terry', 'DEF', 90, 'Chelsea', 'England', 1980, 'legend'],
  ['Rio Ferdinand', 'DEF', 89, 'Man United', 'England', 1978, 'legend'],
  ['Bobby Moore', 'DEF', 92, 'West Ham', 'England', 1941, 'legend'],
  ['Ashley Cole', 'DEF', 89, 'Chelsea', 'England', 1980, 'legend'],
  ['Lev Yashin', 'GK', 94, 'Dynamo Moscow', 'Soviet Union', 1929, 'legend'],
  ['Gianluigi Buffon', 'GK', 94, 'Juventus', 'Italy', 1978, 'legend'],
  ['Manuel Neuer', 'GK', 93, 'Bayern Munich', 'Germany', 1986, 'legend'],
  ['Iker Casillas', 'GK', 92, 'Real Madrid', 'Spain', 1981, 'legend'],
  ['Peter Schmeichel', 'GK', 91, 'Man United', 'Denmark', 1963, 'legend'],
  ['Gordon Banks', 'GK', 91, 'Stoke City', 'England', 1937, 'legend'],
])

const byName = (n: string) => FOOTBALL_ATHLETES.find((a) => a.name === n)!.id
const named = (...names: string[]) => names.map((n) => ({ id: byName(n), label: n }))

export const football: SportConfig = {
  id: 'football',
  name: 'Football',
  icon: '⚽',
  status: 'live',
  tagline: 'Debates, auctions, drafts, trivia and predictions.',
  rosterName: 'XI',
  positions: [
    { id: 'GK', label: 'Goalkeeper' },
    { id: 'DEF', label: 'Defender' },
    { id: 'MID', label: 'Midfielder' },
    { id: 'FWD', label: 'Forward' },
  ],
  squad: {
    rosterSize: 11,
    chemistryCap: 4,
    formations: [
      { id: '4-3-3', label: '4-3-3', slots: ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD'] },
      { id: '4-4-2', label: '4-4-2', slots: ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'MID', 'FWD', 'FWD'] },
      { id: '4-2-3-1', label: '4-2-3-1', slots: ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'MID', 'MID', 'FWD'] },
      { id: '3-5-2', label: '3-5-2', slots: ['GK', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'MID', 'MID', 'FWD', 'FWD'] },
      { id: '3-4-3', label: '3-4-3', slots: ['GK', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD'] },
    ],
  },
  auction: { budget: 200, minBid: 1, increments: [1, 5, 10] },
  athletes: FOOTBALL_ATHLETES,
  draftPools: [
    { id: 'all-time', label: 'All-time draft', description: 'Every player, every era.', filter: () => true },
    { id: 'premier-league', label: 'Premier League draft', description: 'Players best known for a Premier League club.', filter: (a) => PREMIER_LEAGUE.includes(a.team) },
    { id: 'current', label: 'Current stars draft', description: "Today's players only.", filter: (a) => a.era === 'current' },
    { id: 'legends', label: 'Legends draft', description: 'Historical greats only.', filter: (a) => a.era === 'legend' },
  ],
  challenges: [
    { id: 'new-gen', title: 'New Generation XI', description: 'Only players born in 1998 or later.', eligible: (a) => a.born >= 1998 },
    {
      id: 'budget',
      title: 'Moneyball XI',
      description: 'Build the best XI with a total BK value of $60M or less.',
      squadRule: (s, v) => (s.reduce((t, a) => t + v(a), 0) > 60 ? 'Total value is over $60M' : null),
    },
    {
      id: 'one-nation',
      title: 'One Nation XI',
      description: 'Every player must be from the same country.',
      squadRule: (s) => (new Set(s.map((a) => a.nation)).size > 1 ? 'Players come from more than one country' : null),
    },
    { id: 'serie-a', title: 'Serie A XI', description: 'Only players best known for an Italian club.', eligible: (a) => SERIE_A.includes(a.team) },
    {
      id: 'outside-top5',
      title: 'Hidden Gems XI',
      description: 'At least 3 players best known for clubs outside the big five leagues.',
      squadRule: (s) => (s.filter((a) => !TOP_FIVE.includes(a.team)).length < 3 ? 'Needs 3+ players from outside the big five leagues' : null),
    },
  ],
  debates: DEBATE_TOPICS,
  trivia: GUESS_THE_PLAYER,
  goatLists: [
    {
      id: 'fb-goat',
      title: 'Greatest footballers ever',
      items: named('Lionel Messi', 'Cristiano Ronaldo', 'Pelé', 'Diego Maradona', 'Johan Cruyff', 'Zinedine Zidane', 'Alfredo Di Stéfano', 'Ronaldo Nazário', 'Franz Beckenbauer', 'Paolo Maldini', 'Ronaldinho', 'Andrés Iniesta', 'Thierry Henry', 'Lev Yashin'),
    },
    {
      id: 'fb-pl',
      title: 'Best Premier League players',
      items: named('Thierry Henry', 'Mohamed Salah', 'Kevin De Bruyne', 'Steven Gerrard', 'Frank Lampard', 'Paul Scholes', 'Wayne Rooney', 'Didier Drogba', 'Patrick Vieira', 'Virgil van Dijk', 'Harry Kane', 'Erling Haaland', 'John Terry', 'Peter Schmeichel'),
    },
    {
      id: 'fb-teams',
      title: 'Greatest club teams of all time',
      items: [
        { id: 'barca-2009', label: 'Barcelona 2008–11' },
        { id: 'milan-1989', label: 'AC Milan 1988–90' },
        { id: 'madrid-1956', label: 'Real Madrid 1955–60' },
        { id: 'ajax-1971', label: 'Ajax 1970–73' },
        { id: 'united-1999', label: 'Man United 1998–99' },
        { id: 'arsenal-2004', label: 'Arsenal Invincibles 2003–04' },
        { id: 'city-2023', label: 'Man City 2022–23' },
        { id: 'bayern-2013', label: 'Bayern Munich 2012–13' },
        { id: 'madrid-2017', label: 'Real Madrid 2015–18' },
        { id: 'inter-2010', label: 'Inter 2009–10' },
      ],
    },
  ],
  predictions: [
    { id: 'fb-pl-2027', title: 'Premier League champions 2026–27', kind: 'future', options: ['Arsenal', 'Liverpool', 'Man City', 'Chelsea', 'Man United', 'Tottenham', 'Other'], withScore: false, lockAt: '2027-01-31T23:59:00Z', demo: false },
    { id: 'fb-ucl-2027', title: 'Champions League winners 2026–27', kind: 'future', options: ['Real Madrid', 'Man City', 'Bayern Munich', 'PSG', 'Barcelona', 'Arsenal', 'Liverpool', 'Inter', 'Other'], withScore: false, lockAt: '2027-02-15T23:59:00Z', demo: false },
    { id: 'fb-demo-derby', title: 'Demo: North London derby', kind: 'match', options: ['Arsenal', 'Tottenham'], withScore: true, lockAt: '2027-06-30T18:00:00Z', demo: true },
    { id: 'fb-demo-clasico', title: 'Demo: El Clásico', kind: 'match', options: ['Real Madrid', 'Barcelona'], withScore: true, lockAt: '2027-06-30T18:00:00Z', demo: true },
    { id: 'fb-demo-settled', title: 'Demo (settled): Liverpool vs Man United', kind: 'match', options: ['Liverpool', 'Man United'], withScore: true, lockAt: '2026-01-01T15:00:00Z', demo: true, result: { winner: 'Liverpool', score: [2, 1] } },
  ],
}
