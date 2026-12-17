import { collection, doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../services/firebase'
import type { ArgumentDoc, RoomDoc } from '../services/rooms'

/** Live room document and its submitted arguments. `undefined` = still loading, `null` = no such room. */
export function useRoom(code: string) {
  const [room, setRoom] = useState<RoomDoc | null | undefined>(undefined)
  const [args, setArgs] = useState<ArgumentDoc[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    const unsubRoom = onSnapshot(
      doc(db, 'rooms', code),
      (s) => setRoom(s.exists() ? (s.data() as RoomDoc) : null),
      (e) => {
        setError(e.message)
        setRoom(null)
      },
    )
    const unsubArgs = onSnapshot(collection(db, 'rooms', code, 'arguments'), (s) => setArgs(s.docs.map((d) => d.data() as ArgumentDoc)))
    return () => {
      unsubRoom()
      unsubArgs()
    }
  }, [code])

  return { room, args, error }
}

/** Current time, refreshed every `ms`. */
export function useNow(ms = 500) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}
