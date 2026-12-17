import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import type { UserDoc } from './userDoc'
import { db } from './firebase'

export type PublicPlayer = UserDoc & { uid: string }

/**
 * Live top-N players ordered by one field: "overall", "xp" or a ladder path
 * such as "ladders.basketball.auction" (single-field indexes, created automatically).
 */
export function useTopPlayers(field: string, count = 25) {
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
