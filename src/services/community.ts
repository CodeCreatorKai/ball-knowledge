import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { GoatEntry, PredictionPick } from '../engine/community'
import type { GoatList, PredictionEvent } from '../sports/types'
import { demoGoat, demoPredictionCounts, getDemo, subscribeDemo } from './demo'
import { db, demoMode } from './firebase'

export interface GoatAggregate {
  ballots: number
  ranking: GoatEntry[]
}
export interface PredictionCounts {
  total: number
  counts: Record<string, number>
}

/** Community GOAT ranking + your own ballot (Firestore, or local in the demo). */
export const useGoat = demoMode ? useDemoGoat : useFirestoreGoat

function useDemoGoat(list: GoatList, _uid: string) {
  const store = useSyncExternalStore(subscribeDemo, getDemo)
  const agg = useMemo(() => demoGoat(list), [list, store]) // eslint-disable-line react-hooks/exhaustive-deps
  return { agg: agg as GoatAggregate | null | undefined, mine: store.ballots[list.id] ?? null }
}

function useFirestoreGoat(list: GoatList, uid: string) {
  const [agg, setAgg] = useState<GoatAggregate | null | undefined>(undefined)
  const [mine, setMine] = useState<string[] | null>(null)
  useEffect(() => onSnapshot(doc(db, 'goat', list.id), (s) => setAgg(s.exists() ? (s.data() as GoatAggregate) : null), () => setAgg(null)), [list.id])
  useEffect(() => {
    getDoc(doc(db, 'goat', list.id, 'ballots', uid))
      .then((s) => setMine(s.exists() ? (s.data().ranking as string[]) : null))
      .catch(() => {})
  }, [list.id, uid])
  return { agg, mine }
}

/** Public pick counts + your own pick for one prediction event. */
export const usePrediction = demoMode ? useDemoPrediction : useFirestorePrediction

function useDemoPrediction(e: PredictionEvent, _uid: string) {
  const store = useSyncExternalStore(subscribeDemo, getDemo)
  const counts = useMemo(() => demoPredictionCounts(e), [e, store]) // eslint-disable-line react-hooks/exhaustive-deps
  return { counts: counts as PredictionCounts | null, mine: store.picks[e.id] ?? null }
}

function useFirestorePrediction(e: PredictionEvent, uid: string) {
  const [counts, setCounts] = useState<PredictionCounts | null>(null)
  const [mine, setMine] = useState<PredictionPick | null>(null)
  useEffect(() => onSnapshot(doc(db, 'predictions', e.id), (s) => setCounts(s.exists() ? (s.data() as PredictionCounts) : null), () => {}), [e.id])
  useEffect(() => {
    getDoc(doc(db, 'predictions', e.id, 'picks', uid))
      .then((s) => setMine(s.exists() ? (s.data() as PredictionPick) : null))
      .catch(() => {})
  }, [e.id, uid])
  return { counts, mine }
}
