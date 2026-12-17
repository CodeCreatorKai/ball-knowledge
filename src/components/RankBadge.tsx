import { divisionFor } from '../services/ratings'

const TIER_STYLE: Record<string, string> = {
  Rookie: 'from-slate-500 to-slate-700 text-white',
  'Sunday League': 'from-emerald-700 to-emerald-900 text-white',
  Academy: 'from-sky-600 to-sky-900 text-white',
  Professional: 'from-indigo-500 to-indigo-800 text-white',
  'World Class': 'from-fuchsia-500 to-purple-800 text-white',
  Elite: 'from-amber-300 to-amber-600 text-ink',
  Generational: 'from-[#F1D58E] via-[#D5A640] to-[#8C6418] text-ink',
}

export function RankBadge({ rating, size = 'md' }: { rating: number; size?: 'sm' | 'md' | 'lg' }) {
  const { division } = divisionFor(rating)
  const sizes = { sm: 'h-6 px-2 text-[11px]', md: 'h-8 px-3 text-xs', lg: 'h-10 px-4 text-sm' }[size]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md bg-gradient-to-br font-display font-extrabold uppercase italic tracking-wider shadow-inner ${TIER_STYLE[division.name]} ${sizes}`}
      title={`${division.name} · ${rating}`}
    >
      <svg viewBox="0 0 12 12" className="h-3 w-3 fill-current opacity-80" aria-hidden>
        <path d="M6 0l1.8 3.8L12 4.4 9 7.3l.7 4.2L6 9.5 2.3 11.5 3 7.3 0 4.4l4.2-.6z" />
      </svg>
      {division.name}
    </span>
  )
}
