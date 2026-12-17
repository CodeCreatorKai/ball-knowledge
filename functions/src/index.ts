/**
 * BALL KNOWLEDGE Cloud Functions: the trusted referee.
 *
 * The browser never writes match results or ratings (see firestore.rules).
 * Every state change in a room goes through one of these callables, which
 * check who is asking, whose turn it is, and whether the move is allowed.
 */
import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore, type DocumentReference, type Transaction } from 'firebase-admin/firestore'
import { setGlobalOptions } from 'firebase-functions/v2'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { aggregateGoat, GOAT_MAX_ITEMS, isLocked, validatePick } from '../../src/engine/community'
import { isLadderMode, XP } from '../../src/engine/ladders'
import { decideVerdict, type JudgeCard, type Side } from '../../src/services/debate'
import { eloUpdate, kFactor } from '../../src/services/ratings'
import { ladderPath, newUserDoc, overallFrom, PRACTICE_MIN_GAP_MS, PRACTICE_XP_DAILY_CAP, type UserDoc } from '../../src/services/userDoc'
import { findTopic, isLiveSport, sportById } from '../../src/sports'
import type { LiveSportId } from '../../src/sports/types'
import {
  argumentId,
  makeRoomCode,
  MAX_ARGUMENT_CHARS,
  TURN_GRACE_MS,
  turnDeadlineMs,
  TURNS,
  type ArgumentDoc,
  type RoomDoc,
  type RoomPlayer,
  type RoomTopic,
} from '../../src/services/rooms'
import type { MatchRecord, Mode, Outcome } from '../../src/types'
import { optionalText, requireCode, requireData, requireInt, requireScores, requireUsername } from './validate'

initializeApp()
setGlobalOptions({ maxInstances: 10 })
const db = getFirestore()

export type { UserDoc }

const userRef = (uid: string) => db.doc(`users/${uid}`) as DocumentReference<UserDoc>
const roomRef = (code: string) => db.doc(`rooms/${code}`) as DocumentReference<RoomDoc>

function uidOf(auth: { uid: string } | undefined): string {
  if (!auth) throw new HttpsError('unauthenticated', 'Sign in first')
  return auth.uid
}

async function getRoom(tx: Transaction, code: string): Promise<RoomDoc> {
  const snap = await tx.get(roomRef(code))
  if (!snap.exists) throw new HttpsError('not-found', 'No room with that code')
  return snap.data()!
}

async function getUser(tx: Transaction, uid: string): Promise<UserDoc> {
  const snap = await tx.get(userRef(uid))
  if (!snap.exists) throw new HttpsError('failed-precondition', 'Create your player first')
  return snap.data()!
}

// ---------------------------------------------------------------- profiles

export const createProfile = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const data = requireData(req.data)
  const username = requireUsername(data.username)
  const favoriteTeam = optionalText(data.favoriteTeam, 40)
  const lower = username.toLowerCase()

  await db.runTransaction(async (tx) => {
    const [nameSnap, userSnap] = await Promise.all([tx.get(db.doc(`usernames/${lower}`)), tx.get(userRef(uid))])
    if (userSnap.exists) throw new HttpsError('already-exists', 'You already have a player')
    if (nameSnap.exists) throw new HttpsError('already-exists', 'That username is taken')
    tx.set(db.doc(`usernames/${lower}`), { uid })
    tx.set(userRef(uid), newUserDoc(username, favoriteTeam, Date.now()))
  })
  return { username }
})

// ---------------------------------------------------------------- rooms

/**
 * A room's motion is either a built-in topic, or a GOAT challenge:
 * "Should <challenger> rank above <defender> in <list>?" (both must be on that list).
 */
