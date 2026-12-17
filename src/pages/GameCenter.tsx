import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui'
import { GAME_MODES, PLAY_LABEL } from '../data/modes'
import { SportSwitcher, useSport } from '../services/sport'

export default function GameCenter() {
  const { sport } = useSport()
  return (
    <div>
      <PageHeader eyebrow={`${sport.icon} ${sport.name}`} title="Game Center">
        <SportSwitcher />
      </PageHeader>
      <p className="-mt-2 mb-6 max-w-2xl text-sm text-muted">
        Friends offline? Every mode marked <span className="font-semibold text-white">vs AI bots</span> can be played right now against computer managers. Bot games are practice: they earn XP but only verified games move your ladder.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GAME_MODES.map((g) => (
          <Link
            key={g.id}
            to={g.to}
            className={`panel group relative overflow-hidden p-5 transition hover:border-gold/60 ${g.flagship ? 'sm:col-span-2 lg:col-span-2 border-gold/40' : ''}`}
          >
            {g.flagship && <div className="absolute inset-0 bg-[radial-gradient(60%_100%_at_100%_0%,rgb(213_166_64/0.16),transparent_70%)]" />}
            <div className="relative">
              <div className="flex items-center justify-between">
                <span className="text-3xl">{g.icon}</span>
                <span className={`chip ${g.play === 'online' ? 'border-win/40 text-win' : ''}`}>{PLAY_LABEL[g.play]}</span>
              </div>
              {g.flagship && <p className="eyebrow mt-3 text-gold">Flagship mode</p>}
              <h2 className={`mt-2 font-display font-extrabold uppercase italic ${g.flagship ? 'text-4xl' : 'text-2xl'}`}>{g.title}</h2>
              <p className="mt-2 text-sm text-muted">{g.blurb}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-gold group-hover:underline">Play →</span>
            </div>
          </Link>
        ))}
        <Link to="/hall-of-fame" className="panel p-5 transition hover:border-gold/60">
          <span className="text-3xl">🏛️</span>
          <h2 className="mt-2 font-display text-2xl font-extrabold uppercase italic">Hall of Fame</h2>
          <p className="mt-2 text-sm text-muted">The best on every ladder this season.</p>
        </Link>
      </div>
    </div>
  )
}
