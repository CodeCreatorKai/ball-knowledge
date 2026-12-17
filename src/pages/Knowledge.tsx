import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Avatar, ComingSoon, PageHeader, Panel } from '../components/ui'
import { shuffled } from '../data/questions'
import { useCountdown } from '../hooks/useCountdown'
import { api, errorMessage } from '../services/firebase'
import { useRequiredProfile } from '../services/profile'
import { SportSwitcher, useSport } from '../services/sport'
import { CLUE_POINTS, isCorrectGuess } from '../services/trivia'
import type { GuessQuestion } from '../types'

const ROUNDS = 5
const CLUE_SECONDS = 15

const BOTS = [
  { name: 'Academy Bot', rating: 1000, accuracy: 0.45 },
  { name: 'World Class Bot', rating: 1450, accuracy: 0.65 },
  { name: 'Elite Bot', rating: 1700, accuracy: 0.85 },
]

interface RoundResult {
  answer: string
  you: number
  bot: number
}

const OTHER_CHALLENGES = ['Career-path ordering', 'Which players were teammates?', 'Missing statistics', 'Trophy identification', 'Nationality guessing']

/** Simulated bot answer: better bots are right more often and on earlier clues. */
function botPoints(accuracy: number): number {
  for (let clue = 0; clue < 3; clue++) {
    if (Math.random() < accuracy * (0.55 + clue * 0.25)) return CLUE_POINTS[clue]
  }
  return 0
}