function resolveTopic(data: Record<string, unknown>): { sport: LiveSportId; topicId: string; topic: RoomTopic } {
  const goat = data.goat
  if (goat && typeof goat === 'object') {
    const g = goat as Record<string, unknown>
    const sport = isLiveSport(g.sport) ? g.sport : null
    const list = sport ? sportById(sport).goatLists.find((l) => l.id === g.listId) : undefined
    const challenger = list?.items.find((i) => i.id === g.challengerId)
    const defender = list?.items.find((i) => i.id === g.defenderId)
    if (!sport || !list || !challenger || !defender || challenger.id === defender.id) throw new HttpsError('invalid-argument', 'Unknown GOAT challenge')
    return {
      sport,
      topicId: `goat:${list.id}:${challenger.id}:${defender.id}`,
      topic: { title: `${list.title}: should ${challenger.label} rank above ${defender.label}?`, sideA: `${challenger.label} ranks higher`, sideB: `${defender.label} ranks higher` },
    }
  }
  const found = findTopic(typeof data.topicId === 'string' ? data.topicId : '')
  if (!found) throw new HttpsError('invalid-argument', 'Unknown topic')
  const { topic, sport } = found
  return { sport, topicId: topic.id, topic: { title: topic.title, sideA: topic.sideA, sideB: topic.sideB } }
}

export const createRoom = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const data = requireData(req.data)
  const { sport, topicId, topic } = resolveTopic(data)
  const side: Side = data.side === 'B' ? 'B' : 'A'
  const ranked = data.ranked === true

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeRoomCode()
    const created = await db.runTransaction(async (tx) => {
      const [existing, user] = await Promise.all([tx.get(roomRef(code)), getUser(tx, uid)])
      if (existing.exists) return false
      const me: RoomPlayer = { uid, username: user.username, rating: user.ladders[sport].debate }
      const room: RoomDoc = {
        code,
        sport,
        topicId,
        topic,
        ranked,
        hostUid: uid,
        status: 'waiting',
        players: { A: side === 'A' ? me : null, B: side === 'B' ? me : null },
        participantUids: [uid],
        judgeUids: [],
        cardCount: 0,
        turnIndex: 0,
        turnStartedAtMs: null,
        verdict: null,
        result: null,
        createdAtMs: Date.now(),
      }
      tx.create(roomRef(code), room)
      return true
    })
    if (created) return { code }
  }
  throw new HttpsError('unavailable', 'Could not create a room, try again')
})

export const joinRoom = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const data = requireData(req.data)
  const code = requireCode(data.code)
  const role = data.role === 'judge' ? 'judge' : 'debater'

  return db.runTransaction(async (tx) => {
    const [room, user] = await Promise.all([getRoom(tx, code), getUser(tx, uid)])
    if (room.participantUids.includes(uid)) return { code, role: 'debater' }
    if (room.judgeUids.includes(uid)) return { code, role: 'judge' }
    if (room.status === 'finished') throw new HttpsError('failed-precondition', 'This debate has finished')

    if (role === 'debater') {
      const open: Side | null = !room.players.A ? 'A' : !room.players.B ? 'B' : null
      if (room.status !== 'waiting' || !open) throw new HttpsError('failed-precondition', 'Both debater spots are taken. You can join as a judge.')
      tx.update(roomRef(code), {
        [`players.${open}`]: { uid, username: user.username, rating: user.ladders[room.sport].debate } satisfies RoomPlayer,
        participantUids: FieldValue.arrayUnion(uid),
      })
      return { code, role }
    }
    if (room.judgeUids.length >= 10) throw new HttpsError('resource-exhausted', 'This room already has 10 judges')
    tx.update(roomRef(code), { judgeUids: FieldValue.arrayUnion(uid) })
    return { code, role }
  })
})

export const startDebate = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const code = requireCode(requireData(req.data).code)
  await db.runTransaction(async (tx) => {
    const room = await getRoom(tx, code)
    if (room.hostUid !== uid) throw new HttpsError('permission-denied', 'Only the host can start')
    if (room.status !== 'waiting') throw new HttpsError('failed-precondition', 'Already started')
    if (!room.players.A || !room.players.B) throw new HttpsError('failed-precondition', 'Waiting for an opponent')
    tx.update(roomRef(code), { status: 'debating', turnIndex: 0, turnStartedAtMs: Date.now() })
  })
  return { ok: true }
})

/** Writes the current turn's argument and moves the room to the next turn (or judging). */
function writeTurn(tx: Transaction, room: RoomDoc, uid: string, text: string, late: boolean) {
  const turn = TURNS[room.turnIndex]
  const arg: ArgumentDoc = { stage: turn.stage, side: turn.side, text, uid, late, submittedAtMs: Date.now() }
  tx.set(db.doc(`rooms/${room.code}/arguments/${argumentId(turn.stage, turn.side)}`), arg)
  const last = room.turnIndex + 1 >= TURNS.length
  tx.update(roomRef(room.code), last ? { status: 'judging', turnStartedAtMs: null } : { turnIndex: room.turnIndex + 1, turnStartedAtMs: Date.now() })
}

