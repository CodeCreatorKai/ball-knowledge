// End-to-end check against the LOCAL emulators: three players on separate
// "devices" play a ranked debate, and every cheat we care about is rejected.
// Usage (with emulators running): npm run test:e2e
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, setDoc, updateDoc } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'

const config = { apiKey: 'demo-key', projectId: 'demo-ball-knowledge' }
const run = Date.now().toString(36).slice(-5)
let passed = 0
const ok = (cond, msg) => {
  if (!cond) throw new Error(`FAIL: ${msg}`)
  passed++
  console.log(`  ✓ ${msg}`)
}
async function rejects(promise, code, msg) {
  try {
    await promise
  } catch (e) {
    return ok(e.code?.endsWith(code), `${msg} (${e.code})`)
  }
  throw new Error(`FAIL: ${msg}: expected ${code}, but it succeeded`)
}

async function player(name) {
  const app = initializeApp(config, name)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const fns = getFunctions(app)
  connectFunctionsEmulator(fns, '127.0.0.1', 5001)
  const { user } = await createUserWithEmailAndPassword(auth, `${name}-${run}@example.test`, 'password123')
  const call = (fn, data) => httpsCallable(fns, fn)(data).then((r) => r.data)
  await call('createProfile', { username: `${name}_${run}`, favoriteTeam: 'Test FC' })
  return { uid: user.uid, db, call }
}

console.log('Accounts')
const host = await player('host')
const opp = await player('opp')
const judge = await player('judge')
const fresh = (await getDoc(doc(host.db, 'users', host.uid))).data()
ok(fresh.ladders.football.debate === 1000 && fresh.ladders.basketball.auction === 1000 && fresh.xp === 0, 'new players start at 1000 on every ladder, 0 XP')
await rejects(opp.call('createProfile', { username: `host_${run}` }), 'already-exists', 'duplicate profile is rejected')

console.log('Security rules')
await rejects(updateDoc(doc(host.db, 'users', host.uid), { 'ladders.football.debate': 9999 }), 'permission-denied', 'players cannot edit their own rating')
await rejects(updateDoc(doc(host.db, 'users', opp.uid), { favoriteTeam: 'Hacked' }), 'permission-denied', "players cannot edit someone else's profile")
await updateDoc(doc(host.db, 'users', host.uid), { favoriteTeam: 'Arsenal' })
ok(true, 'players can change their own favourite club')
await rejects(setDoc(doc(host.db, 'rooms', 'ZZZZZZ'), { status: 'finished' }), 'permission-denied', 'browsers cannot write rooms directly')
await rejects(getDocs(collection(host.db, 'rooms')), 'permission-denied', 'rooms cannot be listed (you need the code)')
await rejects(updateDoc(doc(host.db, 'users', host.uid), { xp: 99999 }), 'permission-denied', 'players cannot give themselves XP')
await rejects(setDoc(doc(host.db, 'goat', 'fb-goat'), { ranking: [] }), 'permission-denied', 'browsers cannot write GOAT rankings directly')

console.log('Room setup')
const { code } = await host.call('createRoom', { topicId: 'messi-ronaldo', ranked: true, side: 'A' })
ok(/^[A-Z2-9]{6}$/.test(code), `room created: ${code}`)
await opp.call('joinRoom', { code, role: 'debater' })
await judge.call('joinRoom', { code, role: 'judge' })
await rejects(judge.call('joinRoom', { code: 'AAAAAA', role: 'judge' }), 'not-found', 'unknown room code is rejected')
await rejects(opp.call('startDebate', { code }), 'permission-denied', 'only the host can start')
await host.call('startDebate', { code })
ok((await getDoc(doc(host.db, 'rooms', code))).data().status === 'debating', 'debate started')

console.log('Turns')
await rejects(opp.call('submitArgument', { code, text: 'jumping the queue', turnIndex: 0 }), 'permission-denied', "can't argue out of turn")
await rejects(judge.call('submitArgument', { code, text: 'hi', turnIndex: 0 }), 'permission-denied', "judges can't argue")
for (let t = 0; t < 6; t++) {
  const who = t % 2 === 0 ? host : opp
  await who.call('submitArgument', { code, text: `Turn ${t + 1}: eight Ballon d'Ors and a World Cup.`, turnIndex: t })
}
await rejects(host.call('submitArgument', { code, text: 'one more', turnIndex: 5 }), 'failed-precondition', 'no arguments after the debate ends')
const args = await getDocs(collection(judge.db, 'rooms', code, 'arguments'))
ok(args.size === 6, 'all six arguments saved and readable by the judge')

console.log('Judging')
const high = { evidence: 9, knowledge: 8, reasoning: 8, rebuttal: 7 }
const low = { evidence: 5, knowledge: 6, reasoning: 5, rebuttal: 4 }
await rejects(host.call('submitCard', { code, A: high, B: low }), 'permission-denied', "debaters can't judge their own match")
await rejects(judge.call('submitCard', { code, A: { ...high, evidence: 11 }, B: low }), 'invalid-argument', 'scores above 10 are rejected')
await rejects(host.call('finalizeRoom', { code }), 'failed-precondition', "can't finish with zero scorecards")
await judge.call('submitCard', { code, A: high, B: low })
await rejects(judge.call('submitCard', { code, A: high, B: low }), 'already-exists', 'one scorecard per judge')
await rejects(getDocs(collection(host.db, 'rooms', code, 'cards')), 'permission-denied', 'scorecards are private')
await rejects(opp.call('finalizeRoom', { code }), 'permission-denied', 'only the host closes judging')
const result = await host.call('finalizeRoom', { code })

