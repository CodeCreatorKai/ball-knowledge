// Fills the LOCAL Firestore emulator with sample players so the leaderboards aren't empty.
// Usage (with emulators running): npm run seed
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { PLAYERS } from '../../src/data/mock.ts'

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.error('Refusing to seed: FIRESTORE_EMULATOR_HOST is not set, so this could be a real database.')
  process.exit(1)
}

initializeApp({ projectId: 'demo-ball-knowledge' })
const db = getFirestore()
const MODES = ['debate', 'knowledge', 'auction', 'draft', 'prediction']
const OFFSETS = { debate: 40, knowledge: -30, auction: 10, draft: -60, prediction: -120 }

const batch = db.batch()
for (const p of PLAYERS) {
  const uid = `sample-${p.username.toLowerCase()}`
  const ladders = {}
  const ladderGames = {}
  const played = []
  for (const sport of ['football', 'basketball']) {
    const main = p.lean === 'both' || p.lean === sport
    ladders[sport] = {}
    ladderGames[sport] = {}
    for (const m of MODES) {
      const wobble = ((p.username.length * 37 + m.length * 11 + sport.length * 7) % 90) - 45
      const r = main ? p.base + OFFSETS[m] + wobble : 1000
      ladders[sport][m] = Math.max(0, r)
      ladderGames[sport][m] = main ? 12 + (p.wins % 9) : 0
      if (main) played.push(ladders[sport][m])
    }
  }
  batch.set(db.doc(`users/${uid}`), {
    username: p.username,
    usernameLower: p.username.toLowerCase(),
    favoriteTeam: p.favoriteTeam,
    ladders,
    ladderGames,
    overall: Math.round(played.reduce((a, b) => a + b, 0) / played.length),
    xp: (p.wins * 30 + p.losses * 12) * 2,
    wins: p.wins,
    losses: p.losses,
    draws: 0,
    practice: { day: '', xpToday: 0, lastAtMs: 0 },
    createdAtMs: Date.now(),
  })
  batch.set(db.doc(`usernames/${p.username.toLowerCase()}`), { uid })
}
await batch.commit()
console.log(`Seeded ${PLAYERS.length} sample players.`)