export const submitArgument = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const data = requireData(req.data)
  const code = requireCode(data.code)
  const text = optionalText(data.text, MAX_ARGUMENT_CHARS)
  const turnIndex = requireInt(data.turnIndex, 0, TURNS.length - 1, 'turnIndex')

  await db.runTransaction(async (tx) => {
    const room = await getRoom(tx, code)
    if (room.status !== 'debating') throw new HttpsError('failed-precondition', 'The debate is not in progress')
    // Guards against a double submit landing on the next player's turn.
    if (room.turnIndex !== turnIndex) throw new HttpsError('failed-precondition', 'That turn is already over')
    const turn = TURNS[room.turnIndex]
    if (room.players[turn.side]?.uid !== uid) throw new HttpsError('permission-denied', "It isn't your turn")
    const late = Date.now() > turnDeadlineMs(room)! + TURN_GRACE_MS
    writeTurn(tx, room, uid, late ? '(Time expired)' : text || '(No argument submitted)', late)
  })
  return { ok: true }
})

/** Anyone in the room can move things on if the current debater has run out of time (e.g. disconnected). */
export const skipTurn = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const code = requireCode(requireData(req.data).code)
  await db.runTransaction(async (tx) => {
    const room = await getRoom(tx, code)
    if (!room.participantUids.includes(uid) && !room.judgeUids.includes(uid)) throw new HttpsError('permission-denied', 'Not in this room')
    if (room.status !== 'debating') throw new HttpsError('failed-precondition', 'The debate is not in progress')
    if (Date.now() <= turnDeadlineMs(room)! + TURN_GRACE_MS) throw new HttpsError('failed-precondition', 'They still have time')
    writeTurn(tx, room, room.players[TURNS[room.turnIndex].side]!.uid, '(No argument submitted)', true)
  })
  return { ok: true }
})

// ---------------------------------------------------------------- judging

export const submitCard = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const data = requireData(req.data)
  const code = requireCode(data.code)
  const card: JudgeCard = { A: requireScores(data.A), B: requireScores(data.B) }

  await db.runTransaction(async (tx) => {
    const room = await getRoom(tx, code)
    const cardRef = db.doc(`rooms/${code}/cards/${uid}`)
    const existing = await tx.get(cardRef)
    if (room.participantUids.includes(uid)) throw new HttpsError('permission-denied', "Debaters can't judge their own match")
    if (!room.judgeUids.includes(uid)) throw new HttpsError('permission-denied', 'Join as a judge first')
    if (room.status !== 'judging') throw new HttpsError('failed-precondition', 'Judging is not open')
    if (existing.exists) throw new HttpsError('already-exists', 'You already submitted a card')
    tx.create(cardRef, { ...card, submittedAtMs: Date.now() })
    tx.update(roomRef(code), { cardCount: FieldValue.increment(1) })
  })
  return { ok: true }
})

