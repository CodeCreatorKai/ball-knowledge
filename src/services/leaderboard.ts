import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { useEffect, useState, useSyncExternalStore } from 'react'
import type { UserDoc } from './userDoc'
import { DEMO_UID, getDemo, SAMPLE_USERS, subscribeDemo } from './demo'
import { db, demoMode } from './firebase'

export type PublicPlayer = UserDoc & { uid: string }

/**
 * Live top-N players ordered by one field: "overall", "xp" or a ladder path
 * such as "ladders.basketball.auction" (single-field indexes, created automatically).
 */
export const useTopPlayers = demoMode ? useDemoTopPlayers : useFirestoreTopPlayers

/** Demo: sample community players plus you, ranked locally. */
function useDemoTopPlayers(field: string, count = 25): PublicPlayer[] | null {
  const store = useSyncExternalStore(subscribeDemo, getDemo)
  const all: PublicPlayer[] = store.user ? [...SAMPLE_USERS, { uid: DEMO_UID, ...store.user }] : SAMPLE_USERS
  return [...all].sort((a, b) => fieldValue(b, field) - fieldValue(a, field)).slice(0, count)
}

function useFirestoreTopPlayers(field: string, count = 25) {
  const [players, setPlayers] = useState<PublicPlayer[] | null>(null)
  useEffect(() => {
    setPlayers(null)
    const q = query(collection(db, 'users'), orderBy(field, 'desc'), limit(count))
    return onSnapshot(
      q,
      (s) => setPlayers(s.docs.map((d) => ({ uid: d.id, ...(d.data() as UserDoc) }))),
      () => setPlayers([]),
    )
  }, [field, count])
  return players
}

/** Reads a nested number like "ladders.football.debate" from a player. */
export function fieldValue(p: PublicPlayer, field: string): number {
  return field.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], p) as number ?? 0
}
