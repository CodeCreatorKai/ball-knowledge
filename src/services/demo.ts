import { PLAYERS, sampleUserDoc } from '../data/mock'
import { aggregateGoat, GOAT_MAX_ITEMS, isLocked, validatePick, type GoatEntry, type PredictionPick } from '../engine/community'
import { isLadderMode, XP } from '../engine/ladders'
import { isLiveSport, sportById } from '../sports'
import type { GoatList, PredictionEvent } from '../sports/types'
import type { MatchRecord, Mode, Outcome } from '../types'
import { newUserDoc, PRACTICE_MIN_GAP_MS, PRACTICE_XP_DAILY_CAP, type UserDoc } from './userDoc'

/**
 * Public demo backend: used when no Firebase project is configured and the app
 * isn't on localhost (e.g. GitHub Pages). Everything lives in this browser's
 * localStorage. Modes vs AI bots work fully; online debates need the real server.
 * It mirrors the Cloud Functions' checks so the demo behaves the same way.
 */

export const DEMO_UID = 'demo-you'
const KEY = 'bk.demo.v1'

interface Store {
  user: UserDoc | null
  history: MatchRecord[]
  ballots: Record<string, string[]>
  picks: Record<string, PredictionPick>
}

const empty = (): Store => ({ user: null, history: [], ballots: {}, picks: {} })

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty()
  } catch {
    return empty()
  }
}

let store = load()
const listeners = new Set<() => void>()

function commit(next: Store) {
  store = next
  localStorage.setItem(KEY, JSON.stringify(store))
  listeners.forEach((l) => l())
}

export function subscribeDemo(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const getDemo = () => store

export function setDemoTeam(team: string) {
  if (store.user) commit({ ...store, user: { ...store.user, favoriteTeam: team.trim().slice(0, 40) } })
}

export function resetDemo() {
  commit(empty())
}

class DemoError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = `demo/${code}`
  }
}

const online = () => {
  throw new DemoError('online-only', 'Online debates need the game server. This public demo runs in your browser only; play the bot modes in the Game Center instead.')
}

// ---------------------------------------------------------------- sample community

export const SAMPLE_USERS = PLAYERS.map((p) => ({ uid: `sample-${p.username.toLowerCase()}`, ...(sampleUserDoc(p) as unknown as UserDoc) }))

/** Deterministic sample ballots: the list's order with a few local swaps per voter. */
function sampleBallots(list: GoatList): string[][] {
  return PLAYERS.map((p, k) => {
    const ids = list.items.map((i) => i.id)
    for (let i = (k % 3); i + 1 < ids.length; i += 2 + (p.username.length % 3)) [ids[i], ids[i + 1]] = [ids[i + 1], ids[i]]
    return ids.slice(0, GOAT_MAX_ITEMS)
  })
}

export function demoGoat(list: GoatList): { ballots: number; ranking: GoatEntry[] } {
  const all = sampleBallots(list)
  const mine = store.ballots[list.id]
  if (mine) all.push(mine)
  return { ballots: all.length, ranking: aggregateGoat(list, all) }
}

export function demoPredictionCounts(e: PredictionEvent): { total: number; counts: Record<string, number> } {
  const options = e.kind === 'match' && e.withScore ? [...e.options, 'Draw'] : e.options
  const counts: Record<string, number> = {}
  let total = 0
  options.forEach((o, i) => {
    const n = (e.id.length * 7 + o.length * 13 + i * 5) % 9 + 1
    counts[o] = n
    total += n
  })
  const mine = store.picks[e.id]
  if (mine) {
    counts[mine.winner] = (counts[mine.winner] ?? 0) + 1
    total++
  }
  return { total, counts }
}

// ---------------------------------------------------------------- callable stand-ins

const USERNAME_RULE = /^[A-Za-z0-9_]{3,16}$/
const PRACTICE_MODES: Mode[] = ['knowledge', 'auction', 'draft', 'challenge', 'quiz']

