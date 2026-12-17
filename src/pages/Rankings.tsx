import { useState } from 'react'
import { Leaderboard, type LeaderboardRow } from '../components/Leaderboard'
import { RankBadge } from '../components/RankBadge'
import { ComingSoon, PageHeader, Panel } from '../components/ui'
import { SEASON } from '../data/mock'
import { LADDER_MODES, levelFor, type LadderMode } from '../engine/ladders'
import { fieldValue, useTopPlayers } from '../services/leaderboard'
import { useRequiredProfile } from '../services/profile'
import { DIVISIONS } from '../services/ratings'
import { SportSwitcher, useSport } from '../services/sport'
import { ladderPath } from '../services/userDoc'
import type { LiveSportId } from '../sports/types'

type Scope = 'season' | 'friends'
type Board = LadderMode | 'overall' | 'xp'

export default function Rankings() {
  const { user } = useRequiredProfile()
  const { sport } = useSport()
  const [scope, setScope] = useState<Scope>('season')
  const [board, setBoard] = useState<Board>('debate')
  const field = board === 'overall' ? 'overall' : board === 'xp' ? 'xp' : ladderPath(sport.id as LiveSportId, board)
  const players = useTopPlayers(field, 50)
  const boards: { id: Board; label: string }[] = [
    ...LADDER_MODES.map((m) => ({ id: m.id as Board, label: `${sport.icon} ${m.label}` })),
    { id: 'overall', label: 'Overall' },
    { id: 'xp', label: 'Profile level' },
  ]

  const rows: LeaderboardRow[] = (players ?? []).map((p) => ({
    username: p.username,
    team: p.favoriteTeam,
    rating: board === 'xp' ? levelFor(p.xp ?? 0).level : fieldValue(p, field),
    record: `${p.wins}W ${p.losses}L`,
    isYou: p.uid === user.uid,
  }))
  const yourPos = rows.findIndex((r) => r.isYou) + 1

  return (
    <div>
      <PageHeader eyebrow={SEASON.name} title={<>The <span className="text-gold">Table</span></>}>
        <SportSwitcher />
        <div className="flex rounded-lg border border-line bg-panel p-1">
          {(['season', 'friends'] as Scope[]).map((s) => (
            <button
              key={s}
              onClick={() => setScope(s)}
              className={`rounded-md px-4 py-1.5 font-display text-sm font-bold uppercase tracking-wider transition ${scope === s ? 'bg-gold text-ink' : 'text-muted hover:text-white'}`}
            >
              {s === 'season' ? 'Season 1' : 'Friends'}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Panel
          title={
            <div className="flex flex-wrap gap-1">
              {boards.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setBoard(b.id)}
                  className={`rounded-md px-3 py-1 text-sm transition ${board === b.id ? 'bg-panel-2 text-gold ring-1 ring-gold/50' : 'text-muted hover:text-white'}`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          }
        >
          {scope === 'friends' ? (
            <div className="flex flex-col items-center gap-3 p-10 text-center">
              <ComingSoon label="Coming with private leagues" />
              <p className="max-w-md text-sm text-muted">Friend lists and private league tables are the next social feature. For now, everyone's on the Season 1 table.</p>
            </div>
          ) : players === null ? (
            <p className="p-5 text-sm text-muted">Loading…</p>
          ) : (
            <>
              <p className="border-b border-line px-5 py-2 text-xs text-muted">
                {board === 'overall' ? 'Average of every ladder a player has played.' : board === 'xp' ? 'Levels come from XP earned in every mode, including practice.' : `Separate ${sport.name.toLowerCase()} ladder: only verified results move it.`}
              </p>
              <Leaderboard rows={rows} plain={board === 'xp'} />
            </>
          )}
        </Panel>

        <aside className="space-y-6">
          <Panel title="Your position">
            <div className="p-5 text-center">
              <div className="font-display text-6xl font-extrabold italic text-gold">{yourPos ? `#${yourPos}` : '—'}</div>
              <div className="text-sm text-muted">{yourPos ? `of ${rows.length} shown` : 'Outside the top 50'}</div>
            </div>
          </Panel>
          <Panel title="Divisions">
            <ul className="divide-y divide-line">
              {[...DIVISIONS].reverse().map((d, i, arr) => {
                const upper = i === 0 ? null : arr[i - 1].min - 1
                return (
                  <li key={d.name} className="flex items-center justify-between px-5 py-2.5">
                    <RankBadge rating={d.min} size="sm" />
                    <span className="font-display text-sm font-bold text-muted">
                      {d.min.toLocaleString()}
                      {upper ? `–${upper.toLocaleString()}` : '+'}
                    </span>
                  </li>
                )
              })}
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
