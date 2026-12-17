import { useState } from 'react'
import { PlayerCard } from '../components/PlayerCard'
import { RankBadge } from '../components/RankBadge'
import { Delta, OutcomePill, PageHeader, Panel, ProgressBar } from '../components/ui'
import { ACHIEVEMENTS } from '../data/mock'
import { MODE_LABEL } from '../data/modes'
import { LADDER_MODES, levelFor, sportRating } from '../engine/ladders'
import { specialization } from '../engine/specialization'
import { errorMessage } from '../services/firebase'
import { unlockedAchievements, useRequiredProfile } from '../services/profile'
import { divisionFor } from '../services/ratings'
import { SportSwitcher, useSport } from '../services/sport'
import { LIVE_SPORTS } from '../sports'
import type { LiveSportId } from '../sports/types'

export default function Profile() {
  const { profile, updateFavoriteTeam, signOutUser } = useRequiredProfile()
  const [editing, setEditing] = useState(false)
  const [team, setTeam] = useState(profile.favoriteTeam)
  const [error, setError] = useState('')
  const { sport } = useSport()
  const sid = sport.id as LiveSportId
  const unlocked = unlockedAchievements(profile)
  const lvl = levelFor(profile.xp)
  const spec = specialization(profile.history)

  const h = profile.history
  const wins = h.filter((m) => m.outcome === 'W').length
  const losses = h.filter((m) => m.outcome === 'L').length
  const ranked = h.filter((m) => m.ranked)

  async function save() {
    setError('')
    try {
      await updateFavoriteTeam(team)
      setEditing(false)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Player profile" title={profile.username}>
        <button className="btn-ghost" onClick={() => setEditing((e) => !e)}>
          {editing ? 'Cancel' : 'Edit profile'}
        </button>
      </PageHeader>

      {editing && (
        <Panel className="mb-6" title="Edit profile">
          <div className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Favourite club</span>
              <input className="input" value={team} maxLength={40} onChange={(e) => setTeam(e.target.value)} />
            </label>
            <button className="btn-gold" onClick={save}>
              Save
            </button>
            <p className="text-xs text-muted sm:col-span-2">Usernames can't be changed yet, so rivals can always find you.</p>
            {error && <p className="text-sm text-loss sm:col-span-2">{error}</p>}
          </div>
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <div className="flex justify-center lg:block">
          <PlayerCard
            username={profile.username}
            team={profile.favoriteTeam}
            overall={profile.overall}
            level={lvl.level}
            record={`${wins}-${losses}`}
            stats={LIVE_SPORTS.map((s) => [s.id === 'football' ? 'FTB' : 'BSK', sportRating(profile.ladders, s.id as LiveSportId)] as [string, number]).concat([['LVL', lvl.level]])}
          />
        </div>

        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat label="Specialization" value={spec.title} small hint={spec.detail} />
            <Stat label={`Level ${lvl.level}`} value={`${profile.xp} XP`} hint={`${lvl.span - lvl.into} XP to level ${lvl.level + 1}`} />
            <Stat label="Ranked games" value={ranked.length} />
            <Stat label="Badges" value={`${unlocked.size}/${ACHIEVEMENTS.length}`} />
          </div>

          <Panel title={`${sport.icon} ${sport.name} ladders`} action={<SportSwitcher compact />}>
            <div className="divide-y divide-line">
              {LADDER_MODES.map((m) => {
                const r = profile.ladders[sid][m.id]
                const d = divisionFor(r)
                return (
                  <div key={m.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-4 sm:grid-cols-[180px_1fr_auto_auto]">
                    <div className="font-semibold">
                      {m.label}
                      <div className="text-xs font-normal text-muted">{profile.ladderGames[sid][m.id]} ranked games</div>
                    </div>
                    <div className="order-last col-span-2 sm:order-none sm:col-span-1">
                      <ProgressBar value={d.progress} />
                    </div>
                    <RankBadge rating={r} size="sm" />
                    <div className="hidden w-14 text-right font-display text-2xl font-extrabold sm:block">{r}</div>
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Achievements">
          <ul className="grid gap-3 p-5 sm:grid-cols-2">
            {ACHIEVEMENTS.map((a) => {
              const has = unlocked.has(a.id)
              return (
                <li key={a.id} className={`flex items-center gap-3 rounded-lg border p-3 ${has ? 'border-gold/50 bg-gold/10' : 'border-line bg-ink-2/50 opacity-55'}`}>
                  <span className={`text-2xl ${has ? '' : 'grayscale'}`}>{a.icon}</span>
                  <div className="min-w-0">
                    <div className={`font-display font-bold uppercase ${has ? 'text-gold' : ''}`}>{a.name}</div>
                    <div className="text-xs text-muted">{a.desc}</div>
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>

        <Panel title="Match history">
          {h.length === 0 ? (
            <p className="p-5 text-sm text-muted">No matches yet. Head to the Game Center or the Arena.</p>
          ) : (
            <ul className="max-h-[440px] divide-y divide-line overflow-y-auto">
              {h.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                  <OutcomePill outcome={m.outcome} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">
                      {m.sport === 'football' ? '⚽' : m.sport === 'basketball' ? '🏀' : '🌍'} {MODE_LABEL[m.mode] ?? m.mode} <span className="font-normal text-muted">· vs {m.opponent} · {m.ranked ? 'Ranked' : 'Practice'}</span>
                    </div>
                    <div className="truncate text-xs text-muted">{m.detail}</div>
                  </div>
                  <div className="text-right">
                    {m.ranked ? <Delta value={m.ratingDelta} /> : <span className="text-xs font-bold text-gold-soft">+{m.xp ?? 0} XP</span>}
                    <div className="text-[11px] text-muted">{new Date(m.date).toLocaleDateString()}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-8 text-center">
        <button className="btn-ghost" onClick={signOutUser}>
          Sign out
        </button>
      </div>
    </div>
  )
}

function Stat({ label, value, hint, small }: { label: string; value: string | number; hint?: string; small?: boolean }) {
  return (
    <div className="panel px-4 py-3">
      <div className="eyebrow">{label}</div>
      <div className={`mt-1 font-display font-extrabold ${small ? 'text-xl leading-tight text-gold' : 'text-3xl'}`}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-muted">{hint}</div>}
    </div>
  )
}
