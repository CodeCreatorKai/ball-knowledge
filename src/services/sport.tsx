import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { LIVE_SPORTS, sportById } from '../sports'
import type { LiveSport, LiveSportId } from '../sports/types'

/** The sport you're currently playing. Every game mode reads it; the navbar switches it. */
const Ctx = createContext<{ sport: LiveSport; setSport: (id: LiveSportId) => void } | null>(null)
const KEY = 'bk.sport'

export function SportProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<LiveSportId>(() => sportById(localStorage.getItem(KEY)).id as LiveSportId)
  const value = useMemo(
    () => ({
      sport: sportById(id),
      setSport: (next: LiveSportId) => {
        localStorage.setItem(KEY, next)
        setId(next)
      },
    }),
    [id],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSport() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSport must be used inside SportProvider')
  return ctx
}

export function SportSwitcher({ compact = false }: { compact?: boolean }) {
  const { sport, setSport } = useSport()
  return (
    <div className="inline-flex rounded-lg bg-ink-2 p-1 ring-1 ring-line" role="tablist" aria-label="Sport">
      {LIVE_SPORTS.map((s) => (
        <button
          key={s.id}
          role="tab"
          aria-selected={s.id === sport.id}
          onClick={() => setSport(s.id as LiveSportId)}
          className={`rounded-md px-2.5 py-1 text-sm font-semibold transition ${s.id === sport.id ? 'bg-gold text-ink' : 'text-muted hover:text-white'}`}
          title={s.name}
        >
          <span aria-hidden>{s.icon}</span>
          {!compact && <span className="ml-1.5">{s.name}</span>}
        </button>
      ))}
    </div>
  )
}
