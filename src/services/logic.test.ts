import { describe, expect, it } from 'vitest'
import { divisionFor, eloUpdate, expectedScore, kFactor, softReset } from './ratings'
import { decideVerdict, emptyScores, turnSequence, weightedScore } from './debate'
import { isCorrectGuess, normalize } from './trivia'

describe('divisions', () => {
  it('maps ratings to the blueprint bands', () => {
    expect(divisionFor(0).division.name).toBe('Rookie')
    expect(divisionFor(799).division.name).toBe('Rookie')
    expect(divisionFor(800).division.name).toBe('Sunday League')
    expect(divisionFor(1000).division.name).toBe('Academy')
    expect(divisionFor(1399).division.name).toBe('Professional')
    expect(divisionFor(1650).division.name).toBe('Elite')
    expect(divisionFor(2200).division.name).toBe('Generational')
  })
  it('reports progress to the next division', () => {
    const info = divisionFor(1100)
    expect(info.next?.name).toBe('Professional')
    expect(info.progress).toBeCloseTo(0.5)
    expect(info.pointsToNext).toBe(100)
    expect(divisionFor(1900).progress).toBe(1)
  })
})

describe('elo', () => {
  it('equal players split 50/50', () => {
    expect(expectedScore(1200, 1200)).toBeCloseTo(0.5)
    const r = eloUpdate(1200, 1200, 1, 24)
    expect(r.deltaA).toBe(12)
    expect(r.deltaB).toBe(-12)
  })
  it('beating a higher-rated opponent earns more than beating a lower one', () => {
    const upset = eloUpdate(1000, 1400, 1).deltaA
    const expected = eloUpdate(1400, 1000, 1).deltaA
    expect(upset).toBeGreaterThan(expected)
  })
  it('losing to a lower-rated opponent costs more', () => {
    const badLoss = eloUpdate(1400, 1000, 0).deltaA
    const fairLoss = eloUpdate(1000, 1400, 0).deltaA
    expect(badLoss).toBeLessThan(fairLoss)
  })
  it('draws move ratings toward each other', () => {
    const r = eloUpdate(1500, 1100, 0.5)
    expect(r.deltaA).toBeLessThan(0)
    expect(r.deltaB).toBeGreaterThan(0)
  })
  it('k-factor, overall and soft reset', () => {
    expect(kFactor(1000, 3)).toBe(40)
    expect(kFactor(1900, 50)).toBe(16)
    expect(softReset(1600)).toBe(1300)
    expect(softReset(800)).toBe(900)
  })
})

describe('debate', () => {
  it('alternates turns through three stages', () => {
    const seq = turnSequence()
    expect(seq).toHaveLength(6)
    expect(seq[0]).toEqual({ stage: 'opening', side: 'A' })
    expect(seq[5]).toEqual({ stage: 'closing', side: 'B' })
  })
  it('weights the rubric 30/25/25/20', () => {
    expect(weightedScore(emptyScores(10))).toBe(100)
    expect(weightedScore({ evidence: 10, knowledge: 0, reasoning: 0, rebuttal: 0 })).toBe(30)
  })
  it('averages judges and declares close results a draw', () => {
    const strong = emptyScores(8)
    const weak = emptyScores(5)
    expect(decideVerdict([{ A: strong, B: weak }, { A: strong, B: weak }]).winner).toBe('A')
    expect(decideVerdict([{ A: strong, B: weak }, { A: weak, B: strong }]).winner).toBe('draw')
    expect(() => decideVerdict([])).toThrow()
  })
})

describe('trivia answers', () => {
  it('ignores accents, case and spacing', () => {
    expect(normalize('  Luka MODRIĆ ')).toBe('luka modric')
    expect(isCorrectGuess('modric', { answer: 'Luka Modrić', aliases: ['modric'] })).toBe(true)
    expect(isCorrectGuess('Luka Modric', { answer: 'Luka Modrić', aliases: [] })).toBe(true)
    expect(isCorrectGuess('Kroos', { answer: 'Luka Modrić', aliases: ['modric'] })).toBe(false)
  })
})
