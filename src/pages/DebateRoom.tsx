import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Avatar, Delta, Panel } from '../components/ui'
import { findTopic } from '../sports'
import { useNow, useRoom } from '../hooks/useRoom'
import { emptyScores, RUBRIC, STAGES, type JudgeCard, type RubricId, type Side, type StageId, type Verdict } from '../services/debate'
import { api, errorMessage } from '../services/firebase'
import { useRequiredProfile } from '../services/profile'
import { argumentId, MAX_ARGUMENT_CHARS, roomPath, TURN_GRACE_MS, turnDeadlineMs, TURNS, type ArgumentDoc, type RoomDoc } from '../services/rooms'

const stageOf = (id: StageId) => STAGES.find((s) => s.id === id)!
const SIDE_STYLE: Record<Side, string> = {
  A: 'border-sky-500/40 bg-sky-500/10 text-sky-200',
  B: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
}

type Role = 'A' | 'B' | 'judge' | 'visitor'

export default function DebateRoom() {
  const { code = '' } = useParams()
  const { user } = useRequiredProfile()
  const { room, args } = useRoom(code)

  if (room === undefined) return <div className="panel p-10 text-center text-muted">Loading room {code}…</div>
  const topic = room ? { ...room.topic, category: `${room.sport === 'basketball' ? '🏀' : '⚽'} ${findTopic(room.topicId)?.topic.category ?? 'GOAT challenge'}` } : undefined
  if (!room || !topic) {
    return (
      <Panel title="Room not found">
        <div className="p-6">
          <p className="text-muted">There's no room with the code {code}. Check the code and try again.</p>
          <Link to="/arena" className="btn-gold mt-4">
            Back to the Arena
          </Link>
        </div>
      </Panel>
    )
  }

  const role: Role = room.players.A?.uid === user.uid ? 'A' : room.players.B?.uid === user.uid ? 'B' : room.judgeUids.includes(user.uid) ? 'judge' : 'visitor'
  const sideLabel = (s: Side) => (s === 'A' ? topic.sideA : topic.sideB)
  const nameFor = (s: Side) => room.players[s]?.username ?? 'Waiting…'
  const isHost = room.hostUid === user.uid
  const current = TURNS[room.turnIndex]

  return (
    <div className="space-y-6">
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${room.ranked ? 'border-gold/60 text-gold' : ''}`}>{room.ranked ? '★ Ranked' : 'Unranked'}</span>
            <span className="chip">Private room</span>
            <span className="chip">
              {room.judgeUids.length} judge{room.judgeUids.length === 1 ? '' : 's'}
            </span>
            {role === 'judge' && <span className="chip border-gold/40 text-gold-soft">You're judging</span>}
          </div>
          <span className="font-display text-sm font-bold tracking-[0.3em] text-muted">ROOM {room.code}</span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 p-5">
          <DebaterTag name={nameFor('A')} side="A" label={topic.sideA} active={room.status === 'debating' && current.side === 'A'} you={role === 'A'} />
          <div className="font-display text-3xl font-extrabold italic text-gold">VS</div>
          <DebaterTag name={nameFor('B')} side="B" label={topic.sideB} active={room.status === 'debating' && current.side === 'B'} you={role === 'B'} align="right" />
        </div>
        <div className="border-t border-line px-5 py-4 text-center">
          <p className="eyebrow mb-1">{topic.category}</p>
          <h1 className="font-display text-2xl font-extrabold uppercase italic sm:text-3xl">{topic.title}</h1>
        </div>
        <StageTracker turn={room.status === 'waiting' ? -1 : room.status === 'debating' ? room.turnIndex : TURNS.length} />
      </section>

      {role === 'visitor' && <JoinPanel room={room} />}
      {role !== 'visitor' && room.status === 'waiting' && <WaitingPanel room={room} isHost={isHost} />}
      {role !== 'visitor' && room.status === 'debating' && (
        <DebatingView room={room} args={args} role={role} nameFor={nameFor} sideLabel={sideLabel} />
      )}
      {role !== 'visitor' && room.status === 'judging' && (
        <JudgingView key={user.uid} room={room} args={args} role={role} isHost={isHost} sideLabel={sideLabel} />
      )}
      {room.status === 'finished' && room.verdict && (
        <ResultView room={room} verdict={room.verdict} role={role} isHost={isHost} nameFor={nameFor} sideLabel={sideLabel} args={args} />
      )}
    </div>
  )
}

// ---------------------------------------------------------------- phases

function JoinPanel({ room }: { room: RoomDoc }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const canDebate = room.status === 'waiting' && (!room.players.A || !room.players.B)
  async function join(role: 'debater' | 'judge') {
    setBusy(true)
    setError('')
    try {
      await api.joinRoom({ code: room.code, role })
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  if (room.status === 'finished') return null
  return (
    <div className="panel flex flex-col items-center gap-4 p-10 text-center">
      <p className="eyebrow text-gold">You've been invited</p>
      <h2 className="title-xl">{canDebate ? 'Take the open spot' : 'Judge this debate'}</h2>
      <p className="max-w-md text-muted">
        {canDebate
          ? `You'll argue "${room.players.A ? 'Side B' : 'Side A'}" against ${(room.players.A ?? room.players.B)?.username}.`
          : 'Score both debaters on evidence, knowledge, reasoning and rebuttals. Their names are hidden while you judge.'}
      </p>
      <div className="flex gap-3">
        {canDebate && (
          <button className="btn-gold px-8 py-3" disabled={busy} onClick={() => join('debater')}>
            Join as debater
          </button>
        )}
        <button className={canDebate ? 'btn-ghost px-8 py-3' : 'btn-gold px-8 py-3'} disabled={busy} onClick={() => join('judge')}>
          Join as judge
        </button>
      </div>
      {error && <p className="text-sm text-loss">{error}</p>}
    </div>
  )
}