/** Host closes judging. Verdict and rating changes are computed here, never in the browser. */
export const finalizeRoom = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const code = requireCode(requireData(req.data).code)

  return db.runTransaction(async (tx) => {
    const room = await getRoom(tx, code)
    if (room.hostUid !== uid) throw new HttpsError('permission-denied', 'Only the host can close judging')
    if (room.status !== 'judging') throw new HttpsError('failed-precondition', 'Judging is not open')
    const cardsSnap = await tx.get(db.collection(`rooms/${code}/cards`))
    // Ignore any card from a debater, even though submitCard already blocks them.
    const cards = cardsSnap.docs.filter((d) => !room.participantUids.includes(d.id)).map((d) => d.data() as JudgeCard)
    if (cards.length === 0) throw new HttpsError('failed-precondition', 'At least one judge must submit a card')

    const a = room.players.A!
    const b = room.players.B!
    const [userA, userB] = await Promise.all([getUser(tx, a.uid), getUser(tx, b.uid)])
    const verdict = decideVerdict(cards)
    const scoreA = verdict.winner === 'draw' ? 0.5 : verdict.winner === 'A' ? 1 : 0

    const sport = room.sport
    const path = ladderPath(sport, 'debate')
    let deltaA = 0
    let deltaB = 0
    if (room.ranked) {
      const elo = eloUpdate(
        userA.ladders[sport].debate,
        userB.ladders[sport].debate,
        scoreA,
        kFactor(userA.ladders[sport].debate, userA.ladderGames[sport].debate),
        kFactor(userB.ladders[sport].debate, userB.ladderGames[sport].debate),
      )
      deltaA = elo.deltaA
      deltaB = elo.deltaB
    }

    const now = new Date().toISOString()
    const apply = (who: RoomPlayer, user: UserDoc, opp: UserDoc, score: 0 | 0.5 | 1, delta: number) => {
      const outcome: Outcome = score === 1 ? 'W' : score === 0 ? 'L' : 'D'
      const xp = outcome === 'W' ? XP.win : outcome === 'D' ? XP.draw : XP.loss
      const before = user.ladders[sport].debate
      const record: Omit<MatchRecord, 'id'> = {
        sport,
        mode: 'debate',
        opponent: opp.username,
        outcome,
        ratingDelta: delta,
        ratingBefore: before,
        opponentRating: opp.ladders[sport].debate,
        ranked: room.ranked,
        detail: room.topic.title,
        date: now,
        xp,
      }
      tx.set(db.doc(`users/${who.uid}/history/${code}`), record)
      const ladders = { ...user.ladders, [sport]: { ...user.ladders[sport], debate: Math.max(0, before + delta) } }
      const games = room.ranked ? { ...user.ladderGames, [sport]: { ...user.ladderGames[sport], debate: user.ladderGames[sport].debate + 1 } } : user.ladderGames
      tx.update(userRef(who.uid), {
        [path]: ladders[sport].debate,
        [`ladderGames.${sport}.debate`]: games[sport].debate,
        overall: overallFrom(ladders, games),
        xp: FieldValue.increment(xp),
        [outcome === 'W' ? 'wins' : outcome === 'L' ? 'losses' : 'draws']: FieldValue.increment(1),
      })
    }
    apply(a, userA, userB, scoreA, deltaA)
    apply(b, userB, userA, (1 - scoreA) as 0 | 0.5 | 1, deltaB)
    tx.update(roomRef(code), { status: 'finished', verdict, result: { deltaA, deltaB } })
    return { verdict, deltaA, deltaB }
  })
})

// ---------------------------------------------------------------- practice (games vs AI bots)

const PRACTICE_MODES: Mode[] = ['knowledge', 'auction', 'draft', 'challenge', 'quiz']

/**
 * Games against AI bots run in the browser, so the server can't verify them.
 * They are saved to history as UNRANKED practice: they earn a little XP
 * (rate-limited and capped per day) and never move a ladder rating.
 */
export const recordPractice = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const data = requireData(req.data)
  const sport = isLiveSport(data.sport) ? data.sport : data.sport === 'cross' ? 'cross' : null
  if (!sport) throw new HttpsError('invalid-argument', 'Unknown sport')
  const mode = PRACTICE_MODES.find((m) => m === data.mode)
  if (!mode) throw new HttpsError('invalid-argument', 'Unknown mode')
  const outcome: Outcome = data.outcome === 'W' || data.outcome === 'L' || data.outcome === 'D' ? data.outcome : 'L'
  const points = data.points === undefined ? undefined : requireInt(data.points, 0, 10_000, 'points')
  const detail = optionalText(data.detail, 120) || 'Practice'
  const opponent = optionalText(data.opponent, 40) || 'AI bots'

  return db.runTransaction(async (tx) => {
    const user = await getUser(tx, uid)
    const nowMs = Date.now()
    if (nowMs - (user.practice?.lastAtMs ?? 0) < PRACTICE_MIN_GAP_MS) throw new HttpsError('resource-exhausted', 'Slow down: one practice result every few seconds')
    const day = new Date(nowMs).toISOString().slice(0, 10)
    const xpToday = user.practice?.day === day ? user.practice.xpToday : 0
    const earned = outcome === 'W' ? XP.practiceWin : outcome === 'D' ? XP.practiceDraw : XP.practiceLoss
    const xp = Math.max(0, Math.min(earned, PRACTICE_XP_DAILY_CAP - xpToday))
    const ladderSport = sport === 'cross' ? null : sport
    const ladderMode = isLadderMode(mode) ? mode : null
    const rating = ladderSport && ladderMode ? user.ladders[ladderSport][ladderMode] : user.overall
    const record: Omit<MatchRecord, 'id'> = {
      sport,
      mode,
      opponent,
      outcome,
      ratingDelta: 0,
      ratingBefore: rating,
      opponentRating: rating,
      ...(points === undefined ? {} : { points }),
      ranked: false,
      detail,
      date: new Date(nowMs).toISOString(),
      xp,
    }
    tx.set(db.collection(`users/${uid}/history`).doc(), record)
    tx.update(userRef(uid), { xp: FieldValue.increment(xp), practice: { day, xpToday: xpToday + xp, lastAtMs: nowMs } })
    return { xp, capped: xp < earned }
  })
})

