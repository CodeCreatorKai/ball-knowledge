import { HttpsError } from 'firebase-functions/v2/https'
import { RUBRIC, type RubricScores } from '../../src/services/debate'
import { ROOM_CODE_RULE } from '../../src/services/rooms'

/** Input checks. Every value from the browser is untrusted. */

export const USERNAME_RULE = /^[A-Za-z0-9_]{3,16}$/

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function requireData(data: unknown): Record<string, unknown> {
  if (!isObject(data)) throw new HttpsError('invalid-argument', 'Missing request data')
  return data
}

export function requireCode(v: unknown): string {
  const code = typeof v === 'string' ? v.trim().toUpperCase() : ''
  if (!ROOM_CODE_RULE.test(code)) throw new HttpsError('invalid-argument', 'That is not a valid room code')
  return code
}

export function requireUsername(v: unknown): string {
  if (typeof v !== 'string' || !USERNAME_RULE.test(v)) {
    throw new HttpsError('invalid-argument', 'Usernames are 3–16 letters, numbers or underscores')
  }
  return v
}

export function optionalText(v: unknown, max: number): string {
  if (v === undefined || v === null) return ''
  if (typeof v !== 'string') throw new HttpsError('invalid-argument', 'Expected text')
  return v.trim().slice(0, max)
}

export function requireScores(v: unknown): RubricScores {
  if (!isObject(v)) throw new HttpsError('invalid-argument', 'Missing scores')
  const out = {} as RubricScores
  for (const c of RUBRIC) {
    const n = v[c.id]
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 10) {
      throw new HttpsError('invalid-argument', `Score for ${c.label} must be a whole number from 0 to 10`)
    }
    out[c.id] = n
  }
  return out
}

export function requireInt(v: unknown, min: number, max: number, name: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) {
    throw new HttpsError('invalid-argument', `${name} must be a whole number from ${min} to ${max}`)
  }
  return v
}