function WaitingPanel({ room, isHost }: { room: RoomDoc; isHost: boolean }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const ready = !!room.players.A && !!room.players.B
  const link = `${location.origin}${roomPath(room.code)}`

  async function start() {
    setBusy(true)
    setError('')
    try {
      await api.startDebate({ code: room.code })
    } catch (e) {
      setError(errorMessage(e))
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="panel flex flex-col items-center gap-3 p-8 text-center">
        <p className="eyebrow">Room code</p>
        <div className="font-display text-6xl font-extrabold tracking-[0.25em] text-gold">{room.code}</div>
        <p className="text-sm text-muted">Send this to your opponent and to anyone who'll judge.</p>
        <button
          className="btn-ghost"
          onClick={async () => {
            await navigator.clipboard?.writeText(link)
            setCopied(true)
          }}
        >
          {copied ? '✓ Link copied' : 'Copy invite link'}
        </button>
      </div>
      <div className="panel flex flex-col justify-center gap-4 p-8">
        <Checklist ok={ready} label={ready ? 'Both debaters are in' : 'Waiting for an opponent to join'} />
        <Checklist ok={room.judgeUids.length > 0} label={room.judgeUids.length ? `${room.judgeUids.length} judge(s) joined` : 'No judges yet (they can join until judging ends)'} />
        {isHost ? (
          <button className="btn-gold py-3" disabled={!ready || busy} onClick={start}>
            {busy ? 'Starting…' : 'Kick off the debate'}
          </button>
        ) : (
          <p className="text-sm text-muted">The host starts the debate once both debaters are in.</p>
        )}
        {error && <p className="text-sm text-loss">{error}</p>}
      </div>
    </div>
  )
}

function DebatingView({
  room,
  args,
  role,
  nameFor,
  sideLabel,
}: {
  room: RoomDoc
  args: ArgumentDoc[]
  role: Role
  nameFor: (s: Side) => string
  sideLabel: (s: Side) => string
}) {
  const now = useNow()
  const current = TURNS[room.turnIndex]
  const stage = stageOf(current.stage)
  const deadline = turnDeadlineMs(room) ?? now
  const left = Math.max(0, Math.ceil((deadline - now) / 1000))
  const overdue = now > deadline + TURN_GRACE_MS
  const myTurn = role === current.side
  const label = (s: Side) => (role === 'judge' ? `Debater ${s === 'A' ? 1 : 2}` : nameFor(s))

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      {myTurn ? (
        <Writer key={room.turnIndex} room={room} left={left} stageLabel={stage.label} total={stage.seconds} sideLabel={sideLabel(current.side)} />
      ) : (
        <Panel title={`${stage.label} — ${label(current.side)}`} action={<Clock left={left} total={stage.seconds} />}>
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-2.5 w-2.5 animate-bounce rounded-full bg-gold" style={{ animationDelay: `${i * 150}ms` }} />
              ))}
            </div>
            <p className="text-muted">
              {label(current.side)} is writing their {stage.label.toLowerCase()} for <strong className="text-white">{sideLabel(current.side)}</strong>.
            </p>
            {overdue && <SkipButton code={room.code} />}
          </div>
        </Panel>
      )}
      <Panel title="Transcript">
        <Transcript args={args} label={label} />
      </Panel>
    </div>
  )
}

