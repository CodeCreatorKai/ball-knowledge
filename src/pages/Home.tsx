import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Leaderboard } from '../components/Leaderboard'
import { RankBadge } from '../components/RankBadge'
import { Avatar, ComingSoon, Delta, OutcomePill, Panel, ProgressBar } from '../components/ui'
import { FRIEND_ACTIVITY, SEASON } from '../data/mock'
import { GAME_MODES, MODE_LABEL, PLAY_LABEL } from '../data/modes'
import { LADDER_MODES, levelFor, sportRating } from '../engine/ladders'
import { api, errorMessage } from '../services/firebase'
import { useTopPlayers } from '../services/leaderboard'
import { useRequiredProfile } from '../services/profile'
import { divisionFor } from '../services/ratings'
import { roomPath } from '../services/rooms'
import { SportSwitcher, useSport } from '../services/sport'
import { ladderPath } from '../services/userDoc'
import { dailyTopic } from '../sports'
import type { LiveSportId } from '../sports/types'

export default function Home() {
  const { profile, user } = useRequiredProfile()
  const { sport } = useSport()
  const sid = sport.id as LiveSportId
  const top = useTopPlayers(ladderPath(sid, 'debate'), 5)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const rating = sportRating(profile.ladders, sid)
  const div = divisionFor(rating)
  const lvl = levelFor(profile.xp)
  const topic = dailyTopic(sport)

  const topBoard = (top ?? []).map((p) => ({
    username: p.username,
    team: p.favoriteTeam,
    rating: p.ladders?.[sid]?.debate ?? 1000,
    record: `${p.wins}-${p.losses}`,
    isYou: p.uid === user.uid,
  }))

  async function quickDebate() {
    setError('')
    try {
      const { code } = await api.createRoom({ topicId: topic.id, ranked: false, side: 'A' })
      navigate(roomPath(code))
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <div className="space-y-6">
      <section className="panel relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(70%_120%_at_100%_0%,rgb(213_166_64/0.18),transparent_60%),radial-gradient(60%_100%_at_0%_100%,rgb(37_75_58/0.5),transparent_70%)]" />
        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="eyebrow mb-3 text-gold">
              {SEASON.name} · Week {SEASON.week} of {SEASON.totalWeeks}
            </p>
            <h1 className="title-xl">
              Welcome back, <span className="text-gold">{profile.username}</span>
            </h1>
            <p className="mt-3 max-w-lg text-muted">Debate, bid, draft and predict across sports. Every mode has its own ladder, so being elite at one doesn't carry you in another.</p>
            <div className="mt-5">
              <SportSwitcher />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/games/auction" className="btn-gold">
                🔨 Start an auction
              </Link>
              <button className="btn-ghost" onClick={quickDebate}>
                ⚔️ Quick debate
              </button>
              <Link to="/games" className="btn-ghost">
                All game modes
              </Link>
            </div>
            {error && <p className="mt-3 text-sm text-loss">{error}</p>}
          </div>
          <div className="rounded-xl border border-line bg-ink-2/70 p-5">
            <div className="flex items-center justify-between">
              <span className="eyebrow">
                {sport.icon} {sport.name} rating
              </span>
              <RankBadge rating={rating} />
            </div>
            <div className="mt-3 flex items-end gap-4">
              <span className="font-display text-6xl font-extrabold italic leading-none">{rating}</span>
              <span className="pb-1 text-sm text-muted">
                Level {lvl.level} · {profile.overall} overall
              </span>
            </div>
            <div className="mt-4">
              <ProgressBar value={div.progress} />
              <div className="mt-2 flex justify-between text-xs text-muted">
                <span>{div.division.name}</span>
                <span>{div.next ? `${div.pointsToNext} to ${div.next.name}` : 'Top division'}</span>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-5 gap-1 border-t border-line pt-4 text-center">
              {LADDER_MODES.map((m) => (
                <div key={m.id}>
                  <div className="font-display text-lg font-extrabold">{profile.ladders[sid][m.id]}</div>
                  <div className="text-[10px] uppercase leading-tight tracking-wider text-muted">{m.label.split(' ')[0]}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Game Center" action={<Link to="/games" className="text-xs font-semibold text-muted hover:text-gold">All →</Link>} className="lg:col-span-2">
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            {GAME_MODES.slice(0, 4).map((g) => (
              <Link key={g.id} to={g.to} className={`rounded-lg border p-4 transition hover:border-gold/60 ${g.flagship ? 'border-gold/40 bg-gold/5' : 'border-line bg-panel-2/60'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{g.icon}</span>
                  <span className="chip">{PLAY_LABEL[g.play]}</span>
                </div>
                <div className="mt-2 font-display text-xl font-bold uppercase">{g.title}</div>
                <p className="mt-1 text-sm text-muted">{g.blurb}</p>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel title="Recent Results" action={<Link to="/profile" className="text-xs font-semibold text-muted hover:text-gold">All →</Link>}>
          {profile.history.length === 0 ? (
            <p className="p-5 text-sm text-muted">No matches yet. Your first result will show up here.</p>
          ) : (
            <ul className="divide-y divide-line">
              {profile.history.slice(0, 6).map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                  <OutcomePill outcome={m.outcome} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{MODE_LABEL[m.mode] ?? m.mode}</div>
                    <div className="truncate text-xs text-muted">
                      vs {m.opponent} · {m.ranked ? 'Ranked' : 'Practice'}
                    </div>
                  </div>
                  {m.ranked ? <Delta value={m.ratingDelta} /> : <span className="text-xs font-bold text-gold-soft">+{m.xp ?? 0} XP</span>}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Daily Debate" action={<span className="chip">{sport.icon} Resets at midnight</span>} className="lg:col-span-2">
          <div className="p-5">
            <p className="eyebrow mb-2">{topic.category}</p>
            <h3 className="font-display text-3xl font-extrabold uppercase italic leading-tight">{topic.title}</h3>
            <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-center font-semibold text-sky-200">{topic.sideA}</div>
              <span className="font-display text-2xl font-extrabold italic text-gold">VS</span>
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-center font-semibold text-rose-200">{topic.sideB}</div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button className="btn-gold" onClick={quickDebate}>
                Debate this now
              </button>
              <Link to="/arena" className="text-sm font-semibold text-muted hover:text-gold">
                Browse all topics →
              </Link>
            </div>
          </div>
        </Panel>

        <Panel title={`Top ${sport.name} Debaters`} action={<Link to="/rankings" className="text-xs font-semibold text-muted hover:text-gold">Rankings →</Link>}>
          {top === null ? <p className="p-5 text-sm text-muted">Loading…</p> : <Leaderboard rows={topBoard} compact />}
        </Panel>

        <Panel title="Friend Activity" action={<ComingSoon label="Sample" />} className="lg:col-span-3">
          <ul className="grid divide-line sm:grid-cols-2 sm:divide-x">
            {FRIEND_ACTIVITY.map((a) => (
              <li key={a.who + a.when} className="flex gap-3 border-b border-line px-5 py-3">
                <Avatar name={a.who} size={32} />
                <p className="flex-1 text-sm leading-snug">
                  <span className="font-semibold">{a.who}</span> <span className={a.tone === 'gold' ? 'text-gold-soft' : 'text-muted'}>{a.text}</span>
                </p>
                <span className="text-xs text-muted">{a.when}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