console.log('Result')
ok(result.verdict.winner === 'A', `side A wins ${result.verdict.scoreA}–${result.verdict.scoreB}`)
ok(result.deltaA === 20 && result.deltaB === -20, `Elo: +${result.deltaA} / ${result.deltaB} (equal ratings, K=40 for new players)`)
const hostDoc = (await getDoc(doc(opp.db, 'users', host.uid))).data()
const oppDoc = (await getDoc(doc(opp.db, 'users', opp.uid))).data()
ok(hostDoc.ladders.football.debate === 1020 && oppDoc.ladders.football.debate === 980, 'football debate ladder written by the server')
ok(hostDoc.ladders.basketball.debate === 1000, 'basketball ladder untouched by a football debate')
ok(hostDoc.overall === 1020 && hostDoc.xp === 30 && oppDoc.xp === 12, 'overall rating and XP updated')
ok(hostDoc.wins === 1 && oppDoc.losses === 1, 'win/loss records updated')
const hist = (await getDoc(doc(host.db, 'users', host.uid, 'history', code))).data()
ok(hist.outcome === 'W' && hist.ratingDelta === 20 && hist.ranked, 'match history saved')
await rejects(host.call('finalizeRoom', { code }), 'failed-precondition', "a match can't be scored twice")

console.log('Basketball + GOAT challenge rooms')
const bb = await host.call('createRoom', { topicId: 'bb-jordan-lebron', ranked: true, side: 'A' })
ok((await getDoc(doc(host.db, 'rooms', bb.code))).data().sport === 'basketball', 'basketball topics open basketball rooms')
const goatRoom = await host.call('createRoom', { goat: { sport: 'football', listId: 'fb-goat', challengerId: 'fb-pele', defenderId: 'fb-lionel-messi' }, ranked: false, side: 'A' })
ok((await getDoc(doc(host.db, 'rooms', goatRoom.code))).data().topic.title.includes('Pelé'), 'GOAT challenge room has its own motion')
await rejects(host.call('createRoom', { goat: { sport: 'football', listId: 'fb-goat', challengerId: 'nobody', defenderId: 'fb-pele' }, ranked: false, side: 'A' }), 'invalid-argument', 'GOAT challenge must use names on the list')

console.log('Practice vs bots')
const prac = await opp.call('recordPractice', { sport: 'basketball', mode: 'auction', outcome: 'W', detail: 'Classic auction', points: 70 })
ok(prac.xp === 12, 'practice win earns 12 XP')
const oppAfter = (await getDoc(doc(opp.db, 'users', opp.uid))).data()
ok(oppAfter.ladders.basketball.auction === 1000, 'practice never moves a ladder')
await rejects(opp.call('recordPractice', { sport: 'basketball', mode: 'auction', outcome: 'W', detail: 'again' }), 'resource-exhausted', 'practice saves are rate-limited')
await rejects(judge.call('recordPractice', { sport: 'football', mode: 'debate', outcome: 'W', detail: 'x' }), 'invalid-argument', "debates can't be recorded as practice")

console.log('Predictions')
await host.call('submitPrediction', { sport: 'football', eventId: 'fb-demo-derby', pick: { winner: 'Arsenal', score: [2, 1] } })
await opp.call('submitPrediction', { sport: 'football', eventId: 'fb-demo-derby', pick: { winner: 'Draw', score: [1, 1] } })
await host.call('submitPrediction', { sport: 'football', eventId: 'fb-demo-derby', pick: { winner: 'Tottenham', score: [0, 2] } })
const pred = (await getDoc(doc(judge.db, 'predictions', 'fb-demo-derby'))).data()
ok(pred.total === 2 && pred.counts.Arsenal === 0 && pred.counts.Tottenham === 1 && pred.counts.Draw === 1, 'pick counts update when a pick changes')
await rejects(host.call('submitPrediction', { sport: 'football', eventId: 'fb-demo-settled', pick: { winner: 'Liverpool', score: [2, 1] } }), 'failed-precondition', 'locked events refuse picks')
await rejects(host.call('submitPrediction', { sport: 'football', eventId: 'fb-demo-derby', pick: { winner: 'Arsenal', score: [0, 3] } }), 'invalid-argument', "score must match the picked winner")
await rejects(getDoc(doc(judge.db, 'predictions', 'fb-demo-derby', 'picks', host.uid)), 'permission-denied', "other players' picks are private")

console.log('GOAT rankings')
await host.call('submitGoatBallot', { sport: 'football', listId: 'fb-goat', ranking: ['fb-lionel-messi', 'fb-pele', 'fb-diego-maradona'] })
await opp.call('submitGoatBallot', { sport: 'football', listId: 'fb-goat', ranking: ['fb-pele', 'fb-lionel-messi', 'fb-johan-cruyff'] })
await host.call('submitGoatBallot', { sport: 'football', listId: 'fb-goat', ranking: ['fb-pele', 'fb-diego-maradona', 'fb-lionel-messi'] })
const goat = (await getDoc(doc(judge.db, 'goat', 'fb-goat'))).data()
ok(goat.ballots === 2 && goat.ranking[0].id === 'fb-pele' && goat.ranking[0].points === 20, 'community ranking recomputed; a resubmitted ballot replaces the old one')
await rejects(host.call('submitGoatBallot', { sport: 'football', listId: 'fb-goat', ranking: ['fb-pele', 'fb-pele', 'fb-lionel-messi'] }), 'invalid-argument', 'duplicate names on a ballot are rejected')

console.log(`\nAll ${passed} checks passed.`)
process.exit(0)
