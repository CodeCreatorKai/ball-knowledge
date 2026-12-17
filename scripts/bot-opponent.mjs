// Dev helper: join a room on the LOCAL emulators as a bot opponent plus a bot judge,
// so you can test a full online debate from a single browser.
// Usage: npm run bot -- ROOMCODE
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, doc, getFirestore, onSnapshot } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'

const code = (process.argv[2] || '').toUpperCase()
if (!/^[A-Z2-9]{6}$/.test(code)) {
  console.error('Usage: npm run bot -- ROOMCODE')
  process.exit(1)
}

const LINES = [
  'Numbers do not lie: more goals, more trophies, more Ballon d’Ors in the head-to-head years.',
  'My opponent picks highlights. Look at consistency across a whole decade, not one season.',
  'Big games decide legacies. The finals record speaks for itself. That is the case closed.',
]
const tag = Date.now().toString(36).slice(-4)

async function bot(name) {
  const app = initializeApp({ apiKey: 'demo-key', projectId: 'demo-ball-knowledge' }, name)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const fns = getFunctions(app)
  connectFunctionsEmulator(fns, '127.0.0.1', 5001)
  const { user } = await createUserWithEmailAndPassword(auth, `${name}-${tag}@example.test`, 'botpassword')
  const call = (fn, data) => httpsCallable(fns, fn)(data).then((r) => r.data)
  await call('createProfile', { username: `${name}_${tag}`, favoriteTeam: 'Bot United' })
  return { uid: user.uid, db, call }
}

const opp = await bot('RivalBot')
const judge = await bot('JudgeBot')
const { role } = await opp.call('joinRoom', { code, role: 'debater' })
await judge.call('joinRoom', { code, role: 'judge' })
console.log(`RivalBot joined ${code} as ${role}; JudgeBot is judging.`)

let busy = false
onSnapshot(doc(opp.db, 'rooms', code), async (s) => {
  const room = s.data()
  if (!room || busy) return
  busy = true
  try {
    const mySide = room.players.A?.uid === opp.uid ? 'A' : 'B'
    const turnSide = room.turnIndex % 2 === 0 ? 'A' : 'B'
    if (room.status === 'debating' && turnSide === mySide) {
      await new Promise((r) => setTimeout(r, 2500)) // "typing"
      await opp.call('submitArgument', { code, text: LINES[Math.floor(room.turnIndex / 2)], turnIndex: room.turnIndex })
      console.log(`RivalBot argued (turn ${room.turnIndex + 1}/6)`)
    }
    if (room.status === 'judging' && room.cardCount === 0) {
      // Bot judge: scores the human (other side) a little higher.
      const human = { evidence: 8, knowledge: 8, reasoning: 7, rebuttal: 7 }
      const botCard = { evidence: 6, knowledge: 7, reasoning: 6, rebuttal: 5 }
      await judge.call('submitCard', { code, A: mySide === 'A' ? botCard : human, B: mySide === 'B' ? botCard : human })
      console.log('JudgeBot submitted a scorecard')
    }
    if (room.status === 'finished') {
      console.log('Result:', room.verdict.winner, room.verdict.scoreA, '-', room.verdict.scoreB, room.result)
      process.exit(0)
    }
  } catch (e) {
    console.error('Bot error:', e.code, e.message)
  } finally {
    busy = false
  }
})
