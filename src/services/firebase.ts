import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { demoApi } from './demo'

/**
 * With no VITE_FIREBASE_PROJECT_ID set, the app talks to the local Firebase
 * Emulator Suite using a "demo-" project, which needs no Google account.
 * To use a real project, copy .env.example to .env.local and fill it in.
 */
const env = import.meta.env
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']
/**
 * Public demo: no Firebase project and not on this computer (e.g. GitHub Pages),
 * so there are no emulators to reach. Everything runs in the browser (see demo.ts).
 */
export const demoMode = env.VITE_DEMO === 'true' || (!env.VITE_FIREBASE_PROJECT_ID && !LOCAL_HOSTS.includes(location.hostname))
export const usingEmulators = !demoMode && (!env.VITE_FIREBASE_PROJECT_ID || env.VITE_USE_EMULATORS === 'true')

const app = initializeApp(
  env.VITE_FIREBASE_PROJECT_ID
    ? {
        apiKey: env.VITE_FIREBASE_API_KEY,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        appId: env.VITE_FIREBASE_APP_ID,
      }
    : { apiKey: 'demo-key', authDomain: 'demo-ball-knowledge.firebaseapp.com', projectId: 'demo-ball-knowledge' },
)

export const auth = getAuth(app)
export const db = getFirestore(app)
const functions = getFunctions(app)

if (usingEmulators) {
  const host = location.hostname
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true })
  connectFirestoreEmulator(db, host, 8080)
  connectFunctionsEmulator(functions, host, 5001)
}

function callable<Req, Res = { ok: true }>(name: string) {
  const fn = httpsCallable<Req, Res>(functions, name)
  return async (data: Req) => (await fn(data)).data
}

/** Typed wrappers for the Cloud Functions in functions/src/index.ts. */
const serverApi = {
  createProfile: callable<{ username: string; favoriteTeam: string }, { username: string }>('createProfile'),
  createRoom: callable<
    { topicId?: string; goat?: { sport: string; listId: string; challengerId: string; defenderId: string }; ranked: boolean; side: 'A' | 'B' },
    { code: string }
  >('createRoom'),
  joinRoom: callable<{ code: string; role: 'debater' | 'judge' }, { code: string; role: 'debater' | 'judge' }>('joinRoom'),
  startDebate: callable<{ code: string }>('startDebate'),
  submitArgument: callable<{ code: string; text: string; turnIndex: number }>('submitArgument'),
  skipTurn: callable<{ code: string }>('skipTurn'),
  submitCard: callable<{ code: string; A: Record<string, number>; B: Record<string, number> }>('submitCard'),
  finalizeRoom: callable<{ code: string }>('finalizeRoom'),
  recordPractice: callable<
    { sport: string; mode: string; outcome: 'W' | 'L' | 'D'; detail: string; opponent?: string; points?: number },
    { xp: number; capped: boolean }
  >('recordPractice'),
  submitPrediction: callable<{ sport: string; eventId: string; pick: { winner: string; score?: [number, number] } }>('submitPrediction'),
  submitGoatBallot: callable<{ sport: string; listId: string; ranking: string[] }>('submitGoatBallot'),
}

export const api: typeof serverApi = demoMode ? (demoApi as unknown as typeof serverApi) : serverApi

/** Turns a Firebase error into a sentence a player can read. */
export function errorMessage(e: unknown): string {
  const err = e as { code?: string; message?: string }
  const byCode: Record<string, string> = {
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/invalid-email': 'That email address looks wrong.',
    'auth/email-already-in-use': 'An account with that email already exists. Sign in instead.',
    'auth/weak-password': 'Use at least 6 characters for your password.',
    'auth/network-request-failed': "Can't reach the server. Is the Firebase emulator running?",
    'functions/internal': "Can't reach the game server. Is the Firebase emulator running?",
    'functions/unavailable': "Can't reach the game server. Is the Firebase emulator running?",
    'functions/resource-exhausted': 'Slow down: wait a few seconds and try again.',
  }
  const cleaned = err.message?.replace(/^Firebase: /, '').replace(/\s*\[\d+\]$/, '').replace(/\s*\((auth|functions)\/[\w-]+\)\.?$/, '')
  return (err.code && byCode[err.code]) || cleaned || 'Something went wrong.'
}
