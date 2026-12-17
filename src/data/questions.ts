import type { GuessQuestion } from '../types'

/** Clues go from vague to obvious. Facts checked December 2026. */
export const GUESS_THE_PLAYER: GuessQuestion[] = [
  {
    id: 'modric',
    clues: ['Played for Tottenham and Real Madrid', "Won the 2018 Ballon d'Or", 'Croatian midfielder'],
    answer: 'Luka Modrić',
    aliases: ['modric', 'luka modric'],
  },
  {
    id: 'henry',
    clues: ['Played for Monaco, Juventus and Barcelona', "Arsenal's all-time top scorer", 'French striker, 1998 World Cup winner'],
    answer: 'Thierry Henry',
    aliases: ['henry'],
  },
  {
    id: 'drogba',
    clues: ['Played for Marseille and Galatasaray', 'Scored the equaliser and the winning penalty in the 2012 Champions League final', 'Ivorian striker'],
    answer: 'Didier Drogba',
    aliases: ['drogba'],
  },
  {
    id: 'pirlo',
    clues: ['Played for Inter, AC Milan and Juventus', 'Won the 2006 World Cup', 'Italian deep-lying playmaker'],
    answer: 'Andrea Pirlo',
    aliases: ['pirlo'],
  },
  {
    id: 'zlatan',
    clues: ['Won league titles in the Netherlands, Italy, Spain and France', 'Played for Barcelona and both Milan clubs', 'Swedish striker'],
    answer: 'Zlatan Ibrahimović',
    aliases: ['zlatan', 'ibrahimovic', 'zlatan ibrahimovic'],
  },
  {
    id: 'vvd',
    clues: ['Played for Groningen, Celtic and Southampton', "Became the world's most expensive defender in 2018", 'Dutch centre-back'],
    answer: 'Virgil van Dijk',
    aliases: ['van dijk', 'vvd', 'virgil'],
  },
  {
    id: 'kante',
    clues: ['Won back-to-back Premier League titles with two different clubs', 'Played for Caen and Leicester City', 'French midfielder, 2018 World Cup winner'],
    answer: "N'Golo Kanté",
    aliases: ['kante', 'ngolo kante', 'n golo kante'],
  },
  {
    id: 'haaland',
    clues: ['Played for Molde and Red Bull Salzburg', 'Scored 36 Premier League goals in his first season', 'Norwegian striker'],
    answer: 'Erling Haaland',
    aliases: ['haaland', 'erling'],
  },
]

export function shuffled<T>(items: T[], count = items.length): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.slice(0, count)
}