function Writer({ room, left, stageLabel, total, sideLabel }: { room: RoomDoc; left: number; stageLabel: string; total: number; sideLabel: string }) {
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const draftRef = useRef(draft)
  draftRef.current = draft
  const sent = useRef(false)
  const stage = TURNS[room.turnIndex].stage

  async function submit() {
    if (sent.current) return
    sent.current = true
    setBusy(true)
    setError('')
    try {
      await api.submitArgument({ code: room.code, text: draftRef.current, turnIndex: room.turnIndex })
    } catch (e) {
      sent.current = false
      setError(errorMessage(e))
      setBusy(false)
    }
  }

  // Clock ran out: send whatever has been written.
  useEffect(() => {
    if (left === 0) void submit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left])

  return (
    <Panel title={`${stageLabel} — your turn`} action={<Clock left={left} total={total} />}>
      <div className="p-5">
        <div className={`mb-3 inline-block rounded-md border px-2.5 py-1 text-sm font-semibold ${SIDE_STYLE[TURNS[room.turnIndex].side]}`}>Arguing: {sideLabel}</div>
        <textarea
          className="input min-h-56 resize-y text-base leading-relaxed"
          value={draft}
          maxLength={MAX_ARGUMENT_CHARS}
          disabled={busy}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            stage === 'opening'
              ? 'Make your case. Use stats, trophies and big-game moments.'
              : stage === 'rebuttal'
                ? "Pick apart your opponent's opening. Which claim is weakest?"
                : 'Sum it up. Why should the judges give you this one?'
          }
          autoFocus
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs text-muted">
            {draft.length}/{MAX_ARGUMENT_CHARS} · sends automatically when the clock hits 0
          </span>
          <button className="btn-gold" onClick={submit} disabled={busy}>
            {busy ? 'Sending…' : `Submit ${stageLabel.toLowerCase()}`}
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-loss">{error}</p>}
      </div>
    </Panel>
  )
}

function SkipButton({ code }: { code: string }) {
  const [error, setError] = useState('')
  return (
    <div>
      <p className="mb-2 text-sm text-loss">They've run out of time.</p>
      <button
        className="btn-ghost"
        onClick={() => api.skipTurn({ code }).catch((e) => setError(errorMessage(e)))}
      >
        Skip their turn
      </button>
      {error && <p className="mt-2 text-xs text-loss">{error}</p>}
    </div>
  )
}

