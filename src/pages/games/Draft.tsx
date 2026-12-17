import { useEffect, useMemo, useRef, useState } from 'react'
import { AthleteRow, ScoreBreakdown, SquadPitch } from '../../components/Squad'
import { Avatar, PageHeader, Panel } from '../../components/ui'
import { BOT_MANAGERS } from '../../data/bots'
import { botPick, createDraft, draftDone, makePick, roundOf, seatOnTheClock, seatSquad, type DraftState, type Seat } from '../../engine/draft'
import { bestLineup, positionNeeds } from '../../engine/squad'
import { PracticeNote, usePracticeSave } from '../../hooks/usePractice'
import { useRequiredProfile } from '../../services/profile'
import { SportSwitcher, useSport } from '../../services/sport'
import { athleteById } from '../../sports'
import type { LiveSport } from '../../sports/types'
import { ordinal } from './Auction'

const YOU = 'you'

export default function Draft() {
  const { sport } = useSport()
  const { profile } = useRequiredProfile()
  const [poolId, setPoolId] = useState(sport.draftPools[0].id)
  const [seats, setSeats] = useState(4)
  const [friends, setFriends] = useState<string[]>([])
  const [game, setGame] = useState<DraftState | null>(null)

  const pool = sport.draftPools.find((p) => p.id === poolId) ?? sport.draftPools[0]
  const poolSize = sport.athletes.filter(pool.filter).length
  const maxSeats = Math.min(6, Math.floor(poolSize / sport.squad.rosterSize))
  const seatCount = Math.min(seats, maxSeats)

  if (game && game.sportId === sport.id) return <DraftGame sport={sport} initial={game} onExit={() => setGame(null)} />

  function start() {
    const list: Seat[] = [{ id: YOU, name: profile.username, isBot: false }]
    for (let i = 1; i < seatCount; i++) {
      const friend = friends[i - 1]?.trim()
      list.push(friend ? { id: `friend-${i}`, name: friend, isBot: false } : { id: BOT_MANAGERS[i - 1].id, name: BOT_MANAGERS[i - 1].name, isBot: true })
    }
    setGame(createDraft(sport, pool.id, list))
  }

  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${sport.name}`} title="Draft Battle">
        <SportSwitcher />
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Panel title="Pick a draft pool">
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            {sport.draftPools.map((p) => (
              <button key={p.id} onClick={() => setPoolId(p.id)} className={`rounded-lg border p-4 text-left transition ${pool.id === p.id ? 'border-gold bg-gold/10' : 'border-line bg-panel-2/50 hover:border-gold/50'}`}>
                <div className="font-display text-lg font-bold uppercase">{p.label}</div>
                <p className="mt-1 text-sm text-muted">{p.description}</p>
                <p className="mt-2 text-xs text-muted">{sport.athletes.filter(p.filter).length} players</p>
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="Seats">
          <div className="p-5">
            <p className="text-sm text-muted">Random draft order, snake rounds (1→{seatCount}, then {seatCount}→1), one pick each per round, {sport.squad.rosterSize} rounds. No player can be drafted twice.</p>
            <div className="mt-3 flex items-center gap-2">
              {[2, 3, 4, 5, 6].map((n) => (
                <button key={n} disabled={n > maxSeats} onClick={() => setSeats(n)} className={`h-10 w-10 rounded-lg font-display font-bold ring-1 disabled:opacity-30 ${seatCount === n ? 'bg-gold text-ink ring-gold' : 'ring-line hover:ring-gold/50'}`}>
                  {n}
                </button>
              ))}
              <span className="text-sm text-muted">managers</span>
            </div>
            <ul className="mt-4 space-y-2">
              <li className="flex items-center gap-3 text-sm">
                <Avatar name={profile.username} size={28} gold /> <b>{profile.username}</b> <span className="text-muted">you</span>
              </li>
              {Array.from({ length: seatCount - 1 }, (_, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <Avatar name={friends[i] || BOT_MANAGERS[i].name} size={28} />
                  <input
                    className="input py-1.5"
                    placeholder={`${BOT_MANAGERS[i].name} (or type a friend's name)`}
                    value={friends[i] ?? ''}
                    maxLength={16}
                    onChange={(e) => setFriends((f) => Object.assign([...f], { [i]: e.target.value }))}
                  />
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted">Leave a seat blank for an AI bot, or type a name to pass the device to a friend for their pick.</p>
            <button className="btn-gold mt-5 w-full" onClick={start}>
              Start draft
            </button>
          </div>
        </Panel>
      </div>
    </div>
  )
}

