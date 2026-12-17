import { useEffect, useState } from 'react'

/**
 * Counts down from `seconds` while `running`. Restarts when it starts running
 * or when `resetKey` changes. The value is tied to the key, so the very first
 * render after a key change already reads the full time (never a stale 0).
 */
export function useCountdown(seconds: number, running: boolean, resetKey: string) {
  const [state, setState] = useState({ key: resetKey, left: seconds })

  useEffect(() => {
    if (!running) return
    setState({ key: resetKey, left: seconds })
    const id = setInterval(() => {
      setState((s) => ({ key: resetKey, left: Math.max(0, (s.key === resetKey ? s.left : seconds) - 1) }))
    }, 1000)
    return () => clearInterval(id)
  }, [running, resetKey, seconds])

  return state.key === resetKey ? state.left : seconds
}
