import { useEffect, useMemo, useState } from 'react'
import { PageHeader, Panel, ProgressBar } from '../../components/ui'
import { QUIZ, QUIZ_CATEGORIES, type QuizQuestion } from '../../data/crossSport'
import { quizSpecialization } from '../../engine/specialization'
import { useCountdown } from '../../hooks/useCountdown'
import { PracticeNote, usePracticeSave } from '../../hooks/usePractice'

const ROUNDS = 10
const SECONDS = 15
const BOT_ACCURACY = 0.65

function shuffle<T>(a: T[]): T[] {
  return [...a].map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map(([, x]) => x)
}

export default function CrossSport() {
  const [game, setGame] = useState(0)
  return game === 0 ? <Intro onStart={() => setGame(1)} /> : <Quiz key={game} onAgain={() => setGame(game + 1)} />
}

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <div>
      <PageHeader eyebrow="All sports" title="Cross-Sport Challenge" />
      <Panel>
        <div className="p-6">
          <p className="max-w-xl text-muted">
            {ROUNDS} questions across football, basketball, American football, tennis and random sports. {SECONDS} seconds each. Race the Cross-Sport Bot and find out what kind of sports brain you have.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {QUIZ_CATEGORIES.map((c) => (
              <span key={c.id} className="chip px-3 py-1.5 text-sm">
                {c.icon} {c.label}
              </span>
            ))}
          </div>
          <button className="btn-gold mt-6" onClick={onStart}>
            Start challenge
          </button>
        </div>
      </Panel>
    </div>
  )
}

function Quiz({ onAgain }: { onAgain: () => void }) {
  const questions = useMemo<QuizQuestion[]>(() => {
    // Two from each category, then shuffle.
    const picked = QUIZ_CATEGORIES.flatMap((c) => shuffle(QUIZ.filter((q) => q.category === c.id)).slice(0, 2))
    return shuffle(picked).slice(0, ROUNDS).map((q) => ({ ...q, options: shuffle(q.options) }))
  }, [])
  const botRight = useMemo(() => questions.map(() => Math.random() < BOT_ACCURACY), [questions])
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState<(string | null)[]>([])
  const [chosen, setChosen] = useState<string | null>(null)
  const done = answers.length === questions.length
  const q = questions[Math.min(i, questions.length - 1)]
  const left = useCountdown(SECONDS, !done && chosen === null, `${i}`)
  const { save, status } = usePracticeSave()

  useEffect(() => {
    if (left === 0 && chosen === null && !done) answer(null)
  })

  function answer(opt: string | null) {
    setChosen(opt ?? '__timeout')
    setTimeout(() => {
      setAnswers((a) => [...a, opt])
      setChosen(null)
      setI((n) => n + 1)
    }, 1100)
  }

  const myScore = answers.filter((a, k) => a === questions[k].answer).length
  const botScore = botRight.slice(0, answers.length).filter(Boolean).length
  const byCategory = useMemo(() => {
    const out: Record<string, { right: number; asked: number }> = {}
    answers.forEach((a, k) => {
      const c = questions[k].category
      out[c] ??= { right: 0, asked: 0 }
      out[c].asked++
      if (a === questions[k].answer) out[c].right++
    })
    return out
  }, [answers, questions])
  const spec = quizSpecialization(byCategory)

  useEffect(() => {
    if (!done) return
    save({ sport: 'cross', mode: 'quiz', outcome: myScore > botScore ? 'W' : myScore < botScore ? 'L' : 'D', opponent: 'Cross-Sport Bot', points: myScore * 100, detail: `${myScore}/${ROUNDS} vs bot ${botScore}/${ROUNDS} · ${spec}` })
  }, [done, save, myScore, botScore, spec])

  if (done) {
    return (
      <div>
        <PageHeader eyebrow="Cross-Sport Challenge" title={myScore > botScore ? 'You beat the bot!' : myScore < botScore ? 'The bot wins' : 'A draw'}>
          <button className="btn-gold" onClick={onAgain}>
            Play again
          </button>
        </PageHeader>
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Your specialization">
            <div className="p-6 text-center">
              <div className="font-display text-5xl font-extrabold uppercase italic text-gold">{spec}</div>
              <div className="mt-3 font-display text-2xl">
                {myScore} – {botScore}
              </div>
              <p className="text-sm text-muted">you vs Cross-Sport Bot</p>
              <div className="mt-4">
                <PracticeNote status={status} />
              </div>
            </div>
          </Panel>
          <Panel title="By category">
            <ul className="space-y-3 p-5">
              {QUIZ_CATEGORIES.filter((c) => byCategory[c.id]).map((c) => (
                <li key={c.id}>
                  <div className="flex justify-between text-sm">
                    <span>
                      {c.icon} {c.label}
                    </span>
                    <span className="font-display font-bold">
                      {byCategory[c.id].right}/{byCategory[c.id].asked}
                    </span>
                  </div>
                  <div className="mt-1">
                    <ProgressBar value={byCategory[c.id].right / byCategory[c.id].asked} tone="win" />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    )
  }

  const cat = QUIZ_CATEGORIES.find((c) => c.id === q.category)!
  return (
    <div>
      <PageHeader eyebrow={`Question ${i + 1} of ${questions.length}`} title="Cross-Sport Challenge">
        <div className="font-display text-xl">
          You <b className="text-gold">{myScore}</b> · Bot <b>{botScore}</b>
        </div>
      </PageHeader>
      <Panel>
        <div className="p-6">
          <div className="flex items-center justify-between">
            <span className="chip px-3 py-1 text-sm">
              {cat.icon} {cat.label}
            </span>
            <span className={`font-display text-3xl font-extrabold ${left <= 5 ? 'text-loss' : ''}`}>{left}s</span>
          </div>
          <div className="mt-3">
            <ProgressBar value={left / SECONDS} tone={left <= 5 ? 'loss' : 'gold'} />
          </div>
          <h2 className="mt-6 font-display text-3xl font-extrabold leading-tight">{q.question}</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {q.options.map((o) => {
              const reveal = chosen !== null
              const tone = reveal ? (o === q.answer ? 'border-win bg-win/15 text-win' : o === chosen ? 'border-loss bg-loss/15 text-loss' : 'border-line opacity-60') : 'border-line hover:border-gold/60'
              return (
                <button key={o} disabled={reveal} onClick={() => answer(o)} className={`rounded-lg border px-4 py-3 text-left font-semibold transition ${tone}`}>
                  {o}
                </button>
              )
            })}
          </div>
          {chosen === '__timeout' && <p className="mt-3 text-sm text-loss">Time's up!</p>}
        </div>
      </Panel>
    </div>
  )
}