// ---------------------------------------------------------------- predictions

/** One pick per user per event, changeable until the event locks. Counts are public; picks are private. */
export const submitPrediction = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const data = requireData(req.data)
  const sport = isLiveSport(data.sport) ? sportById(data.sport) : null
  const event = sport?.predictions.find((e) => e.id === data.eventId)
  if (!sport || !event) throw new HttpsError('invalid-argument', 'Unknown event')
  if (isLocked(event)) throw new HttpsError('failed-precondition', 'Predictions for this event are locked')
  const pick = validatePick(event, data.pick)
  if (typeof pick === 'string') throw new HttpsError('invalid-argument', pick)

  const eventRef = db.doc(`predictions/${event.id}`)
  const pickRef = db.doc(`predictions/${event.id}/picks/${uid}`)
  await db.runTransaction(async (tx) => {
    const [user, old] = await Promise.all([getUser(tx, uid), tx.get(pickRef)])
    const prev = old.exists ? (old.data()!.winner as string) : null
    tx.set(pickRef, { ...pick, username: user.username, atMs: Date.now() })
    const counts: Record<string, FieldValue> = {}
    if (prev !== pick.winner) {
      counts[pick.winner] = FieldValue.increment(1)
      if (prev) counts[prev] = FieldValue.increment(-1)
    }
    // Option names are map keys here (not field paths), so spaces and dots are safe.
    tx.set(eventRef, { sport: sport.id, total: FieldValue.increment(prev ? 0 : 1), counts }, { merge: true })
  })
  return { ok: true }
})

// ---------------------------------------------------------------- GOAT rankings

/**
 * Submit (or replace) your top-10 for a GOAT list. The community ranking
 * is recomputed from all ballots in the same transaction (fine at this scale;
 * switch to incremental totals past a few thousand ballots).
 */
export const submitGoatBallot = onCall(async (req) => {
  const uid = uidOf(req.auth)
  const data = requireData(req.data)
  const sport = isLiveSport(data.sport) ? sportById(data.sport) : null
  const list = sport?.goatLists.find((l) => l.id === data.listId)
  if (!sport || !list) throw new HttpsError('invalid-argument', 'Unknown list')
  const ids = Array.isArray(data.ranking) ? data.ranking : []
  const valid = new Set(list.items.map((i) => i.id))
  if (ids.length < 3 || ids.length > GOAT_MAX_ITEMS || new Set(ids).size !== ids.length || !ids.every((i) => typeof i === 'string' && valid.has(i))) {
    throw new HttpsError('invalid-argument', `Rank between 3 and ${GOAT_MAX_ITEMS} different names from the list`)
  }
  const listRef = db.doc(`goat/${list.id}`)
  await db.runTransaction(async (tx) => {
    const [user, ballots] = await Promise.all([getUser(tx, uid), tx.get(db.collection(`goat/${list.id}/ballots`))])
    const all = ballots.docs.filter((d) => d.id !== uid).map((d) => d.data().ranking as string[])
    all.push(ids as string[])
    tx.set(db.doc(`goat/${list.id}/ballots/${uid}`), { ranking: ids, username: user.username, atMs: Date.now() })
    tx.set(listRef, { sport: sport.id, ballots: all.length, ranking: aggregateGoat(list, all), updatedAtMs: Date.now() })
  })
  return { ok: true }
})
