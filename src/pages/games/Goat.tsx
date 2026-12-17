import { doc, onSnapshot, getDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader, Panel } from '../../components/ui'
import { GOAT_MAX_ITEMS, type GoatEntry } from '../../engine/community'
import { api, db, errorMessage } from '../../services/firebase'
import { useRequiredProfile } from '../../services/profile'
import { roomPath } from '../../services/rooms'
import { SportSwitcher, useSport } from '../../services/sport'
import type { GoatList } from '../../sports/types'

interface GoatDoc {
  ballots: number
  ranking: GoatEntry[]
}

export default function Goat() {
  const { sport } = useSport()
  const [listId, setListId] = useState(sport.goatLists[0].id)
  const list = sport.goatLists.find((l) => l.id === listId) ?? sport.goatLists[0]
  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${sport.name} · Community`} title="GOAT Rankings">
        <SportSwitcher />
      </PageHeader>
      <div className="mb-6 flex flex-wrap gap-2">
        {sport.goatLists.map((l) => (
          <button key={l.id} onClick={() => setListId(l.id)} className={`chip px-3 py-1.5 text-sm ${l.id === list.id ? 'border-gold bg-gold/10 text-gold' : ''}`}>
            {l.title}
          </button>
        ))}
      </div>
      <GoatBoard key={list.id} list={list} sportId={sport.id} />
    </div>
  )
}

function GoatBoard({ list, sportId }: { list: GoatList; sportId: string }) {
  const { user } = useRequiredProfile()
  const navigate = useNavigate()
  const [agg, setAgg] = useState<GoatDoc | null | undefined>(undefined)
  const [mine, setMine] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [challenge, setChallenge] = useState<{ challengerId: string; defenderId: string } | null>(null)

  useEffect(() => onSnapshot(doc(db, 'goat', list.id), (s) => setAgg(s.exists() ? (s.data() as GoatDoc) : null), () => setAgg(null)), [list.id])
  useEffect(() => {
    getDoc(doc(db, 'goat', list.id, 'ballots', user.uid))
      .then((s) => s.exists() && setMine(s.data().ranking))
      .catch(() => {})
  }, [list.id, user.uid])

  const label = (id: string) => list.items.find((i) => i.id === id)?.label ?? id
  const unranked = list.items.filter((i) => !mine.includes(i.id))

  function move(i: number, dir: -1 | 1) {
    const j = i + dir
    if (j < 0 || j >= mine.length) return
    const next = [...mine]
    ;[next[i], next[j]] = [next[j], next[i]]
    setMine(next)
  }

  async function submit() {
    setSaving(true)
    setMsg('')
    try {
      await api.submitGoatBallot({ sport: sportId, listId: list.id, ranking: mine })
      setMsg('Ballot saved. The community ranking is updated.')
    } catch (e) {
      setMsg(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function startChallenge() {
    if (!challenge) return
    try {
      const { code } = await api.createRoom({ goat: { sport: sportId, listId: list.id, ...challenge }, ranked: false, side: 'A' })
      navigate(roomPath(code))
    } catch (e) {
      setMsg(errorMessage(e))
    }
  }

  const ranking = agg?.ranking ?? []
  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <Panel title="Community ranking" action={<span className="chip">{agg?.ballots ?? 0} ballots</span>}>
        {agg === undefined ? (
          <p className="p-5 text-sm text-muted">Loading…</p>
        ) : ranking.length === 0 ? (
          <p className="p-5 text-sm text-muted">No ballots yet. Submit yours to set the first ranking.</p>
        ) : (
          <ol className="divide-y divide-line">
            {ranking.map((e, i) => (
              <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                <span className={`w-7 text-right font-display text-xl font-extrabold italic ${i < 3 ? 'text-gold' : 'text-muted'}`}>{i + 1}</span>
                <div className="flex-1">
                  <div className="font-semibold">{e.label}</div>
                  <div className="text-xs text-muted">
                    {e.votes} vote{e.votes === 1 ? '' : 's'} · avg. #{e.avgRank}
                  </div>
                </div>
                <span className="font-display text-lg font-bold">{e.points}</span>
                {i > 0 && (
                  <button className="text-xs font-semibold text-gold hover:underline" onClick={() => setChallenge({ challengerId: e.id, defenderId: ranking[i - 1].id })}>
                    Challenge ↑
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}
        <div className="border-t border-line p-5 text-xs text-muted">Points: #1 on a ballot = {GOAT_MAX_ITEMS}, #10 = 1. Think the community got it wrong? Challenge a ranking and debate it.</div>
        {challenge && (
          <div className="border-t border-gold/40 bg-gold/5 p-5">
            <p className="eyebrow text-gold">Ranking challenge</p>
            <p className="mt-1 font-semibold">
              Should {label(challenge.challengerId)} rank above {label(challenge.defenderId)}?
            </p>
            <p className="mt-1 text-sm text-muted">Opens a debate room. You argue for {label(challenge.challengerId)}; invite someone to defend the current order.</p>
            <div className="mt-3 flex gap-2">
              <button className="btn-gold" onClick={startChallenge}>
                Open debate room
              </button>
              <button className="btn-ghost" onClick={() => setChallenge(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </Panel>
      <Panel title="Your ballot" action={<span className="chip">{mine.length}/{GOAT_MAX_ITEMS}</span>}>
        <div className="p-5">
          {mine.length === 0 && <p className="text-sm text-muted">Tap names below to rank them, best first. Rank at least 3.</p>}
          <ol className="space-y-1.5">
            {mine.map((id, i) => (
              <li key={id} className="flex items-center gap-2 rounded-lg bg-panel-2/60 px-3 py-2">
                <span className="w-6 font-display font-extrabold text-gold">{i + 1}</span>
                <span className="flex-1 font-semibold">{label(id)}</span>
                <button className="px-1 text-muted hover:text-white" onClick={() => move(i, -1)} aria-label="Move up">
                  ▲
                </button>
                <button className="px-1 text-muted hover:text-white" onClick={() => move(i, 1)} aria-label="Move down">
                  ▼
                </button>
                <button className="px-1 text-muted hover:text-loss" onClick={() => setMine(mine.filter((x) => x !== id))} aria-label="Remove">
                  ✕
                </button>
              </li>
            ))}
          </ol>
          {mine.length < GOAT_MAX_ITEMS && (
            <div className="mt-4 flex flex-wrap gap-2">
              {unranked.map((i) => (
                <button key={i.id} className="chip px-3 py-1.5 text-sm hover:border-gold/50 hover:text-white" onClick={() => setMine([...mine, i.id])}>
                  + {i.label}
                </button>
              ))}
            </div>
          )}
          <button className="btn-gold mt-5 w-full" disabled={mine.length < 3 || saving} onClick={submit}>
            {saving ? 'Saving…' : 'Submit ballot'}
          </button>
          {msg && <p className="mt-2 text-sm text-muted">{msg}</p>}
        </div>
      </Panel>
    </div>
  )
}
