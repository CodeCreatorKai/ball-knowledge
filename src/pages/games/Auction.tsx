import { useEffect, useMemo, useRef, useState } from 'react'
import { AthleteRow, PosBadge, RatingBadge, ScoreBreakdown, SquadPitch } from '../../components/Squad'
import { Avatar, PageHeader, Panel } from '../../components/ui'
import { BOT_MANAGERS } from '../../data/bots'
import {
  AUCTION_FORMATS,
  bidError,
  botMoves,
  closeLot,
  createAuction,
  currentNominator,
  lotSettled,
  maxBid,
  nominate,
  pass,
  placeBid,
  slotsLeft,
  squadOf,
  type AuctionFormat,
  type AuctionState,
} from '../../engine/auction'
import { bestLineup, positionNeeds } from '../../engine/squad'
import { PracticeNote, usePracticeSave } from '../../hooks/usePractice'
import { useRequiredProfile } from '../../services/profile'
import { SportSwitcher, useSport } from '../../services/sport'
import { athleteById, athleteValue } from '../../sports'
import type { LiveSport } from '../../sports/types'

const YOU = 'you'
const TICK_MS = 600
const PAUSE_MS = 1400

export default function Auction() {
  const { sport } = useSport()
  const { profile } = useRequiredProfile()
  const [game, setGame] = useState<AuctionState | null>(null)
  const [format, setFormat] = useState<AuctionFormat>('classic')
  const [bots, setBots] = useState(3)

  const poolSize = sport.athletes.filter((a) => (format === 'legends' ? a.era === 'legend' : true)).length
  const maxBots = Math.min(5, Math.floor(poolSize / sport.squad.rosterSize) - 1)
  const botCount = Math.min(bots, maxBots)

  if (game && game.sportId === sport.id) return <AuctionGame key={JSON.stringify(game.pool.slice(0, 3))} sport={sport} initial={game} onExit={() => setGame(null)} />

  function start() {
    const managers = [{ id: YOU, name: profile.username, isBot: false, appetite: 1 }, ...BOT_MANAGERS.slice(0, botCount).map((b) => ({ id: b.id, name: b.name, isBot: true, appetite: b.appetite }))]
    setGame(createAuction(sport, format, managers))
  }

  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${sport.name} · Flagship mode`} title="Auction Mode">
        <SportSwitcher />
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Panel title="Choose a format">
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            {AUCTION_FORMATS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFormat(f.id)}
                className={`rounded-lg border p-4 text-left transition ${format === f.id ? 'border-gold bg-gold/10' : 'border-line bg-panel-2/50 hover:border-gold/50'}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg font-bold uppercase">{f.label}</span>
                  <span className="chip">{f.lotSeconds}s</span>
                </div>
                <p className="mt-1 text-sm text-muted">{f.description}</p>
              </button>
            ))}
          </div>
        </Panel>
        <div className="space-y-6">
          <Panel title="Rules">
            <ul className="space-y-2 p-5 text-sm">
              <li>
                💰 Everyone starts with <b className="text-gold">${sport.auction.budget}M</b>.
              </li>
              <li>
                👥 Build a {sport.rosterName} of <b>{sport.squad.rosterSize}</b> players. You can't bid more than you can afford while still filling every slot at the ${sport.auction.minBid}M minimum.
              </li>
              <li>⏱️ A late bid extends the clock to 4 seconds, so no sniping.</li>
              <li>🏆 The Squad Battle scores quality, positional balance, chemistry, tactical fit and value for money.</li>
              <li className="text-muted">Prices are BK values from our own game ratings, not real transfer fees.</li>
            </ul>
          </Panel>
          <Panel title="Opponents">
            <div className="p-5">
              <p className="text-sm text-muted">Friends not online? Play against AI managers with different styles.</p>
              <div className="mt-3 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} disabled={n > maxBots} onClick={() => setBots(n)} className={`h-10 w-10 rounded-lg font-display font-bold ring-1 disabled:opacity-30 ${botCount === n ? 'bg-gold text-ink ring-gold' : 'ring-line hover:ring-gold/50'}`}>
                    {n}
                  </button>
                ))}
                <span className="text-sm text-muted">AI bots</span>
              </div>
              <ul className="mt-4 space-y-2">
                {BOT_MANAGERS.slice(0, botCount).map((b) => (
                  <li key={b.id} className="flex items-center gap-3 text-sm">
                    <Avatar name={b.name} size={28} />
                    <span className="font-semibold">{b.name}</span>
                    <span className="text-muted">{b.style}</span>
                  </li>
                ))}
              </ul>
              <button className="btn-gold mt-5 w-full" onClick={start}>
                Start {AUCTION_FORMATS.find((f) => f.id === format)!.label}
              </button>
              <p className="mt-2 text-xs text-muted">Live auctions with friends come next, run by the server like debates.</p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

