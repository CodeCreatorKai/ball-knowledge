import { useCallback, useRef, useState } from 'react'
import { api, errorMessage } from '../services/firebase'

type Payload = Parameters<typeof api.recordPractice>[0]

/** Saves one practice result (vs AI bots) exactly once per game. */
export function usePracticeSave() {
  const saved = useRef(false)
  const [status, setStatus] = useState<{ state: 'idle' | 'saving' | 'saved' | 'error'; xp?: number; capped?: boolean; error?: string }>({ state: 'idle' })
  const save = useCallback(async (p: Payload) => {
    if (saved.current) return
    saved.current = true
    setStatus({ state: 'saving' })
    try {
      const r = await api.recordPractice(p)
      setStatus({ state: 'saved', xp: r.xp, capped: r.capped })
    } catch (e) {
      setStatus({ state: 'error', error: errorMessage(e) })
    }
  }, [])
  return { save, status }
}

export function PracticeNote({ status }: { status: ReturnType<typeof usePracticeSave>['status'] }) {
  if (status.state === 'saving') return <p className="text-xs text-muted">Saving to your history…</p>
  if (status.state === 'error') return <p className="text-xs text-loss">Couldn't save: {status.error}</p>
  if (status.state === 'saved')
    return (
      <p className="text-xs text-muted">
        Practice vs AI bots: saved to your history, <span className="font-bold text-gold-soft">+{status.xp} XP</span>
        {status.capped && ' (daily practice XP cap reached)'}, no ladder change.
      </p>
    )
  return null
}
