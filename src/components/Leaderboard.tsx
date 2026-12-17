import { Avatar } from './ui'
import { RankBadge } from './RankBadge'

export interface LeaderboardRow {
  username: string
  team: string
  rating: number
  record: string
  isYou?: boolean
}

export function Leaderboard({ rows, compact = false, plain = false }: { rows: LeaderboardRow[]; compact?: boolean; plain?: boolean }) {
  return (
    <ol className="divide-y divide-line">
      {rows.map((r, i) => {
        const pos = i + 1
        const medal = pos === 1 ? 'text-gold' : pos === 2 ? 'text-slate-300' : pos === 3 ? 'text-amber-600' : 'text-muted'
        return (
          <li
            key={r.username}
            className={`flex items-center gap-3 px-5 ${compact ? 'py-2.5' : 'py-3'} ${r.isYou ? 'bg-gold/10 shadow-[inset_3px_0_0_var(--color-gold)]' : ''}`}
          >
            <span className={`w-6 text-right font-display text-lg font-extrabold italic ${medal}`}>{pos}</span>
            <Avatar name={r.username} size={compact ? 32 : 38} gold={r.isYou} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">
                {r.username}
                {r.isYou && <span className="ml-2 text-xs font-bold text-gold">YOU</span>}
              </div>
              {!compact && <div className="truncate text-xs text-muted">{r.team}</div>}
            </div>
            {!compact && !plain && (
              <span className="hidden sm:block">
                <RankBadge rating={r.rating} size="sm" />
              </span>
            )}
            {!compact && <span className="hidden w-16 text-right text-xs text-muted md:block">{r.record}</span>}
            <span className="w-14 text-right font-display text-xl font-extrabold">{r.rating}</span>
          </li>
        )
      })}
    </ol>
  )
}
