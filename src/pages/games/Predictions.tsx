import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { PageHeader, Panel } from '../../components/ui'
import { isLocked, scorePick, type PredictionPick } from '../../engine/community'
import { api, db, errorMessage } from '../../services/firebase'
import { useRequiredProfile } from '../../services/profile'
import { SportSwitcher, useSport } from '../../services/sport'
import type { PredictionEvent } from '../../sports/types'

export default function Predictions() {
  const { sport } = useSport()
  const futures = sport.predictions.filter((e) => e.kind === 'future')
  const matches = sport.predictions.filter((e) => e.kind === 'match')
  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${sport.name} · Community`} title="Prediction League">
        <SportSwitcher />
      </PageHeader>
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="panel p-4 text-sm">
          <p className="eyebrow mb-1 text-gold">Scoring</p>
          {sport.id === 'football' ? 'Exact score 5 · right result and goal difference 3 · right result 2' : 'Right winner 3'} · season futures 10
        </div>
        <div className="panel p-4 text-sm">
          <p className="eyebrow mb-1 text-gold">Locks</p>
          Picks lock at the time shown and the server refuses late picks. You can change a pick until then.
        </div>
        <div className="panel p-4 text-sm">
          <p className="eyebrow mb-1 text-gold">Private leagues</p>
          Leagues with friends and settlement from a live results feed are next. Events marked <b>Demo</b> are made up for testing.
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Season futures">
          <div className="divide-y divide-line">
            {futures.map((e) => (
              <EventCard key={e.id} sportId={sport.id} e={e} />
            ))}
          </div>
        </Panel>
        <Panel title="Matches">
          <div className="divide-y divide-line">
            {matches.map((e) => (
              <EventCard key={e.id} sportId={sport.id} e={e} />
            ))}
          </div>
        </Panel>
      </div>
    </div>
  )
}

function EventCard({ e, sportId }: { e: PredictionEvent; sportId: string }) {
  const { user } = useRequiredProfile()
  const [counts, setCounts] = useState<{ total: number; counts: Record<string, number> } | null>(null)
  const [mine, setMine] = useState<PredictionPick | null>(null)
  const [winner, setWinner] = useState('')
  const [score, setScore] = useState<[string, string]>(['', ''])
  const [msg, setMsg] = useState('')
  const locked = isLocked(e)
  const options = e.kind === 'match' && e.withScore ? [e.options[0], 'Draw', e.options[1]] : e.options

  useEffect(() => onSnapshot(doc(db, 'predictions', e.id), (s) => setCounts(s.exists() ? (s.data() as { total: number; counts: Record<string, number> }) : null), () => {}), [e.id])
  useEffect(() => {
    getDoc(doc(db, 'predictions', e.id, 'picks', user.uid))
      .then((s) => {
        if (!s.exists()) return
        const p = s.data() as PredictionPick
        setMine(p)
        setWinner(p.winner)
        if (p.score) setScore([String(p.score[0]), String(p.score[1])])
      })
      .catch(() => {})
  }, [e.id, user.uid])

  // A score implies the result, so typing one picks the winner for you.
  function setGoals(i: 0 | 1, v: string) {
    const next: [string, string] = [...score] as [string, string]
    next[i] = v.replace(/\D/g, '').slice(0, 2)
    setScore(next)
    if (next[0] !== '' && next[1] !== '') {
      const [h, a] = next.map(Number)
      setWinner(h > a ? e.options[0] : h < a ? e.options[1] : 'Draw')
    }
  }

  async function submit() {
    setMsg('')
    const pick: PredictionPick = e.withScore ? { winner, score: [Number(score[0]), Number(score[1])] } : { winner }
    try {
      await api.submitPrediction({ sport: sportId, eventId: e.id, pick })
      setMine(pick)
      setMsg('Saved')
    } catch (err) {
      setMsg(errorMessage(err))
    }
  }

  const sampleScore = e.result ? scorePick(e, e.result as PredictionPick) : null
  return (
    <div className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg font-bold uppercase">{e.title}</h3>
        <span className={`chip ${locked ? '' : 'border-win/40 text-win'}`}>{e.result ? 'Settled' : locked ? 'Locked' : `Locks ${new Date(e.lockAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`}</span>
      </div>
      {e.demo && <p className="mt-0.5 text-xs text-gold-soft">Demo event</p>}
      {e.result ? (
        <p className="mt-2 text-sm">
          Result: <b>{e.result.winner}</b> {e.result.score && `${e.result.score[0]}–${e.result.score[1]}`}
          <span className="text-muted"> · a perfect pick scored {sampleScore} points</span>
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            {options.map((o) => {
              const n = counts?.counts?.[o] ?? 0
              const pct = counts?.total ? Math.round((n / counts.total) * 100) : 0
              return (
                <button key={o} disabled={locked} onClick={() => setWinner(o)} className={`relative overflow-hidden rounded-lg border px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed ${winner === o ? 'border-gold text-gold' : 'border-line hover:border-gold/50'}`}>
                  <span className="absolute inset-y-0 left-0 bg-gold/10" style={{ width: `${pct}%` }} />
                  <span className="relative">
                    {o} <span className="text-xs text-muted">{pct}%</span>
                  </span>
                </button>
              )
            })}
          </div>
          {e.withScore && (
            <div className="mt-3 flex items-center gap-2 text-sm">
              <span className="text-muted">Score</span>
              <input className="input w-14 text-center" disabled={locked} value={score[0]} onChange={(ev) => setGoals(0, ev.target.value)} aria-label={`${e.options[0]} goals`} />
              <span>–</span>
              <input className="input w-14 text-center" disabled={locked} value={score[1]} onChange={(ev) => setGoals(1, ev.target.value)} aria-label={`${e.options[1]} goals`} />
            </div>
          )}
          {!locked && (
            <div className="mt-3 flex items-center gap-3">
              <button className="btn-gold" disabled={!winner || (e.withScore && (score[0] === '' || score[1] === ''))} onClick={submit}>
                {mine ? 'Update pick' : 'Lock in pick'}
              </button>
              <span className="text-xs text-muted">{counts?.total ?? 0} picks</span>
              {msg && <span className="text-xs text-muted">{msg}</span>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
