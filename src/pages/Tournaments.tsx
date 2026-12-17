import { useState } from 'react'
import { useRequiredProfile } from '../services/profile'
import { ComingSoon, PageHeader, Panel, ProgressBar } from '../components/ui'
import { CLASS_BRACKET, TOURNAMENTS } from '../data/mock'

const ROUND_NAMES = ['Round of 16', 'Quarter-finals', 'Semi-finals', 'Final']

export default function Tournaments() {
  const { profile } = useRequiredProfile()
  const [selected, setSelected] = useState(TOURNAMENTS[0].id)
  const t = TOURNAMENTS.find((x) => x.id === selected)!
  const display = (name: string) => (name === 'You' ? profile.username : name)

  return (
    <div>
      <PageHeader eyebrow="Competitions" title={<>Win <span className="text-gold">Silverware</span></>}>
        <button className="btn-gold" disabled title="Needs online multiplayer">
          + Create tournament
        </button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TOURNAMENTS.map((x) => (
          <button
            key={x.id}
            onClick={() => setSelected(x.id)}
            className={`panel p-4 text-left transition ${selected === x.id ? 'border-gold ring-1 ring-gold' : 'hover:border-gold/50'}`}
          >
            <div className="flex items-center justify-between">
              <span className="eyebrow">{x.format}</span>
              <span className={`chip ${x.status === 'Live' ? 'border-loss/50 text-loss' : x.status === 'Finished' ? '' : 'border-win/40 text-win'}`}>
                {x.status === 'Live' ? '● Live' : x.status}
              </span>
            </div>
            <div className="mt-2 font-display text-xl font-bold uppercase leading-tight">{x.name}</div>
            <div className="mt-1 text-xs text-muted">
              {x.mode} · {x.isPrivate ? 'Private' : 'Community'} · {x.starts}
            </div>
            <div className="mt-3">
              <ProgressBar value={x.entrants / x.capacity} tone="win" />
              <div className="mt-1 text-xs text-muted">
                {x.entrants}/{x.capacity} players
              </div>
            </div>
          </button>
        ))}
      </div>

      <Panel className="mt-6" title={t.name} action={<span className="chip">{t.format}</span>}>
        {t.id === 'class-champ' ? (
          <div className="overflow-x-auto p-5">
            <div className="grid min-w-[820px] grid-cols-4 gap-6">
              {CLASS_BRACKET.map((round, ri) => (
                <div key={ri} className="flex flex-col">
                  <div className="eyebrow mb-3 text-center">{ROUND_NAMES[ri]}</div>
                  <div className="flex flex-1 flex-col justify-around gap-3">
                    {round.map((m, mi) => (
                      <div key={mi} className="overflow-hidden rounded-lg border border-line bg-ink-2/70 text-sm">
                        {(['a', 'b'] as const).map((slot) => {
                          const name = m[slot]
                          const won = m.winner === slot
                          const lost = m.winner !== null && !won
                          const isYou = name === 'You'
                          return (
                            <div
                              key={slot}
                              className={`flex items-center justify-between px-3 py-2 ${slot === 'b' ? 'border-t border-line' : ''} ${isYou ? 'bg-gold/10' : ''}`}
                            >
                              <span className={`truncate ${lost ? 'text-muted line-through decoration-muted/40' : ''} ${isYou ? 'font-bold text-gold' : ''} ${name === 'TBD' ? 'text-muted/60 italic' : ''}`}>
                                {display(name)}
                              </span>
                              {won && <span className="font-display text-xs font-extrabold text-win">W</span>}
                            </div>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-5 text-center text-sm text-muted">
              Each round is a new debate topic. Winner is crowned <span className="font-semibold text-gold">Ball Knowledge Champion</span>.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <ComingSoon label="Brackets coming soon" />
            <p className="max-w-md text-sm text-muted">
              {t.format} brackets, fixtures and sign-ups go live with online multiplayer. The Class Championship shows how a knockout bracket will look.
            </p>
          </div>
        )}
      </Panel>
    </div>
  )
}