function JudgingView({ room, args, role, isHost, sideLabel }: { room: RoomDoc; args: ArgumentDoc[]; role: Role; isHost: boolean; sideLabel: (s: Side) => string }) {
  const [card, setCard] = useState<JudgeCard>({ A: emptyScores(), B: emptyScores() })
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const setScore = (s: Side, id: RubricId, value: number) => setCard((c) => ({ ...c, [s]: { ...c[s], [id]: value } }))
  const anon = (s: Side) => `Debater ${s === 'A' ? 1 : 2}`

  async function sendCard() {
    setBusy(true)
    setError('')
    try {
      await api.submitCard({ code: room.code, A: card.A, B: card.B })
      setSubmitted(true)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  async function reveal() {
    setBusy(true)
    setError('')
    try {
      await api.finalizeRoom({ code: room.code })
    } catch (e) {
      setError(errorMessage(e))
      setBusy(false)
    }
  }

  const status = (
    <div className="panel flex flex-col items-center gap-4 p-8 text-center">
      <p className="eyebrow text-gold">Judging</p>
      <h2 className="title-xl">
        {room.cardCount} card{room.cardCount === 1 ? '' : 's'} in
      </h2>
      <p className="max-w-md text-muted">
        {room.judgeUids.length === 0
          ? `No judges yet. Share code ${room.code} so someone can join as a judge.`
          : `${room.judgeUids.length} judge${room.judgeUids.length === 1 ? '' : 's'} in the room. Scorecards stay secret until the result.`}
      </p>
      {isHost && (
        <button className="btn-gold px-8 py-3" disabled={room.cardCount === 0 || busy} onClick={reveal}>
          {busy ? 'Calculating…' : 'Close judging & reveal result'}
        </button>
      )}
      {!isHost && role !== 'judge' && <p className="text-xs text-muted">The host reveals the result once the judges are done.</p>}
      {error && <p className="text-sm text-loss">{error}</p>}
    </div>
  )

  if (role !== 'judge' || submitted) return status

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
      <Panel title="Arguments">
        <Transcript args={args} label={anon} />
      </Panel>
      <div className="space-y-6">
        {(['A', 'B'] as Side[]).map((s) => (
          <Panel key={s} title={`${anon(s)} · ${sideLabel(s)}`}>
            <div className="space-y-4 p-5">
              {RUBRIC.map((r) => (
                <label key={r.id} className="block">
                  <div className="mb-1 flex justify-between text-sm">
                    <span>
                      {r.label} <span className="text-muted">({Math.round(r.weight * 100)}%)</span>
                    </span>
                    <span className="font-display text-lg font-bold text-gold">{card[s][r.id]}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={card[s][r.id]}
                    onChange={(e) => setScore(s, r.id, Number(e.target.value))}
                    className="w-full accent-[#D5A640]"
                    aria-label={`${anon(s)} ${r.label}`}
                  />
                </label>
              ))}
            </div>
          </Panel>
        ))}
        <button className="btn-gold w-full py-3" disabled={busy} onClick={sendCard}>
          {busy ? 'Submitting…' : 'Submit scorecard'}
        </button>
        {error && <p className="text-sm text-loss">{error}</p>}
      </div>
    </div>
  )
}

function ResultView({
  room,
  verdict,
  role,
  isHost,
  nameFor,
  sideLabel,
  args,
}: {
  room: RoomDoc
  verdict: Verdict
  role: Role
  isHost: boolean
  nameFor: (s: Side) => string
  sideLabel: (s: Side) => string
  args: ArgumentDoc[]
}) {
  const navigate = useNavigate()
  const [reported, setReported] = useState(false)
  const [busy, setBusy] = useState(false)
  const isDebater = role === 'A' || role === 'B'
  const youWon = verdict.winner === role
  const headline = verdict.winner === 'draw' ? 'Honours even' : !isDebater ? `${nameFor(verdict.winner)} wins` : youWon ? 'Victory' : 'Defeat'
  const tone = verdict.winner === 'draw' || !isDebater ? 'text-gold' : youWon ? 'text-win' : 'text-loss'
  const myDelta = role === 'A' ? room.result?.deltaA : role === 'B' ? room.result?.deltaB : undefined

  async function rematch() {
    setBusy(true)
    try {
      const side = role === 'B' ? 'B' : 'A'
      const [kind, listId, challengerId, defenderId] = room.topicId.split(':')
      const { code } = await api.createRoom(
        kind === 'goat' ? { goat: { sport: room.sport, listId, challengerId, defenderId }, ranked: room.ranked, side } : { topicId: room.topicId, ranked: room.ranked, side },
      )
      navigate(roomPath(code))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel relative overflow-hidden p-8 text-center">
          <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,rgb(213_166_64/0.2),transparent_70%)]" />
          <div className="relative">
            <p className="eyebrow">
              Full time · {room.cardCount} judge{room.cardCount === 1 ? '' : 's'}
            </p>
            <h2 className={`mt-2 font-display text-6xl font-extrabold uppercase italic sm:text-7xl ${tone}`}>{headline}</h2>
            <p className="mt-2 text-muted">
              {verdict.winner === 'draw' ? 'Too close to call.' : `${nameFor(verdict.winner)} wins arguing "${sideLabel(verdict.winner)}"`}
            </p>
            <div className="mt-6 flex items-center justify-center gap-6 font-display">
              <ScoreBlock score={verdict.scoreA} name={nameFor('A')} delta={room.ranked ? room.result?.deltaA : undefined} />
              <div className="text-2xl text-muted">—</div>
              <ScoreBlock score={verdict.scoreB} name={nameFor('B')} delta={room.ranked ? room.result?.deltaB : undefined} />
            </div>
            <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-line bg-ink-2 px-4 py-2 text-sm text-muted">
              {!room.ranked ? 'Unranked: no rating change' : myDelta !== undefined ? <>Your Debate rating <Delta value={myDelta} /></> : 'Ranked result, verified by the server'}
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {isDebater && (
                <button className="btn-gold" onClick={rematch} disabled={busy}>
                  {busy ? 'Creating…' : isHost ? 'Rematch' : 'Start a rematch room'}
                </button>
              )}
              <Link to="/arena" className="btn-ghost">
                Back to Arena
              </Link>
            </div>
            <button className="mt-4 text-xs text-muted underline-offset-2 hover:text-loss hover:underline disabled:no-underline" disabled={reported} onClick={() => setReported(true)}>
              {reported ? 'Reported. A moderator will review this match.' : 'Report this match'}
            </button>
          </div>
        </div>

        <Panel title="Result breakdown">
          <div className="space-y-5 p-5">
            {RUBRIC.map((r) => {
              const { A, B } = verdict.breakdown[r.id]
              const total = A + B || 1
              return (
                <div key={r.id}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-display font-bold text-sky-300">{A}</span>
                    <span className="text-muted">
                      {r.label} · {Math.round(r.weight * 100)}%
                    </span>
                    <span className="font-display font-bold text-rose-300">{B}</span>
                  </div>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-ink-2">
                    <div className="bg-sky-400" style={{ width: `${(A / total) * 100}%` }} />
                    <div className="bg-rose-400" style={{ width: `${(B / total) * 100}%` }} />
                  </div>
                </div>
              )
            })}
            <p className="border-t border-line pt-4 text-xs text-muted">Weighted score out of 100, averaged across judges. A gap under 1 point is a draw.</p>
          </div>
        </Panel>
      </div>
      <Panel title="Debate replay">
        <Transcript args={args} label={nameFor} />
      </Panel>
    </div>
  )
}

