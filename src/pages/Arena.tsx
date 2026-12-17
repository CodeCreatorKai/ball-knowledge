import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DebateCard } from '../components/DebateCard'
import { ComingSoon, PageHeader, Panel } from '../components/ui'
import { RUBRIC, STAGES, type Side } from '../services/debate'
import { api, errorMessage } from '../services/firebase'
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, roomPath } from '../services/rooms'
import { SportSwitcher, useSport } from '../services/sport'

const FORMATS = [
  { id: 'ranked', label: 'Ranked 1v1', desc: 'Moves your debate ladder for this sport', ready: true },
  { id: 'unranked', label: 'Unranked 1v1', desc: 'Casual match with a friend', ready: true },
  { id: 'public', label: 'Public Debate', desc: 'Community watches and votes', ready: false },
  { id: 'hotseat', label: 'Hot Seat', desc: 'Defend a hot take against everyone', ready: false },
] as const

export default function Arena() {
  const navigate = useNavigate()
  const [format, setFormat] = useState<'ranked' | 'unranked'>('ranked')
  const { sport } = useSport()
  const DEBATE_TOPICS = sport.debates
  const [picked, setTopicId] = useState(DEBATE_TOPICS[0].id)
  const topicId = DEBATE_TOPICS.some((t) => t.id === picked) ? picked : DEBATE_TOPICS[0].id
  const [side, setSide] = useState<Side>('A')
  const [joinCode, setJoinCode] = useState('')
  const [busy, setBusy] = useState<'' | 'create' | 'debater' | 'judge'>('')
  const [error, setError] = useState('')
  const topic = DEBATE_TOPICS.find((t) => t.id === topicId)!

  async function createRoom() {
    setBusy('create')
    setError('')
    try {
      const { code } = await api.createRoom({ topicId, ranked: format === 'ranked', side })
      navigate(roomPath(code))
    } catch (e) {
      setError(errorMessage(e))
      setBusy('')
    }
  }

  async function join(role: 'debater' | 'judge') {
    setBusy(role)
    setError('')
    try {
      const { code } = await api.joinRoom({ code: joinCode, role })
      navigate(roomPath(code))
    } catch (e) {
      setError(errorMessage(e))
      setBusy('')
    }
  }

  const cleanCode = (v: string) =>
    v
      .toUpperCase()
      .split('')
      .filter((c) => ROOM_CODE_ALPHABET.includes(c))
      .join('')
      .slice(0, ROOM_CODE_LENGTH)

  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${sport.name} · Debate Arena`} title={<>Say it. <span className="text-gold">Prove it.</span></>}>
        <div className="flex flex-wrap items-center gap-2">
          <SportSwitcher compact />
          {STAGES.map((s) => (
            <span key={s.id} className="chip">
              {s.label} · {s.seconds}s
            </span>
          ))}
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel title="1 · Choose a format">
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  disabled={!f.ready}
                  onClick={() => f.ready && setFormat(f.id as 'ranked' | 'unranked')}
                  className={`rounded-lg border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    format === f.id ? 'border-gold bg-gold/10' : 'border-line bg-panel-2/60 enabled:hover:border-gold/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-bold uppercase">{f.label}</span>
                    {!f.ready && <ComingSoon />}
                  </div>
                  <p className="mt-1 text-sm text-muted">{f.desc}</p>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="2 · Pick a topic">
            <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
              {DEBATE_TOPICS.map((t) => (
                <DebateCard key={t.id} topic={t} selected={t.id === topicId} onPick={() => setTopicId(t.id)} />
              ))}
            </div>
          </Panel>

          <Panel title="3 · Pick your side">
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {(['A', 'B'] as Side[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setSide(s)}
                  className={`rounded-xl border-2 p-4 text-left transition ${
                    side === s
                      ? s === 'A'
                        ? 'border-sky-400 bg-sky-500/10 text-sky-200'
                        : 'border-rose-400 bg-rose-500/10 text-rose-200'
                      : 'border-line bg-panel-2/60 hover:border-gold/40'
                  }`}
                >
                  <div className="eyebrow">Side {s} {s === 'A' && '· opens'}</div>
                  <div className="mt-1 font-display text-xl font-extrabold uppercase">{s === 'A' ? topic.sideA : topic.sideB}</div>
                </button>
              ))}
            </div>
          </Panel>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Panel title="Private room">
            <div className="space-y-4 p-5">
              <p className="text-sm text-muted">Creates an invite-only room. Share the code with a friend to debate, and with others to judge.</p>
              <button className="btn-gold w-full py-3" onClick={createRoom} disabled={!!busy}>
                {busy === 'create' ? 'Creating…' : `Create ${format} room`}
              </button>
              <div className="border-t border-line pt-4">
                <label htmlFor="join" className="mb-1.5 block text-sm font-semibold">
                  Join with a room code
                </label>
                <input
                  id="join"
                  className="input font-display text-xl tracking-[0.3em] uppercase"
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(cleanCode(e.target.value))
                    setError('')
                  }}
                  placeholder="ABC234"
                  autoComplete="off"
                />
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button className="btn-ghost" disabled={joinCode.length !== ROOM_CODE_LENGTH || !!busy} onClick={() => join('debater')}>
                    {busy === 'debater' ? '…' : 'Debate'}
                  </button>
                  <button className="btn-ghost" disabled={joinCode.length !== ROOM_CODE_LENGTH || !!busy} onClick={() => join('judge')}>
                    {busy === 'judge' ? '…' : 'Judge'}
                  </button>
                </div>
              </div>
              {error && <p className="rounded-md border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">{error}</p>}
            </div>
          </Panel>

          <Panel title="Judging rubric">
            <ul className="space-y-2 p-5">
              {RUBRIC.map((r) => (
                <li key={r.id} className="flex items-center justify-between text-sm">
                  <span>{r.label}</span>
                  <span className="font-display font-bold text-gold">{Math.round(r.weight * 100)}%</span>
                </li>
              ))}
              <li className="pt-2 text-xs text-muted">Judges score the argument, not whether they agree. Debaters can't judge their own match.</li>
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