export const demoApi = {
  async createProfile({ username, favoriteTeam }: { username: string; favoriteTeam: string }) {
    if (!USERNAME_RULE.test(username)) throw new DemoError('invalid-argument', 'Usernames are 3–16 letters, numbers or underscores')
    if (PLAYERS.some((p) => p.username.toLowerCase() === username.toLowerCase())) throw new DemoError('already-exists', 'That username is taken')
    commit({ ...store, user: newUserDoc(username, favoriteTeam.trim().slice(0, 40), Date.now()) })
    return { username }
  },
  createRoom: online as (d: unknown) => Promise<{ code: string }>,
  joinRoom: online as (d: unknown) => Promise<{ code: string; role: 'debater' | 'judge' }>,
  startDebate: online as (d: unknown) => Promise<{ ok: true }>,
  submitArgument: online as (d: unknown) => Promise<{ ok: true }>,
  skipTurn: online as (d: unknown) => Promise<{ ok: true }>,
  submitCard: online as (d: unknown) => Promise<{ ok: true }>,
  finalizeRoom: online as (d: unknown) => Promise<{ ok: true }>,
  async recordPractice(d: { sport: string; mode: string; outcome: Outcome; detail: string; opponent?: string; points?: number }) {
    const user = store.user
    if (!user) throw new DemoError('failed-precondition', 'Create your player first')
    const sport = isLiveSport(d.sport) ? d.sport : d.sport === 'cross' ? 'cross' : null
    const mode = PRACTICE_MODES.find((m) => m === d.mode)
    if (!sport || !mode) throw new DemoError('invalid-argument', 'Unknown mode')
    const now = Date.now()
    if (now - user.practice.lastAtMs < PRACTICE_MIN_GAP_MS) throw new DemoError('resource-exhausted', 'Slow down: one practice result every few seconds')
    const day = new Date(now).toISOString().slice(0, 10)
    const xpToday = user.practice.day === day ? user.practice.xpToday : 0
    const earned = d.outcome === 'W' ? XP.practiceWin : d.outcome === 'D' ? XP.practiceDraw : XP.practiceLoss
    const xp = Math.max(0, Math.min(earned, PRACTICE_XP_DAILY_CAP - xpToday))
    const rating = sport !== 'cross' && isLadderMode(mode) ? user.ladders[sport][mode] : user.overall
    const record: MatchRecord = {
      id: `p${now}`,
      sport,
      mode,
      opponent: d.opponent || 'AI bots',
      outcome: d.outcome,
      ratingDelta: 0,
      ratingBefore: rating,
      opponentRating: rating,
      ...(d.points === undefined ? {} : { points: d.points }),
      ranked: false,
      detail: d.detail.slice(0, 120),
      date: new Date(now).toISOString(),
      xp,
    }
    commit({
      ...store,
      user: { ...user, xp: user.xp + xp, practice: { day, xpToday: xpToday + xp, lastAtMs: now } },
      history: [record, ...store.history].slice(0, 50),
    })
    return { xp, capped: xp < earned }
  },
  async submitPrediction({ sport, eventId, pick }: { sport: string; eventId: string; pick: PredictionPick }) {
    const e = isLiveSport(sport) ? sportById(sport).predictions.find((x) => x.id === eventId) : undefined
    if (!e) throw new DemoError('invalid-argument', 'Unknown event')
    if (isLocked(e)) throw new DemoError('failed-precondition', 'Predictions for this event are locked')
    const valid = validatePick(e, pick)
    if (typeof valid === 'string') throw new DemoError('invalid-argument', valid)
    commit({ ...store, picks: { ...store.picks, [e.id]: valid } })
    return { ok: true as const }
  },
  async submitGoatBallot({ sport, listId, ranking }: { sport: string; listId: string; ranking: string[] }) {
    const list = isLiveSport(sport) ? sportById(sport).goatLists.find((l) => l.id === listId) : undefined
    if (!list) throw new DemoError('invalid-argument', 'Unknown list')
    const valid = new Set(list.items.map((i) => i.id))
    if (ranking.length < 3 || ranking.length > GOAT_MAX_ITEMS || new Set(ranking).size !== ranking.length || !ranking.every((i) => valid.has(i))) {
      throw new DemoError('invalid-argument', `Rank between 3 and ${GOAT_MAX_ITEMS} different names from the list`)
    }
    commit({ ...store, ballots: { ...store.ballots, [list.id]: ranking } })
    return { ok: true as const }
  },
}
