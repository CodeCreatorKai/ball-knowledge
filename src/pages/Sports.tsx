import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/ui'
import { sportRating } from '../engine/ladders'
import { useRequiredProfile } from '../services/profile'
import { useSport } from '../services/sport'
import { SPORTS } from '../sports'
import type { LiveSportId } from '../sports/types'

export default function Sports() {
  const { sport, setSport } = useSport()
  const { profile } = useRequiredProfile()
  const navigate = useNavigate()
  return (
    <div>
      <PageHeader eyebrow="One platform, every sport" title="Sports" />
      <p className="-mt-2 mb-6 max-w-2xl text-sm text-muted">
        Every sport runs on the same engine: auctions, drafts, debates, trivia, GOAT rankings and predictions. Each sport and mode keeps its own ladder.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SPORTS.map((s) => {
          const live = s.status === 'live'
          const active = s.id === sport.id
          return (
            <div key={s.id} className={`panel p-5 ${active ? 'border-gold/60' : ''} ${live ? '' : 'opacity-70'}`}>
              <div className="flex items-center justify-between">
                <span className="text-4xl">{s.icon}</span>
                {live ? <span className="chip border-win/40 text-win">Live</span> : <span className="chip">Coming soon</span>}
              </div>
              <h2 className="mt-3 font-display text-2xl font-extrabold uppercase italic">{s.name}</h2>
              <p className="mt-1 text-sm text-muted">{s.tagline}</p>
              {live && (
                <>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 text-center text-xs text-muted">
                    <div>
                      <div className="font-display text-lg font-bold text-white">{s.athletes?.length}</div>players
                    </div>
                    <div>
                      <div className="font-display text-lg font-bold text-white">{s.debates?.length}</div>debates
                    </div>
                    <div>
                      <div className="font-display text-lg font-bold text-gold">{sportRating(profile.ladders, s.id as LiveSportId)}</div>your rating
                    </div>
                  </div>
                  <button
                    className={`mt-4 w-full ${active ? 'btn-ghost' : 'btn-gold'}`}
                    onClick={() => {
                      setSport(s.id as LiveSportId)
                      navigate('/games')
                    }}
                  >
                    {active ? 'Playing now · open Game Center' : `Play ${s.name}`}
                  </button>
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