function DraftGame({ sport, initial, onExit }: { sport: LiveSport; initial: DraftState; onExit: () => void }) {
  const [d, setD] = useState(initial)
  const [search, setSearch] = useState('')
  const [pos, setPos] = useState<string>('all')
  const ref = useRef(d)
  ref.current = d
  const onClock = seatOnTheClock(d)

  // Bots pick after a short think.
  useEffect(() => {
    if (!onClock?.isBot) return
    const id = setTimeout(() => setD((cur) => (seatOnTheClock(cur)?.id === onClock.id ? makePick(cur, onClock.id, botPick(sport, cur, onClock.id)) : cur)), 900)
    return () => clearTimeout(id)
  }, [d, onClock, sport])

  if (draftDone(d)) return <DraftResults sport={sport} state={d} onExit={onExit} />

  const humanTurn = onClock && !onClock.isBot
  const squad = onClock ? seatSquad(sport, d, onClock.id) : []
  const needs = positionNeeds(sport, squad)
  const available = d.available
    .map((id) => athleteById(sport, id)!)
    .filter((a) => (pos === 'all' || a.positions.includes(pos)) && a.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.rating - a.rating)

  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${sport.draftPools.find((p) => p.id === d.poolId)?.label} · Round ${roundOf(d)} of ${sport.squad.rosterSize}`} title={humanTurn ? (onClock!.id === YOU ? "You're on the clock" : `${onClock!.name}, you're on the clock`) : `${onClock?.name} is picking…`}>
        <button className="btn-ghost" onClick={onExit}>
          Leave
        </button>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel
          title="Available players"
          action={
            <div className="flex gap-1">
              {['all', ...sport.positions.map((p) => p.id)].map((p) => (
                <button key={p} onClick={() => setPos(p)} className={`rounded px-2 py-0.5 text-xs font-bold ${pos === p ? 'bg-gold text-ink' : 'text-muted hover:text-white'}`}>
                  {p === 'all' ? 'All' : p}
                </button>
              ))}
            </div>
          }
        >
          <div className="p-3">
            <input className="input" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} />
            {humanTurn && (
              <p className="mt-2 text-xs text-muted">
                Needs:{' '}
                {[...needs.entries()]
                  .filter(([, n]) => n > 0)
                  .map(([p, n]) => `${n} ${p}`)
                  .join(', ') || 'any position'}
              </p>
            )}
          </div>
          <div className="max-h-[560px] divide-y divide-line overflow-y-auto border-t border-line">
            {available.map((a) => (
              <AthleteRow key={a.id} a={a} disabled={!humanTurn} onClick={() => humanTurn && setD(makePick(ref.current, onClock!.id, a.id))} />
            ))}
          </div>
        </Panel>
        <div className="space-y-6">
          {d.seats.map((seat) => {
            const sq = seatSquad(sport, d, seat.id)
            const best = bestLineup(sport, sq)
            return (
              <Panel key={seat.id} title={<span className="flex items-center gap-2"><Avatar name={seat.name} size={26} gold={seat.id === YOU} /> {seat.id === YOU ? 'You' : seat.name}</span>} action={<span className={`chip ${onClock?.id === seat.id ? 'border-gold text-gold' : ''}`}>{onClock?.id === seat.id ? 'On the clock' : `${sq.length}/${sport.squad.rosterSize}`}</span>}>
                <div className="p-3">
                  <SquadPitch sport={sport} formation={best.formation} lineup={best.lineup} />
                </div>
              </Panel>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function DraftResults({ sport, state, onExit }: { sport: LiveSport; state: DraftState; onExit: () => void }) {
  const results = useMemo(() => state.seats.map((seat) => ({ seat, ...bestLineup(sport, seatSquad(sport, state, seat.id)) })).sort((a, b) => b.score.total - a.score.total), [sport, state])
  const myIndex = results.findIndex((r) => r.seat.id === YOU)
  const [view, setView] = useState(YOU)
  const shown = results.find((r) => r.seat.id === view)!
  const { save, status } = usePracticeSave()
  const tied = results[0].score.total === results[1]?.score.total
  const outcome = myIndex === 0 ? (tied ? 'D' : 'W') : 'L'
  const pool = sport.draftPools.find((p) => p.id === state.poolId)!.label

  useEffect(() => {
    save({ sport: sport.id, mode: 'draft', outcome, opponent: `${results.length - 1} opponents`, points: Math.round(results[myIndex].score.total), detail: `${pool} · finished ${ordinal(myIndex + 1)} of ${results.length}` })
  }, [save, sport.id, outcome, results, myIndex, pool])

  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${pool} · Results`} title={myIndex === 0 ? (tied ? 'Dead heat!' : 'You won the draft!') : `You finished ${ordinal(myIndex + 1)}`}>
        <button className="btn-gold" onClick={onExit}>
          New draft
        </button>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Panel title="Standings">
          <ol className="divide-y divide-line">
            {results.map((r, i) => (
              <li key={r.seat.id}>
                <button onClick={() => setView(r.seat.id)} className={`flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-panel-2 ${view === r.seat.id ? 'bg-gold/10' : ''}`}>
                  <span className={`w-6 font-display text-xl font-extrabold italic ${i === 0 ? 'text-gold' : 'text-muted'}`}>{i + 1}</span>
                  <Avatar name={r.seat.name} size={34} gold={r.seat.id === YOU} />
                  <span className="flex-1 font-semibold">{r.seat.id === YOU ? 'You' : r.seat.name}</span>
                  <span className="font-display text-2xl font-extrabold">{r.score.total}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="border-t border-line p-5">
            <PracticeNote status={status} />
          </div>
        </Panel>
        <Panel title={`${shown.seat.id === YOU ? 'Your' : `${shown.seat.name}'s`} ${sport.rosterName}`} action={<span className="chip">{shown.formation.label}</span>}>
          <div className="grid gap-5 p-5 md:grid-cols-[1.2fr_1fr]">
            <SquadPitch sport={sport} formation={shown.formation} lineup={shown.lineup} />
            <ScoreBreakdown score={shown.score} />
          </div>
        </Panel>
      </div>
    </div>
  )
}
