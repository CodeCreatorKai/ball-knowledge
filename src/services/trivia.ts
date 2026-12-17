import type { GuessQuestion } from '../types'

export const CLUE_POINTS = [100, 70, 40] as const

export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function isCorrectGuess(guess: string, q: Pick<GuessQuestion, 'answer' | 'aliases'>): boolean {
  const g = normalize(guess)
  if (!g) return false
  return [q.answer, ...q.aliases].some((a) => normalize(a) === g)
}
