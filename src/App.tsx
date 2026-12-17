import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { useProfile } from './services/profile'
import { Logo } from './components/ui'
import { demoMode, usingEmulators } from './services/firebase'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Arena from './pages/Arena'
import DebateRoom from './pages/DebateRoom'
import Knowledge from './pages/Knowledge'
import GameCenter from './pages/GameCenter'
import Sports from './pages/Sports'
import HallOfFame from './pages/HallOfFame'
import Auction from './pages/games/Auction'
import Draft from './pages/games/Draft'
import Challenge from './pages/games/Challenge'
import Goat from './pages/games/Goat'
import Predictions from './pages/games/Predictions'
import CrossSport from './pages/games/CrossSport'
import Rankings from './pages/Rankings'
import Tournaments from './pages/Tournaments'
import Profile from './pages/Profile'

export default function App() {
  const { state } = useProfile()
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  if (state === 'loading') return <Splash />
  if (state !== 'ready') return <Onboarding />

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      {demoMode && (
        <div className="border-b border-gold/30 bg-gold/10 px-4 py-2 text-center text-xs text-gold-soft">
          Public demo: every mode vs AI bots works, and progress is saved in this browser. Online debates and shared rankings need the game server.
        </div>
      )}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/arena" element={<Arena />} />
          <Route path="/arena/room/:code" element={<RoomRoute />} />
          <Route path="/games" element={<GameCenter />} />
          <Route path="/games/auction" element={<Auction />} />
          <Route path="/games/draft" element={<Draft />} />
          <Route path="/games/knowledge" element={<Knowledge />} />
          <Route path="/games/challenge" element={<Challenge />} />
          <Route path="/games/goat" element={<Goat />} />
          <Route path="/games/predictions" element={<Predictions />} />
          <Route path="/games/cross-sport" element={<CrossSport />} />
          <Route path="/knowledge" element={<Navigate to="/games/knowledge" replace />} />
          <Route path="/sports" element={<Sports />} />
          <Route path="/hall-of-fame" element={<HallOfFame />} />
          <Route path="/rankings" element={<Rankings />} />
          <Route path="/tournaments" element={<Tournaments />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        BALL KNOWLEDGE · Season 1 beta · Debate. Compete. Climb. · Player ratings are our own game ratings, not official ones. ·{' '}
        {usingEmulators && <span className="text-muted/70">Running on the local Firebase emulators. Data resets when they stop.</span>}
      </footer>
    </div>
  )
}

/** A new room code (e.g. a rematch) gets a fresh DebateRoom with fresh state. */
function RoomRoute() {
  const { code } = useParams()
  return <DebateRoom key={code} />
}

function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="animate-pulse">
        <Logo size={64} />
      </div>
    </div>
  )
}
