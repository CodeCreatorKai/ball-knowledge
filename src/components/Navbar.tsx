import { Link, NavLink } from 'react-router-dom'
import { levelFor } from '../engine/ladders'
import { useRequiredProfile } from '../services/profile'
import { SportSwitcher } from '../services/sport'
import { Avatar, Logo } from './ui'
import { RankBadge } from './RankBadge'

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/arena', label: 'Arena' },
  { to: '/games', label: 'Game Center' },
  { to: '/sports', label: 'Sports' },
  { to: '/rankings', label: 'Rankings' },
  { to: '/tournaments', label: 'Tournaments' },
  { to: '/profile', label: 'Profile' },
]

export function Navbar() {
  const { profile } = useRequiredProfile()
  const overall = profile.overall
  const { level } = levelFor(profile.xp)
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <Logo />
          <span className="font-display text-xl font-extrabold uppercase italic leading-none tracking-tight">
            Ball <span className="text-gold">Knowledge</span>
          </span>
        </Link>
        <nav className="hidden flex-1 items-center xl:flex">
          {LINKS.map((l) => (
            <NavItem key={l.to} {...l} />
          ))}
        </nav>
        <div className="ml-auto">
          <SportSwitcher compact />
        </div>
        <Link to="/profile" className="flex items-center gap-3 rounded-lg py-1 pr-1 pl-3 hover:bg-panel">
          <div className="hidden text-right sm:block">
            <div className="text-sm font-semibold leading-tight">{profile.username}</div>
            <div className="font-display text-xs font-bold text-gold">
              {overall} BK · LVL {level}
            </div>
          </div>
          <span className="hidden md:block">
            <RankBadge rating={overall} size="sm" />
          </span>
          <Avatar name={profile.username} size={36} gold />
        </Link>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-line px-3 xl:hidden">
        {LINKS.map((l) => (
          <NavItem key={l.to} {...l} />
        ))}
      </nav>
    </header>
  )
}

function NavItem({ to, label, end }: { to: string; label: string; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `relative shrink-0 px-2.5 py-3 font-display text-sm font-bold uppercase tracking-[0.1em] transition xl:py-5 ${
          isActive ? 'text-white after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t after:bg-gold' : 'text-muted hover:text-white'
        }`
      }
    >
      {label}
    </NavLink>
  )
}