// ---------------------------------------------------------------- pieces

function ScoreBlock({ score, name, delta }: { score: number; name: string; delta?: number }) {
  return (
    <div>
      <div className="text-5xl font-extrabold">{score}</div>
      <div className="text-sm text-muted">{name}</div>
      {delta !== undefined && <Delta value={delta} />}
    </div>
  )
}

function Checklist({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${ok ? 'bg-win text-ink' : 'bg-panel-2 text-muted ring-1 ring-line'}`}>{ok ? '✓' : '…'}</span>
      <span className={ok ? '' : 'text-muted'}>{label}</span>
    </div>
  )
}

function DebaterTag({ name, side, label, active, you, align = 'left' }: { name: string; side: Side; label: string; active: boolean; you: boolean; align?: 'left' | 'right' }) {
  return (
    <div className={`flex items-center gap-3 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
      <div className={`rounded-xl transition ${active ? 'ring-2 ring-gold ring-offset-2 ring-offset-panel' : ''}`}>
        {name === 'Waiting…' ? (
          <span className="flex h-[52px] w-[52px] items-center justify-center rounded-lg border-2 border-dashed border-line font-display text-xl text-muted">?</span>
        ) : (
          <Avatar name={name} size={52} gold={you} />
        )}
      </div>
      <div className="min-w-0">
        <div className="truncate font-display text-xl font-extrabold uppercase">
          {name}
          {you && <span className="ml-2 text-xs text-gold">YOU</span>}
        </div>
        <div className={`mt-1 inline-block max-w-full truncate rounded border px-2 py-0.5 text-xs font-semibold ${SIDE_STYLE[side]}`}>{label}</div>
      </div>
    </div>
  )
}

