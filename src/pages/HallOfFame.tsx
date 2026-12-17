import { Avatar, PageHeader, Panel } from '../components/ui'
import { SEASON } from '../data/mock'
import { LADDER_MODES, levelFor, type LadderMode } from '../engine/ladders'
import { fieldValue, useTopPlayers } from '../services/leaderboard'
import { useRequiredProfile } from '../services/profile'
import { SportSwitcher, useSport } from '../services/sport'
import { ladderPath } from '../services/userDoc'
import type { LiveSportId } from '../sports/types'

export default function HallOfFame() {
  const { sport } = useSport()
  return (
    <div>
      <PageHeader eyebrow={`${SEASON.name} · live leaders`} title="Hall of Fame">
        <SportSwitcher />
      </PageHeader>
      <p className="-mt-2 mb-6 max-w-2xl text-sm text-muted">The leader of every ladder right now. When the season ends, these become permanent Hall of Fame entries.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LADDER_MODES.map((m) => (
          <LeaderCard key={m.id} title={`${sport.icon} ${m.label}`} field={ladderPath(sport.id as LiveSportId, m.id as LadderMode)} />
        ))}
        <LeaderCard title="🌍 Overall" field="overall" />
        <LeaderCard title="⭐ Highest level" field="xp" level />
      </div>
    </div>
  )
}

function LeaderCard({ title, field, level }: { title: string; field: string; level?: boolean }) {
  const top = useTopPlayers(field, 3)
  const { user } = useRequiredProfile()
  return (
    <Panel title={title}>
      {top === null ? (
        <p className="p-5 text-sm text-muted">Loading…</p>
      ) : (
        <ol className="divide-y divide-line">
          {top.map((p, i) => (
            <li key={p.uid} className={`flex items-center gap-3 px-5 ${i === 0 ? 'py-4' : 'py-2.5'}`}>
              <span className={`text-xl ${i ? 'opacity-70' : ''}`}>{['🥇', '🥈', '🥉'][i]}</span>
              <Avatar name={p.username} size={i === 0 ? 44 : 30} gold={i === 0} />
              <div className="min-w-0 flex-1">
                <div className={`truncate font-semibold ${i === 0 ? 'text-lg' : ''}`}>
                  {p.username} {p.uid === user.uid && <span className="text-xs text-gold">YOU</span>}
                </div>
                <div className="truncate text-xs text-muted">{p.favoriteTeam}</div>
              </div>
              <span className="font-display text-xl font-extrabold">{level ? `L${levelFor(p.xp ?? 0).level}` : fieldValue(p, field)}</span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