export default function Knowledge() {
  const { profile } = useRequiredProfile()
  const { sport } = useSport()
  const [bot, setBot] = useState(BOTS[0])
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'reveal' | 'done'>('lobby')
  const [questions, setQuestions] = useState<GuessQuestion[]>([])
  const [round, setRound] = useState(0)
  const [clues, setClues] = useState(1)
  const [guess, setGuess] = useState('')
  const [wrong, setWrong] = useState(false)
  const [results, setResults] = useState<RoundResult[]>([])
  const [saveError, setSaveError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const q = questions[round]
  const timeLeft = useCountdown(CLUE_SECONDS, phase === 'playing', `${round}-${clues}`)

  function start() {
    setQuestions(shuffled(sport.trivia, ROUNDS))
    setRound(0)
    setClues(1)
    setResults([])
    setSaveError('')
    setPhase('playing')
  }

  function endRound(points: number) {
    setResults((r) => [...r, { answer: q.answer, you: points, bot: botPoints(bot.accuracy) }])
    setPhase('reveal')
  }

  function nextClueOrEnd() {
    if (clues < 3) setClues(clues + 1)
    else endRound(0)
  }

  // Out of time on this clue: reveal the next one (or lose the round).
  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) nextClueOrEnd()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase])

  useEffect(() => {
    if (phase === 'playing') inputRef.current?.focus()
  }, [phase, round, clues])

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!guess.trim()) return
    if (isCorrectGuess(guess, q)) {
      endRound(CLUE_POINTS[clues - 1])
    } else {
      setWrong(true)
      setTimeout(() => setWrong(false), 400)
      nextClueOrEnd()
    }
    setGuess('')
  }

  function next() {
    if (round + 1 < ROUNDS) {
      setRound(round + 1)
      setClues(1)
      setPhase('playing')
      return
    }
    const you = results.reduce((s, r) => s + r.you, 0)
    const them = results.reduce((s, r) => s + r.bot, 0)
    api
      .recordPractice({ sport: sport.id, mode: 'knowledge', outcome: you > them ? 'W' : you < them ? 'L' : 'D', opponent: bot.name, points: you, detail: `Guess the Player · ${you}–${them}` })
      .catch((e) => setSaveError(errorMessage(e)))
    setPhase('done')
  }

  const youTotal = results.reduce((s, r) => s + r.you, 0)
  const botTotal = results.reduce((s, r) => s + r.bot, 0)

  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${sport.name} · Knowledge Duels`} title={<>Guess the <span className="text-gold">Player</span></>}>
        <div className="flex flex-wrap items-center gap-2">
          {phase === 'lobby' && <SportSwitcher compact />}
          {CLUE_POINTS.map((p, i) => (
            <span key={p} className="chip">
              Clue {i + 1} · {p} pts
            </span>
          ))}
        </div>
      </PageHeader>

      {phase === 'lobby' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Panel title="Head-to-head duel">
            <div className="p-5">
              <p className="text-muted">
                {ROUNDS} rounds. Each round you get up to three clues, from vague to obvious. Guess early for more points. A wrong guess or running out of time
                ({CLUE_SECONDS}s per clue) reveals the next clue.
              </p>
              <p className="eyebrow mt-6 mb-3">Choose your opponent</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {BOTS.map((b) => (
                  <button
                    key={b.name}
                    onClick={() => setBot(b)}
                    className={`rounded-lg border p-4 text-left transition ${bot.name === b.name ? 'border-gold bg-gold/10' : 'border-line bg-panel-2/60 hover:border-gold/50'}`}
                  >
                    <div className="font-display text-lg font-bold uppercase">{b.name}</div>
                    <div className="text-sm text-muted">Rating {b.rating}</div>
                  </button>
                ))}
              </div>
              <button className="btn-gold mt-6 px-8 py-3 text-base" onClick={start}>
                Kick off
              </button>
              <p className="mt-3 text-xs text-muted">Friends not online? Duel an AI bot. Bot duels are practice: they're saved to your history and earn XP, but don't move your ladder.</p>
            </div>
          </Panel>
          <Panel title="More challenges">
            <ul className="divide-y divide-line">
              {OTHER_CHALLENGES.map((c) => (
                <li key={c} className="flex items-center justify-between px-5 py-3 text-sm">
                  {c}
                  <ComingSoon label="Soon" />
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}

      {(phase === 'playing' || phase === 'reveal') && q && (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <section className="panel overflow-hidden">
            <div className="panel-head">
              <span className="title-md">
                Round {round + 1} <span className="text-muted">/ {ROUNDS}</span>
              </span>
              {phase === 'playing' && (
                <span className={`font-display text-2xl font-extrabold tabular-nums ${timeLeft <= 5 ? 'text-loss' : ''}`}>0:{String(timeLeft).padStart(2, '0')}</span>
              )}
            </div>
            <div className="space-y-3 p-5">
              {q.clues.map((c, i) => {
                const shown = phase === 'reveal' || i < clues
                return (
                  <div
                    key={i}
                    className={`flex items-center gap-4 rounded-lg border p-4 transition ${shown ? 'border-line bg-panel-2' : 'border-dashed border-line/70 bg-ink-2/50'}`}
                  >
                    <span className={`font-display text-sm font-extrabold ${shown ? 'text-gold' : 'text-muted'}`}>
                      {CLUE_POINTS[i]}
                    </span>
                    <span className={shown ? 'text-lg' : 'text-muted'}>{shown ? c : `Clue ${i + 1} locked`}</span>
                  </div>
                )
              })}
              {phase === 'playing' ? (
                <form onSubmit={submit} className={`flex gap-2 pt-2 ${wrong ? 'animate-[shake_0.3s]' : ''}`}>
                  <input
                    ref={inputRef}
                    className={`input text-lg ${wrong ? 'border-loss' : ''}`}
                    value={guess}
                    onChange={(e) => setGuess(e.target.value)}
                    placeholder="Who is it?"
                    autoComplete="off"
                  />
                  <button className="btn-gold px-6">Guess</button>
                  <button type="button" className="btn-ghost" onClick={nextClueOrEnd}>
                    {clues < 3 ? 'Next clue' : 'Give up'}
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold/40 bg-gold/10 p-4">
                  <div>
                    <div className="eyebrow">The answer</div>
                    <div className="font-display text-3xl font-extrabold uppercase italic">{results[round]?.answer}</div>
                  </div>
                  <div className="text-right">
                    <div className={`font-display text-3xl font-extrabold ${results[round]?.you ? 'text-win' : 'text-loss'}`}>+{results[round]?.you ?? 0}</div>
                    <div className="text-xs text-muted">{bot.name}: +{results[round]?.bot ?? 0}</div>
                  </div>
                  <button className="btn-gold" onClick={next} autoFocus>
                    {round + 1 < ROUNDS ? 'Next round' : 'Full time'}
                  </button>
                </div>
              )}
            </div>
          </section>
          <Scoreboard you={profile.username} bot={bot.name} youTotal={youTotal} botTotal={botTotal} results={results} />
        </div>
      )}

      {phase === 'done' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="panel p-10 text-center">
            <p className="eyebrow">Full time</p>
            <h2 className={`mt-2 font-display text-7xl font-extrabold uppercase italic ${youTotal > botTotal ? 'text-win' : youTotal < botTotal ? 'text-loss' : 'text-muted'}`}>
              {youTotal > botTotal ? 'Victory' : youTotal < botTotal ? 'Defeat' : 'Draw'}
            </h2>
            <div className="mt-4 font-display text-5xl font-extrabold">
              {youTotal} <span className="text-muted">–</span> {botTotal}
            </div>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-line bg-ink-2 px-4 py-2 text-sm text-muted">
              Practice duel: saved to your history with XP, no ladder change
            </div>
            {saveError && <p className="mt-2 text-sm text-loss">Couldn't save this duel: {saveError}</p>}
            {youTotal >= 400 && <p className="mt-4 font-semibold text-gold">🧠 Trivia Specialist unlocked</p>}
            <div className="mt-6 flex justify-center gap-3">
              <button className="btn-gold" onClick={start}>
                Play again
              </button>
              <button className="btn-ghost" onClick={() => setPhase('lobby')}>
                Change opponent
              </button>
            </div>
          </div>
          <Scoreboard you={profile.username} bot={bot.name} youTotal={youTotal} botTotal={botTotal} results={results} />
        </div>
      )}
    </div>
  )
}

function Scoreboard({ you, bot, youTotal, botTotal, results }: { you: string; bot: string; youTotal: number; botTotal: number; results: RoundResult[] }) {
  return (
    <Panel title="Scoreboard">
      <div className="flex items-center justify-between p-5">
        <div className="flex flex-col items-center gap-1">
          <Avatar name={you} size={44} gold />
          <span className="max-w-20 truncate text-xs">{you}</span>
        </div>
        <div className="font-display text-4xl font-extrabold">
          {youTotal}
          <span className="text-muted"> : </span>
          {botTotal}
        </div>
        <div className="flex flex-col items-center gap-1">
          <Avatar name={bot} size={44} />
          <span className="max-w-20 truncate text-xs">{bot}</span>
        </div>
      </div>
      <ul className="divide-y divide-line border-t border-line">
        {results.map((r, i) => (
          <li key={i} className="flex items-center justify-between px-5 py-2 text-sm">
            <span className={`w-10 font-display font-bold ${r.you > r.bot ? 'text-win' : ''}`}>{r.you}</span>
            <span className="truncate text-xs text-muted">{r.answer}</span>
            <span className={`w-10 text-right font-display font-bold ${r.bot > r.you ? 'text-loss' : ''}`}>{r.bot}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
