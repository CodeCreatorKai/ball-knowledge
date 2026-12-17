import { divisionFor } from '../services/ratings'
import { Avatar } from './ui'

/** The player's competitive identity card: an original angled-shield design. */
export function PlayerCard({ username, team, overall, level, stats, record }: { username: string; team: string; overall: number; level: number; stats: [string, number][]; record: string }) {
  const { division } = divisionFor(overall)
  return (
    <div
      className="relative w-60 shrink-0 select-none p-[2px]"
      style={{
        clipPath: 'polygon(14% 0, 86% 0, 100% 9%, 100% 88%, 50% 100%, 0 88%, 0 9%)',
        background: 'linear-gradient(160deg, #F1D58E, #D5A640 35%, #6B4B12 70%, #D5A640)',
      }}
    >
      <div
        className="relative flex h-[372px] flex-col items-center overflow-hidden px-5 pt-6 pb-16"
        style={{
          clipPath: 'polygon(14% 0, 86% 0, 100% 9%, 100% 88%, 50% 100%, 0 88%, 0 9%)',
          background: 'radial-gradient(120% 70% at 50% 0%, #2A3650 0%, #141A26 55%, #0B0E15 100%)',
        }}
      >
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'repeating-linear-gradient(115deg, #fff 0 1px, transparent 1px 14px)' }} />
        <div className="relative flex w-full items-start justify-between">
          <div className="leading-none">
            <div className="font-display text-5xl font-extrabold italic text-gold">{overall}</div>
            <div className="mt-1 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-gold-soft/80">{division.name}</div>
          </div>
          <div className="text-right font-display text-[11px] font-bold uppercase tracking-widest text-muted">
            LVL {level}
            <br />
            {record}
          </div>
        </div>
        <div className="relative mt-3">
          <Avatar name={username} size={92} gold />
        </div>
        <div className="relative mt-4 w-full border-t border-gold/30 pt-3 text-center">
          <div className="truncate font-display text-2xl font-extrabold uppercase italic tracking-wide">{username}</div>
          <div className="truncate text-xs text-muted">{team || 'No club set'}</div>
        </div>
        <div className="relative mt-3 grid w-full grid-cols-3 gap-2 text-center">
          {stats.map(([k, v]) => (
            <div key={k}>
              <div className="font-display text-xl font-extrabold">{v}</div>
              <div className="font-display text-[10px] font-bold tracking-widest text-muted">{k}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
