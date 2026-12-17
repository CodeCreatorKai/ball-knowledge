import type { ReactNode } from 'react'

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="bk-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F1D58E" />
          <stop offset="1" stopColor="#B8892A" />
        </linearGradient>
      </defs>
      <path d="M32 3 57 14v19c0 14-11 24-25 28C18 57 7 47 7 33V14z" fill="#0B0E15" stroke="url(#bk-gold)" strokeWidth="3" />
      <path d="M32 9 51 17.5v15.3C51 44 42.6 52 32 55.2 21.4 52 13 44 13 32.8V17.5z" fill="none" stroke="#D5A640" strokeOpacity=".25" strokeWidth="1.5" />
      <text x="32" y="41" fontFamily="Barlow Condensed, Arial Narrow, sans-serif" fontStyle="italic" fontWeight="800" fontSize="25" textAnchor="middle" fill="url(#bk-gold)">
        BK
      </text>
    </svg>
  )
}

export function Avatar({ name, size = 40, gold = false }: { name: string; size?: number; gold?: boolean }) {
  const initials = name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?'
  let hash = 0
  for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) % 360
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-display font-extrabold italic text-white ${gold ? 'ring-2 ring-gold' : 'ring-1 ring-white/10'}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: `linear-gradient(135deg, hsl(${hash} 45% 32%), hsl(${(hash + 40) % 360} 40% 18%))`,
      }}
      aria-hidden
    >
      {initials}
    </span>
  )
}

export function ProgressBar({ value, tone = 'gold' }: { value: number; tone?: 'gold' | 'win' | 'loss' }) {
  const color = { gold: 'from-gold to-gold-soft', win: 'from-win to-emerald-300', loss: 'from-loss to-rose-300' }[tone]
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-ink-2 ring-1 ring-line">
      <div className={`h-full rounded-full bg-gradient-to-r ${color} transition-[width] duration-700`} style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  )
}

export function Panel({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel ${className}`}>
      {title && (
        <header className="panel-head">
          <h2 className="title-md">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow mb-2 text-gold">{eyebrow}</p>
        <h1 className="title-xl">{title}</h1>
      </div>
      {children}
    </div>
  )
}

export function OutcomePill({ outcome }: { outcome: 'W' | 'L' | 'D' }) {
  const cls = { W: 'bg-win/15 text-win ring-win/40', L: 'bg-loss/15 text-loss ring-loss/40', D: 'bg-white/10 text-muted ring-white/20' }[outcome]
  return <span className={`inline-flex h-7 w-7 items-center justify-center rounded-md font-display text-sm font-extrabold ring-1 ${cls}`}>{outcome}</span>
}

export function Delta({ value }: { value: number }) {
  if (value === 0) return <span className="font-display font-bold text-muted">±0</span>
  return <span className={`font-display font-bold ${value > 0 ? 'text-win' : 'text-loss'}`}>{value > 0 ? `+${value}` : value}</span>
}

export function ComingSoon({ label = 'Coming soon' }: { label?: string }) {
  return <span className="chip border-gold/30 text-gold/80">{label}</span>
}