function StageTracker({ turn }: { turn: number }) {
  return (
    <ol className="grid grid-cols-4 border-t border-line text-center">
      {[...STAGES.map((s) => s.label), 'Judging'].map((label, i) => {
        const startTurn = i * 2
        const done = turn >= startTurn + 2
        const active = turn >= startTurn && turn < startTurn + 2
        return (
          <li
            key={label}
            className={`px-2 py-2.5 font-display text-[11px] font-bold uppercase tracking-widest sm:text-xs ${active ? 'bg-gold/15 text-gold' : done ? 'text-win' : 'text-muted'} ${
              i > 0 ? 'border-l border-line' : ''
            }`}
          >
            {done ? '✓ ' : ''}
            {label}
          </li>
        )
      })}
    </ol>
  )
}

function Clock({ left, total }: { left: number; total: number }) {
  const urgent = left <= 10
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ink-2">
        <div className={`h-full ${urgent ? 'bg-loss' : 'bg-gold'} transition-[width] duration-500 ease-linear`} style={{ width: `${(left / total) * 100}%` }} />
      </div>
      <span className={`w-14 text-right font-display text-2xl font-extrabold tabular-nums ${urgent ? 'animate-pulse text-loss' : 'text-white'}`}>
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </span>
    </div>
  )
}

function Transcript({ args, label }: { args: ArgumentDoc[]; label: (s: Side) => string }) {
  const byId = new Map(args.map((a) => [argumentId(a.stage, a.side), a]))
  const entries = TURNS.map((t) => byId.get(argumentId(t.stage, t.side))).filter((a): a is ArgumentDoc => !!a)
  if (entries.length === 0) return <p className="p-5 text-sm text-muted">Nothing submitted yet.</p>
  return (
    <ul className="max-h-[560px] space-y-3 overflow-y-auto p-5">
      {entries.map((a) => (
        <li key={argumentId(a.stage, a.side)} className={`rounded-lg border p-3 ${a.side === 'A' ? 'border-sky-500/25 bg-sky-500/5' : 'border-rose-500/25 bg-rose-500/5'}`}>
          <div className="mb-1 flex justify-between text-xs">
            <span className="font-bold">{label(a.side)}</span>
            <span className="eyebrow">{stageOf(a.stage).label}</span>
          </div>
          <p className={`whitespace-pre-wrap text-sm leading-relaxed ${a.late ? 'italic text-muted' : 'text-white/90'}`}>{a.text}</p>
        </li>
      ))}
    </ul>
  )
}
