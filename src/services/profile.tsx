import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { MatchRecord, UserProfile } from '../types'
import type { UserDoc } from './userDoc'
import { api, auth, db } from './firebase'

/**
 * Signed-in user + their public profile, live from Firestore.
 * The profile document is created and updated by Cloud Functions; the
 * browser can only change the favourite club (see firestore.rules).
 */

export const USERNAME_RULE = /^[A-Za-z0-9_]{3,16}$/

export type AuthState = 'loading' | 'signed-out' | 'needs-profile' | 'ready'

interface ProfileContext {
  state: AuthState
  user: User | null
  profile: UserProfile | null
  createProfile: (username: string, favoriteTeam: string) => Promise<void>
  updateFavoriteTeam: (team: string) => Promise<void>
  signOutUser: () => Promise<void>
}

const Ctx = createContext<ProfileContext | null>(null)

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  // Tagged with the uid it belongs to, so a new sign-in never sees the previous user's doc.
  const [loaded, setLoaded] = useState<{ uid: string; data: UserDoc | null } | null>(null)
  const [history, setHistory] = useState<MatchRecord[]>([])

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  useEffect(() => {
    if (!user) {
      setHistory([])
      return
    }
    const unsubProfile = onSnapshot(doc(db, 'users', user.uid), (s) => setLoaded({ uid: user.uid, data: s.exists() ? (s.data() as UserDoc) : null }))
    const unsubHistory = onSnapshot(query(collection(db, 'users', user.uid, 'history'), orderBy('date', 'desc'), limit(50)), (s) =>
      setHistory(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MatchRecord, 'id'>) }))),
    )
    return () => {
      unsubProfile()
      unsubHistory()
    }
  }, [user])

  const doc_ = user && loaded?.uid === user.uid ? loaded.data : undefined
  const profile = useMemo<UserProfile | null>(
    () =>
      doc_
        ? {
            username: doc_.username,
            favoriteTeam: doc_.favoriteTeam,
            ladders: doc_.ladders,
            ladderGames: doc_.ladderGames,
            overall: doc_.overall,
            xp: doc_.xp ?? 0,
            wins: doc_.wins,
            losses: doc_.losses,
            draws: doc_.draws,
            history,
            createdAt: new Date(doc_.createdAtMs).toISOString(),
          }
        : null,
    [doc_, history],
  )

  const state: AuthState = user === undefined || (user && doc_ === undefined) ? 'loading' : !user ? 'signed-out' : !profile ? 'needs-profile' : 'ready'

  const createProfile = useCallback(async (username: string, favoriteTeam: string) => {
    await api.createProfile({ username, favoriteTeam })
  }, [])

  const updateFavoriteTeam = useCallback(
    async (team: string) => {
      if (!user) return
      await updateDoc(doc(db, 'users', user.uid), { favoriteTeam: team.trim().slice(0, 40) })
    },
    [user],
  )

  const signOutUser = useCallback(() => signOut(auth), [])

  const value = useMemo(
    () => ({ state, user: user ?? null, profile, createProfile, updateFavoriteTeam, signOutUser }),
    [state, user, profile, createProfile, updateFavoriteTeam, signOutUser],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useProfile() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useProfile must be used inside ProfileProvider')
  return ctx
}

/** Signed-in pages can rely on a profile existing (App gates on onboarding). */
export function useRequiredProfile() {
  const ctx = useProfile()
  if (!ctx.profile || !ctx.user) throw new Error('Profile required')
  return { ...ctx, profile: ctx.profile, user: ctx.user }
}

/** History is stored newest first. */
export function unlockedAchievements(p: UserProfile): Set<string> {
  const ids = new Set<string>(['founder'])
  const h = p.history
  if (h.some((m) => m.outcome === 'W')) ids.add('first-victory')
  if (h.some((m) => m.mode === 'knowledge' && (m.points ?? 0) >= 400)) ids.add('trivia-specialist')
  if (h.some((m) => m.mode === 'auction' && m.outcome === 'W')) ids.add('auctioneer')
  if (h.some((m) => m.mode === 'draft' && m.outcome === 'W')) ids.add('draft-king')
  if (h.some((m) => m.sport === 'football') && h.some((m) => m.sport === 'basketball')) ids.add('all-rounder')
  if (h.some((m) => m.outcome === 'W' && m.opponentRating - m.ratingBefore >= 200)) ids.add('giant-killer')
  const debates = h.filter((m) => m.mode === 'debate')
  for (let i = 0; i + 2 < debates.length; i++) {
    if (debates.slice(i, i + 3).every((m) => m.outcome === 'W')) ids.add('debate-streak')
  }
  for (let i = 0; i + 2 < h.length; i++) {
    if (h[i].outcome === 'W' && h[i + 1].outcome === 'L' && h[i + 2].outcome === 'L') ids.add('comeback')
  }
  return ids
}
