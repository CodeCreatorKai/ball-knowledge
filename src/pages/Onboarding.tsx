import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Logo } from '../components/ui'
import { auth, demoMode, errorMessage, usingEmulators } from '../services/firebase'
import { USERNAME_RULE, useProfile } from '../services/profile'

export default function Onboarding() {
  const { state } = useProfile()
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-line lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_30%_30%,#254B3A_0%,transparent_70%),linear-gradient(160deg,#141A26,#0B0E15)]" />
        <svg className="absolute inset-0 h-full w-full opacity-[0.12]" viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <g fill="none" stroke="#fff" strokeWidth="2">
            <rect x="20" y="20" width="360" height="560" />
            <line x1="20" y1="300" x2="380" y2="300" />
            <circle cx="200" cy="300" r="60" />
            <rect x="100" y="20" width="200" height="90" />
            <rect x="100" y="490" width="200" height="90" />
          </g>
        </svg>
        <div className="relative flex h-full flex-col justify-end p-12">
          <p className="eyebrow mb-4 text-gold">Season 1 · The First Generation</p>
          <h1 className="font-display text-7xl font-extrabold uppercase italic leading-[0.9]">
            Everyone thinks
            <br />
            they know ball.
            <br />
            <span className="text-gold">Now prove it.</span>
          </h1>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="panel w-full max-w-md p-8">
          <div className="mb-8 flex items-center gap-3">
            <Logo size={48} />
            <div>
              <div className="font-display text-3xl font-extrabold uppercase italic leading-none">
                Ball <span className="text-gold">Knowledge</span>
              </div>
              <div className="text-sm text-muted">Prove you know ball.</div>
            </div>
          </div>
          {state === 'needs-profile' ? <CreatePlayer /> : <AccountForm />}
        </div>
      </div>
    </div>
  )
}

function AccountForm() {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (mode === 'signup') await createUserWithEmailAndPassword(auth, email.trim(), password)
      else await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="mb-6 flex rounded-lg border border-line bg-ink-2 p-1">
        {(['signup', 'signin'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m)
              setError('')
            }}
            className={`flex-1 rounded-md py-2 font-display text-sm font-bold uppercase tracking-wider ${mode === m ? 'bg-gold text-ink' : 'text-muted hover:text-white'}`}
          >
            {m === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        ))}
      </div>
      <Field label="Email" htmlFor="email" hint="Only used to sign in. Never shown to other players.">
        <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </Field>
      <Field label="Password" htmlFor="password" hint={mode === 'signup' ? 'At least 6 characters.' : undefined}>
        <input
          id="password"
          type="password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          minLength={6}
          required
        />
      </Field>
      {error && <p className="mb-4 rounded-md border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">{error}</p>}
      <button type="submit" className="btn-gold w-full py-3 text-base" disabled={busy}>
        {busy ? 'One moment…' : mode === 'signup' ? 'Create account' : 'Sign in'}
      </button>
      {usingEmulators && <p className="mt-4 text-center text-xs text-muted">Local test server: accounts here are not real and reset when the emulators stop.</p>}
    </form>
  )
}

function CreatePlayer() {
  const { createProfile, signOutUser } = useProfile()
  const [username, setUsername] = useState('')
  const [team, setTeam] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const valid = USERNAME_RULE.test(username)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    setBusy(true)
    setError('')
    try {
      await createProfile(username, team.trim().slice(0, 40))
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <h2 className="title-md mb-1">Create your player</h2>
      <p className="mb-6 text-sm text-muted">Pick a username, not your real name. You start in Academy at 1000.</p>
      <Field label="Username" htmlFor="username" hint="3–16 letters, numbers or underscores." hintError={!!username && !valid}>
        <input
          id="username"
          className="input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="e.g. TopBinsTariq"
          autoComplete="off"
          maxLength={16}
          autoFocus
        />
      </Field>
      <Field label="Favourite club (optional)" htmlFor="team">
        <input id="team" className="input" value={team} onChange={(e) => setTeam(e.target.value)} placeholder="e.g. Arsenal" maxLength={40} />
      </Field>
      {error && <p className="mb-4 rounded-md border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">{error}</p>}
      <button type="submit" className="btn-gold w-full py-3 text-base" disabled={!valid || busy}>
        {busy ? 'Signing you up…' : 'Enter the Arena'}
      </button>
      {demoMode ? (
        <p className="mt-4 text-center text-xs text-muted">Public demo: no account needed. Your player and progress are saved in this browser only.</p>
      ) : (
        <button type="button" onClick={signOutUser} className="mt-4 w-full text-center text-xs text-muted hover:text-white">
          Use a different account
        </button>
      )}
    </form>
  )
}

function Field({ label, htmlFor, hint, hintError, children }: { label: string; htmlFor: string; hint?: string; hintError?: boolean; children: ReactNode }) {
  return (
    <div className="mb-5">
      <label className="mb-1.5 block text-sm font-semibold" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className={`mt-1.5 text-xs ${hintError ? 'text-loss' : 'text-muted'}`}>{hint}</p>}
    </div>
  )
}
