import type { DebateTopic } from '../types'

export function DebateCard({ topic, onPick, selected = false }: { topic: DebateTopic; onPick?: () => void; selected?: boolean }) {
  return (
    <button
      type="button"
      onClick={onPick}
      className={`group relative flex h-full w-full flex-col overflow-hidden rounded-xl border p-4 text-left transition ${
        selected ? 'border-gold bg-gold/10' : 'border-line bg-panel-2/60 hover:-translate-y-0.5 hover:border-gold/50'
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="eyebrow">{topic.category}</span>
        {topic.hot && <span className="chip border-loss/40 text-loss">🔥 Hot</span>}
      </div>
      <h3 className="font-display text-xl font-bold leading-tight">{topic.title}</h3>
      <div className="mt-auto flex items-center gap-2 pt-4 text-xs font-semibold">
        <span className="flex-1 truncate rounded-md bg-sky-500/15 px-2 py-1 text-sky-300">{topic.sideA}</span>
        <span className="font-display font-extrabold italic text-muted">VS</span>
        <span className="flex-1 truncate rounded-md bg-rose-500/15 px-2 py-1 text-right text-rose-300">{topic.sideB}</span>
      </div>
    </button>
  )
}
