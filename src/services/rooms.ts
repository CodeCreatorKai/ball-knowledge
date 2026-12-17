import type { LiveSportId } from '../sports/types'
import { STAGES, turnSequence, type Side, type StageId, type Verdict } from './debate'

/**
 * Shapes shared by the web app and Cloud Functions.
 * Rooms live at rooms/{code}; arguments at rooms/{code}/arguments/{stage}_{side}.
 */

// No 0/O or 1/I so codes are easy to read out loud in class.
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const ROOM_CODE_LENGTH = 6
export const ROOM_CODE_RULE = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`)
export const MAX_ARGUMENT_CHARS = 800
/** Extra time after a turn's clock hits zero before it counts as late (network lag). */
export const TURN_GRACE_MS = 15_000

export const TURNS = turnSequence()

export type RoomStatus = 'waiting' | 'debating' | 'judging' | 'finished'

export interface RoomPlayer {
  uid: string
  username: string
  rating: number
}

/** The motion is copied into the room, so GOAT challenges can create their own. */
export interface RoomTopic {
  title: string
  sideA: string
  sideB: string
}

export interface RoomDoc {
  code: string
  sport: LiveSportId
  topicId: string
  topic: RoomTopic
  ranked: boolean
  hostUid: string
  status: RoomStatus
  players: Record<Side, RoomPlayer | null>
  /** The two debaters' uids (for quick checks). */
  participantUids: string[]
  judgeUids: string[]
  cardCount: number
  turnIndex: number
  turnStartedAtMs: number | null
  verdict: Verdict | null
  result: { deltaA: number; deltaB: number } | null
  createdAtMs: number
}

export interface ArgumentDoc {
  stage: StageId
  side: Side
  text: string
  uid: string
  late: boolean
  submittedAtMs: number
}

export function argumentId(stage: StageId, side: Side): string {
  return `${stage}_${side}`
}

export function makeRoomCode(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return Array.from(random(ROOM_CODE_LENGTH), (b) => ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length]).join('')
}

export function stageSeconds(stage: StageId): number {
  return STAGES.find((s) => s.id === stage)!.seconds
}

/** When the current turn's clock runs out (server time, ms). */
export function turnDeadlineMs(room: Pick<RoomDoc, 'status' | 'turnIndex' | 'turnStartedAtMs'>): number | null {
  if (room.status !== 'debating' || room.turnStartedAtMs === null) return null
  return room.turnStartedAtMs + stageSeconds(TURNS[room.turnIndex].stage) * 1000
}

export function roomPath(code: string): string {
  return `/arena/room/${code}`
}
