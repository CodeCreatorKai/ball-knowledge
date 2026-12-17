// Fills the LOCAL Firestore emulator with sample players so the leaderboards aren't empty.
// Usage (with emulators running): npm run seed
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { PLAYERS, sampleUserDoc } from '../../src/data/mock.ts'

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.error('Refusing to seed: FIRESTORE_EMULATOR_HOST is not set, so this could be a real database.')
  process.exit(1)
}

initializeApp({ projectId: 'demo-ball-knowledge' })
const db = getFirestore()
const batch = db.batch()
for (const p of PLAYERS) {
  const uid = `sample-${p.username.toLowerCase()}`
  batch.set(db.doc(`users/${uid}`), { ...sampleUserDoc(p), createdAtMs: Date.now() })
  batch.set(db.doc(`usernames/${p.username.toLowerCase()}`), { uid })
}
await batch.commit()
console.log(`Seeded ${PLAYERS.length} sample players.`)
