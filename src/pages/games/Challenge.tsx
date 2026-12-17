import { useEffect, useMemo, useState } from 'react'
import { AthleteRow, ScoreBreakdown, SquadPitch } from '../../components/Squad'
import { PageHeader, Panel } from '../../components/ui'
import { benchmarkSquad, challengeError } from '../../engine/challenge'
import { evaluateSquad, slotFit, type Lineup } from '../../engine/squad'
import { PracticeNote, usePracticeSave } from '../../hooks/usePractice'
import { SportSwitcher, useSport } from '../../services/sport'
import { athleteValue } from '../../sports'
import type { CareerChallenge, LiveSport } from '../../sports/types'

export default function Challenge() {
  const { sport } = useSport()
  const [picked, setPicked] = useState<string | null>(null)
  const challenge = sport.challenges.find((c) => c.id === picked)
  if (challenge) return <ChallengeBuilder key={sport.id + challenge.id} sport={sport} challenge={challenge} onExit={() => setPicked(null)} />
  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${sport.name}`} title="Career Challenge">
        <SportSwitcher />
      </PageHeader>
      <p className="-mt-2 mb-6 max-w-2xl text-sm text-muted">Build the best {sport.rosterName} you can under a constraint, then see if you beat the AI scout's answer.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sport.challenges.map((c) => (
          <button key={c.id} onClick={() => setPicked(c.id)} className="panel p-5 text-left transition hover:border-gold/60">
            <span className="text-3xl">🎯</span>
            <h2 className="mt-2 font-display text-2xl font-extrabold uppercase italic">{c.title}</h2>
            <p className="mt-1 text-sm text-muted">{c.description}</p>
          </button>
        ))}
      </div>
    </div>
  )
}

function ChallengeBuilder({ sport, challenge, onExit }: { sport: LiveSport; challenge: CareerChallenge; onExit: () => void }) {
  const [formationId, setFormationId] = useState(sport.squad.formations[0].id)
  const formation = sport.squad.formations.find((f) => f.id === formationId)!
  const [lineup, setLineup] = useState<Lineup>(() => formation.slots.map(() => null))
  const [slot, setSlot] = useState<number | null>(0)
  const [search, setSearch] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const bench = useMemo(() => benchmarkSquad(sport, challenge), [sport, challenge])
  const { save, status } = usePracticeSave()

  const error = challengeError(challenge, lineup)
  const score = evaluateSquad(sport, formation, lineup)
  const total = lineup.reduce((t, a) => t + (a ? athleteValue(a) : 0), 0)
  const used = new Set(lineup.filter(Boolean).map((a) => a!.id))
  const slotPos = slot === null ? null : formation.slots[slot]
  const options = sport.athletes
    .filter((a) => (!challenge.eligible || challenge.eligible(a)) && !used.has(a.id) && a.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (slotPos ? slotFit(b, slotPos) - slotFit(a, slotPos) : 0) || b.rating - a.rating)

  function changeFormation(id: string) {
    const f = sport.squad.formations.find((x) => x.id === id)!
    // Keep players, re-seating them into the new slots where they fit best.
    const players = lineup.filter(Boolean)
    const next: Lineup = f.slots.map(() => null)
    f.slots.forEach((s, i) => {
      const k = players.findIndex((a) => a!.positions.includes(s))
      if (k >= 0) next[i] = players.splice(k, 1)[0]
    })
    f.slots.forEach((_, i) => {
      if (!next[i] && players.length) next[i] = players.shift()!
    })
    setFormationId(id)
    setLineup(next)
  }

  function place(id: string) {
    if (slot === null) return
    const a = sport.athletes.find((x) => x.id === id)!
    const next = [...lineup]
    next[slot] = a
    setLineup(next)
    const empty = next.findIndex((x, i) => !x && i > slot)
    setSlot(empty >= 0 ? empty : next.findIndex((x) => !x) >= 0 ? next.findIndex((x) => !x) : null)
    setSearch('')
  }

  const won = bench ? score.total >= bench.score.total : true
  useEffect(() => {
    if (!submitted) return
    save({ sport: sport.id, mode: 'challenge', outcome: bench && score.total === bench.score.total ? 'D' : won ? 'W' : 'L', opponent: 'Scout Bot', points: Math.round(score.total), detail: `${challenge.title} · ${score.total} vs ${bench?.score.total ?? '—'}` })
  }, [submitted, save, sport.id, won, score.total, bench, challenge.title])

  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} Career Challenge`} title={challenge.title}>
        <button className="btn-ghost" onClick={onExit}>
          All challenges
        </button>
      </PageHeader>
      <p className="-mt-2 mb-6 text-sm text-muted">{challenge.description}</p>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <Panel
            title={`Your ${sport.rosterName}`}
            action={
              <select className="input w-auto py-1 text-sm" value={formationId} onChange={(e) => changeFormation(e.target.value)} disabled={submitted}>
                {sport.squad.formations.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            }
          >
            <div className="p-4">
              <SquadPitch sport={sport} formation={formation} lineup={lineup} activeSlot={submitted ? null : slot} onSlot={submitted ? undefined : setSlot} />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-muted">
                  Total BK value: <b className="text-white">${total}M</b>
                </span>
                {!submitted && slot !== null && lineup[slot] && (
                  <button
                    className="text-xs font-semibold text-loss hover:underline"
                    onClick={() => {
                      const next = [...lineup]
                      next[slot] = null
                      setLineup(next)
                    }}
                  >
                    Remove {lineup[slot]!.name}
                  </button>
                )}
              </div>
              {error && lineup.some(Boolean) && <p className="mt-2 text-sm text-gold-soft">⚠ {error}</p>}
              {!submitted ? (
                <button className="btn-gold mt-4 w-full" disabled={!!error} onClick={() => setSubmitted(true)}>
                  Submit squad
                </button>
              ) : null}
            </div>
          </Panel>
          {submitted && bench && (
            <Panel title={won ? (score.total === bench.score.total ? 'Level with the Scout Bot' : 'You beat the Scout Bot!') : 'The Scout Bot wins this one'} action={<span className="chip">{score.total} vs {bench.score.total}</span>}>
              <div className="grid gap-5 p-5 md:grid-cols-2">
                <div>
                  <p className="eyebrow mb-2">You · {score.total}</p>
                  <ScoreBreakdown score={score} />
                </div>
                <div>
                  <p className="eyebrow mb-2">Scout Bot · {bench.score.total}</p>
                  <SquadPitch sport={sport} formation={bench.formation} lineup={bench.lineup} />
                </div>
              </div>
              <div className="border-t border-line p-5">
                <PracticeNote status={status} />
              </div>
            </Panel>
          )}
        </div>
        {!submitted && (
          <Panel title={slotPos ? `Pick a ${sport.positions.find((p) => p.id === slotPos)?.label.toLowerCase()}` : 'Tap a slot'} action={<span className="chip">{options.length} eligible</span>}>
            <div className="p-3">
              <input className="input" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="max-h-[560px] divide-y divide-line overflow-y-auto border-t border-line">
              {options.map((a) => (
                <AthleteRow key={a.id} a={a} disabled={slot === null} onClick={() => place(a.id)} />
              ))}
            </div>
          </Panel>
        )}
      </div>
    </div>
  )
}