function AuctionGame({ sport, initial, onExit }: { sport: LiveSport; initial: AuctionState; onExit: () => void }) {
  const [s, setS] = useState(initial)
  const ref = useRef(s)
  const pauseUntil = useRef(Date.now() + 800)
  const settledAt = useRef<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [msg, setMsg] = useState('')
  const [custom, setCustom] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const commit = (next: AuctionState) => {
    ref.current = next
    setS(next)
  }

  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now()
      setNow(t)
      let cur = ref.current
      if (cur.status === 'done' || t < pauseUntil.current) return
      if (cur.status === 'nominating') {
        if (cur.format !== 'draft') return commit(nominate(sport, cur, t))
        const move = botMoves(sport, cur, t).find((m) => m.kind === 'nominate')
        if (move && move.kind === 'nominate') commit(nominate(sport, cur, t, move.managerId, move.athleteId))
        return
      }
      for (const m of botMoves(sport, cur, t)) {
        try {
          cur = m.kind === 'bid' ? placeBid(sport, cur, m.managerId, m.amount, t) : m.kind === 'pass' ? pass(cur, m.managerId) : cur
        } catch {
          /* a bot raced another bot; skip */
        }
      }
      const settled = lotSettled(sport, cur)
      if (settled && settledAt.current === null) settledAt.current = t
      if (!settled) settledAt.current = null
      if (t > cur.lot!.endsAt || (settledAt.current !== null && t - settledAt.current > 900)) {
        cur = closeLot(sport, cur)
        settledAt.current = null
        pauseUntil.current = t + PAUSE_MS
        setCustom('')
        setMsg('')
      }
      commit(cur)
    }, TICK_MS)
    return () => clearInterval(id)
  }, [sport])

  const me = s.managers.find((m) => m.id === YOU)!
  const lot = s.lot
  const athlete = lot ? athleteById(sport, lot.athleteId)! : null
  const lastSale = s.sales[s.sales.length - 1]
  const lastAthlete = lastSale ? athleteById(sport, lastSale.athleteId) : null
  const remaining = lot ? Math.max(0, lot.endsAt - now) : 0
  const lotTotal = AUCTION_FORMATS.find((f) => f.id === s.format)!.lotSeconds * 1000
  const nominator = currentNominator(sport, s)
  const needs = positionNeeds(sport, squadOf(sport, me))
  const blind = s.format === 'blind'
  const myMax = maxBid(sport, me)

  function bid(amount: number) {
    const err = bidError(sport, ref.current, YOU, amount, Date.now())
    if (err) return setMsg(err)
    setMsg('')
    settledAt.current = null
    commit(placeBid(sport, ref.current, YOU, amount, Date.now()))
  }

  function myPass() {
    commit(pass(ref.current, YOU))
  }

  function myNominate(id: string) {
    try {
      commit(nominate(sport, ref.current, Date.now(), YOU, id))
      setSearch('')
    } catch (e) {
      setMsg((e as Error).message)
    }
  }

  /** Skip ahead: a balanced bot bids for you and the auction plays out instantly. */
  function simToEnd() {
    const asBot = (st: AuctionState, isBot: boolean): AuctionState => ({ ...st, managers: st.managers.map((m) => (m.id === YOU ? { ...m, isBot, appetite: 1.05 } : m)) })
    let cur = asBot(ref.current, true)
    let t = Date.now()
    for (let i = 0; i < 5000 && cur.status !== 'done'; i++) {
      t += 700
      if (cur.status === 'nominating') {
        if (cur.format === 'draft') {
          const nom = currentNominator(sport, cur)
          const pick = (botMoves(sport, cur, t).find((m) => m.kind === 'nominate') as { athleteId: string } | undefined)?.athleteId
          if (nom && pick) cur = nominate(sport, cur, t, nom.id, pick)
        } else cur = nominate(sport, cur, t)
        continue
      }
      for (const m of botMoves(sport, cur, t)) {
        try {
          cur = m.kind === 'bid' ? placeBid(sport, cur, m.managerId, m.amount, t) : m.kind === 'pass' ? pass(cur, m.managerId) : cur
        } catch {
          /* skip */
        }
      }
      if (lotSettled(sport, cur) || t > cur.lot!.endsAt) cur = closeLot(sport, cur)
    }
    commit(asBot(cur, false))
  }

  if (s.status === 'done') return <SquadBattle sport={sport} state={s} onExit={onExit} />

  const iPassed = lot?.passed.includes(YOU)
  const sealed = lot?.sealed[YOU]
  const iLead = lot?.highBidder === YOU
  const steps = sport.auction.increments

  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${AUCTION_FORMATS.find((f) => f.id === s.format)!.label}`} title="Live auction">
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={simToEnd} title="A balanced AI bids for you for the rest of the auction">
            Auto-finish
          </button>
          <button className="btn-ghost" onClick={onExit}>
            Leave
          </button>
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-6">
          <section className="panel relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(70%_120%_at_50%_0%,rgb(213_166_64/0.14),transparent_70%)]" />
            <div className="relative p-6">
              {athlete && lot ? (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="eyebrow text-gold">
                        Lot {s.sales.length + 1}
                        {lot.nominatedBy && ` · nominated by ${s.managers.find((m) => m.id === lot.nominatedBy)?.name}`}
                      </p>
                      <h2 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none sm:text-5xl">{athlete.name}</h2>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
                        {athlete.positions.map((p) => (
                          <PosBadge key={p} pos={p} />
                        ))}
                        <span>
                          {athlete.team} · {athlete.nation} · b. {athlete.born}
                        </span>
                        {athlete.era === 'legend' && <span className="chip border-gold/40 text-gold">Legend</span>}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="scale-150 pt-2">
                        <RatingBadge rating={athlete.rating} />
                      </div>
                      <div className="mt-4 text-xs text-muted">BK value</div>
                      <div className="font-display font-bold text-gold-soft">${athleteValue(athlete)}M</div>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-line bg-ink-2/70 p-4">
                    <div>
                      <div className="eyebrow">{blind ? 'Sealed bids' : 'Highest bid'}</div>
                      {blind ? (
                        <div className="mt-1 font-display text-3xl font-extrabold">
                          {Object.keys(lot.sealed).length}/{s.managers.filter((m) => slotsLeft(sport, m) > 0).length}
                        </div>
                      ) : (
                        <div className="mt-1 font-display text-4xl font-extrabold text-gold">{lot.highBid ? `$${lot.highBid}M` : '—'}</div>
                      )}
                      <div className="text-sm text-muted">{blind ? 'Revealed when the clock ends' : lot.highBidder ? (iLead ? 'You lead' : s.managers.find((m) => m.id === lot.highBidder)?.name) : 'No bids yet'}</div>
                    </div>
                    <div>
                      <div className="eyebrow">Time left</div>
                      <div className={`mt-1 font-display text-4xl font-extrabold ${remaining < 3000 ? 'text-loss' : ''}`}>{Math.ceil(remaining / 1000)}s</div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-panel">
                        <div className={`h-full rounded-full ${remaining < 3000 ? 'bg-loss' : 'bg-gold'}`} style={{ width: `${Math.min(100, (remaining / lotTotal) * 100)}%` }} />
                      </div>
                    </div>
                  </div>

                  {slotsLeft(sport, me) <= 0 ? (
                    <p className="mt-5 text-sm text-muted">Your {sport.rosterName} is full. Watch the rest or sim to the end.</p>
                  ) : blind ? (
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      {sealed !== undefined ? (
                        <span className="text-sm">
                          Your secret bid: <b className="text-gold">${sealed}M</b>
                        </span>
                      ) : iPassed ? (
                        <span className="text-sm text-muted">You passed on this player.</span>
                      ) : (
                        <>
                          <input className="input w-32" inputMode="numeric" placeholder={`$${sport.auction.minBid}–${myMax}M`} value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ''))} />
                          <button className="btn-gold" onClick={() => bid(Number(custom))}>
                            Seal bid
                          </button>
                          <button className="btn-ghost" onClick={myPass}>
                            Pass
                          </button>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      {steps.map((inc) => {
                        const amount = Math.max(sport.auction.minBid, lot.highBid + inc)
                        return (
                          <button key={inc} className="btn-gold" disabled={iLead || amount > myMax || remaining <= 0} onClick={() => bid(amount)}>
                            ${amount}M
                          </button>
                        )
                      })}
                      <input className="input w-24" inputMode="numeric" placeholder="$…M" value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && bid(Number(custom))} />
                      <button className="btn-ghost" disabled={!custom} onClick={() => bid(Number(custom))}>
                        Bid
                      </button>
                      <button className="btn-ghost" disabled={iLead || iPassed} onClick={myPass}>
                        {iPassed ? 'Passed' : 'Pass'}
                      </button>
                    </div>
                  )}
                  {msg && <p className="mt-2 text-sm text-loss">{msg}</p>}
                  <p className="mt-2 text-xs text-muted">
                    Your max bid: <b className="text-white">${myMax}M</b> · You still need:{' '}
                    {[...needs.entries()]
                      .filter(([, n]) => n > 0)
                      .map(([p, n]) => `${n} ${p}`)
                      .join(', ') || 'any position'}
                  </p>
                </>
              ) : s.format === 'draft' && nominator?.id === YOU ? (
                <div>
                  <p className="eyebrow text-gold">Your turn to nominate</p>
                  <h2 className="mt-1 font-display text-3xl font-extrabold uppercase italic">Who goes up next?</h2>
                  <p className="mt-1 text-sm text-muted">You open the bidding at ${sport.auction.minBid}M.</p>
                  <input className="input mt-3" placeholder="Search players…" value={search} onChange={(e) => setSearch(e.target.value)} />
                  <div className="mt-2 max-h-72 divide-y divide-line overflow-y-auto rounded-lg border border-line">
                    {s.pool
                      .map((id) => athleteById(sport, id)!)
                      .filter((a) => a.name.toLowerCase().includes(search.toLowerCase()))
                      .sort((a, b) => b.rating - a.rating)
                      .map((a) => (
                        <AthleteRow key={a.id} a={a} onClick={() => myNominate(a.id)} />
                      ))}
                  </div>
                  {msg && <p className="mt-2 text-sm text-loss">{msg}</p>}
                </div>
              ) : (
                <div className="py-10 text-center">
                  {lastSale && lastAthlete ? (
                    <>
                      <p className="eyebrow">{lastSale.winner ? 'Sold!' : 'Unsold'}</p>
                      <h2 className="mt-2 font-display text-4xl font-extrabold uppercase italic">{lastAthlete.name}</h2>
                      <p className="mt-2 text-lg">
                        {lastSale.winner ? (
                          <>
                            to <b className={lastSale.winner === YOU ? 'text-gold' : ''}>{lastSale.winner === YOU ? 'you' : s.managers.find((m) => m.id === lastSale.winner)?.name}</b> for{' '}
                            <b className="text-gold">${lastSale.price}M</b>
                          </>
                        ) : (
                          <span className="text-muted">Nobody bid</span>
                        )}
                      </p>
                    </>
                  ) : (
                    <p className="font-display text-2xl font-bold uppercase text-muted">The auction is about to begin…</p>
                  )}
                  {s.format === 'draft' && nominator && <p className="mt-4 text-sm text-muted">{nominator.name} is nominating…</p>}
                </div>
              )}
            </div>
          </section>

          <Panel title={`Your ${sport.rosterName}`} action={<span className="chip">{me.squad.length}/{sport.squad.rosterSize}</span>}>
            <div className="p-4">
              <SquadPitch sport={sport} formation={bestLineup(sport, squadOf(sport, me)).formation} lineup={bestLineup(sport, squadOf(sport, me)).lineup} />
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Managers">
            <ul className="divide-y divide-line">
              {s.managers.map((m) => (
                <li key={m.id} className={`flex items-center gap-3 px-5 py-3 ${m.id === YOU ? 'bg-gold/5' : ''}`}>
                  <Avatar name={m.name} size={34} gold={m.id === YOU} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">
                      {m.name} {m.id === YOU && <span className="text-xs text-gold">YOU</span>}
                    </div>
                    <div className="text-xs text-muted">
                      {m.squad.length}/{sport.squad.rosterSize} players · max bid ${maxBid(sport, m)}M
                      {lot?.passed.includes(m.id) && ' · passed'}
                    </div>
                  </div>
                  <span className="font-display text-xl font-extrabold text-gold">${m.budget}M</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Sales" action={<span className="chip">{s.pool.length} left in pool</span>}>
            {s.sales.length === 0 ? (
              <p className="p-5 text-sm text-muted">No sales yet.</p>
            ) : (
              <ul className="max-h-96 divide-y divide-line overflow-y-auto">
                {[...s.sales].reverse().map((sale, i) => {
                  const a = athleteById(sport, sale.athleteId)!
                  return <AthleteRow key={i} a={a} right={<span className="text-right text-xs">{sale.winner ? <><b className="font-display text-sm text-gold">${sale.price}M</b><br />{sale.winner === YOU ? 'You' : s.managers.find((m) => m.id === sale.winner)?.name}</> : <span className="text-muted">Unsold</span>}</span>} />
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}

function SquadBattle({ sport, state, onExit }: { sport: LiveSport; state: AuctionState; onExit: () => void }) {
  const results = useMemo(
    () =>
      state.managers
        .map((m) => {
          const spent = m.squad.reduce((t, x) => t + x.price, 0)
          return { m, spent, ...bestLineup(sport, squadOf(sport, m), spent) }
        })
        .sort((a, b) => b.score.total - a.score.total),
    [sport, state],
  )
  const myIndex = results.findIndex((r) => r.m.id === YOU)
  const mine = results[myIndex]
  const [view, setView] = useState(YOU)
  const shown = results.find((r) => r.m.id === view)!
  const { save, status } = usePracticeSave()
  const tied = results.length > 1 && results[0].score.total === results[1].score.total
  const outcome = myIndex === 0 ? (tied ? 'D' : 'W') : 'L'
  const fmt = AUCTION_FORMATS.find((f) => f.id === state.format)!.label

  useEffect(() => {
    save({ sport: sport.id, mode: 'auction', outcome, opponent: `${results.length - 1} AI bots`, points: Math.round(mine.score.total), detail: `${fmt} · finished ${ordinal(myIndex + 1)} of ${results.length} · ${mine.score.total}` })
  }, [save, sport.id, outcome, results.length, mine.score.total, fmt, myIndex])

  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${fmt} · Squad Battle`} title={myIndex === 0 ? (tied ? 'Dead heat!' : 'You win the auction!') : `You finished ${ordinal(myIndex + 1)}`}>
        <button className="btn-gold" onClick={onExit}>
          New auction
        </button>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Panel title="Final standings">
          <ol className="divide-y divide-line">
            {results.map((r, i) => (
              <li key={r.m.id}>
                <button onClick={() => setView(r.m.id)} className={`flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-panel-2 ${view === r.m.id ? 'bg-gold/10' : ''}`}>
                  <span className={`w-6 font-display text-xl font-extrabold italic ${i === 0 ? 'text-gold' : 'text-muted'}`}>{i + 1}</span>
                  <Avatar name={r.m.name} size={34} gold={r.m.id === YOU} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{r.m.id === YOU ? 'You' : r.m.name}</div>
                    <div className="text-xs text-muted">
                      Spent ${r.spent}M · {r.formation.label}
                    </div>
                  </div>
                  <span className="font-display text-2xl font-extrabold">{r.score.total}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="border-t border-line p-5">
            <PracticeNote status={status} />
            <p className="mt-2 text-xs text-muted">Head-to-head squad challenges judged by the community are on the roadmap.</p>
          </div>
        </Panel>
        <Panel title={shown.m.id === YOU ? `Your ${sport.rosterName}` : `${shown.m.name}'s ${sport.rosterName}`} action={<span className="chip">{shown.score.total} pts</span>}>
          <div className="grid gap-5 p-5 md:grid-cols-[1.2fr_1fr]">
            <SquadPitch sport={sport} formation={shown.formation} lineup={shown.lineup} />
            <ScoreBreakdown score={shown.score} />
          </div>
          <ul className="divide-y divide-line border-t border-line">
            {shown.m.squad.map((x) => (
              <AthleteRow key={x.athleteId} a={athleteById(sport, x.athleteId)!} right={<span className="text-right text-xs"><b className="font-display text-sm text-gold">${x.price}M</b><br /><span className="text-muted">value ${athleteValue(athleteById(sport, x.athleteId)!)}M</span></span>} />
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

export function ordinal(n: number) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`
}
