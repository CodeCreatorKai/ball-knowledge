import type { ReactNode } from 'react'
import { SCORE_WEIGHTS, type Lineup, type SquadScore } from '../engine/squad'
import { athleteValue } from '../sports'
import type { Athlete, Formation, LiveSport } from '../sports/types'

const POS_TONE: Record<string, string> = {
  GK: 'bg-amber-500/20 text-amber-200 ring-amber-400/40',
  DEF: 'bg-sky-500/20 text-sky-200 ring-sky-400/40',
  MID: 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/40',
  FWD: 'bg-rose-500/20 text-rose-200 ring-rose-400/40',
  G: 'bg-sky-500/20 text-sky-200 ring-sky-400/40',
  F: 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/40',
  C: 'bg-rose-500/20 text-rose-200 ring-rose-400/40',
}

export function PosBadge({ pos }: { pos: string }) {
  return <span className={`inline-flex h-5 min-w-8 items-center justify-center rounded px-1 font-display text-[11px] font-bold ring-1 ${POS_TONE[pos] ?? 'bg-panel-2 text-muted ring-line'}`}>{pos}</span>
}

export function RatingBadge({ rating }: { rating: number }) {
  const tone = rating >= 94 ? 'from-gold-soft to-gold text-ink' : rating >= 88 ? 'from-slate-200 to-slate-400 text-ink' : 'from-amber-700 to-amber-900 text-white'
  return <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-gradient-to-br font-display text-base font-extrabold ${tone}`}>{rating}</span>
}

export function AthleteRow({ a, right, onClick, disabled, selected }: { a: Athlete; right?: ReactNode; onClick?: () => void; disabled?: boolean; selected?: boolean }) {
  const body = (
    <>
      <RatingBadge rating={a.rating} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 truncate font-semibold">
          {a.name}
          {a.era === 'legend' && <span className="text-[10px] font-bold uppercase tracking-wider text-gold">Legend</span>}
        </div>
        <div className="flex items-center gap-1.5 truncate text-xs text-muted">
          {a.positions.map((p) => (
            <PosBadge key={p} pos={p} />
          ))}
          <span className="truncate">
            {a.team} · {a.nation}
          </span>
        </div>
      </div>
      {right ?? <span className="font-display text-sm font-bold text-gold-soft">${athleteValue(a)}M</span>}
    </>
  )
  const cls = `flex w-full items-center gap-3 px-4 py-2.5 text-left ${selected ? 'bg-gold/10' : ''}`
  return onClick ? (
    <button className={`${cls} transition hover:bg-panel-2 disabled:cursor-not-allowed disabled:opacity-40`} onClick={onClick} disabled={disabled}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  )
}

/** Lineup drawn on a pitch (football) or court (basketball): rows by position, attackers on top. */
export function SquadPitch({ sport, formation, lineup, onSlot, activeSlot }: { sport: LiveSport; formation: Formation; lineup: Lineup; onSlot?: (i: number) => void; activeSlot?: number | null }) {
  const order = [...sport.positions].reverse().map((p) => p.id)
  const rows = order.map((pos) => formation.slots.map((slot, i) => ({ slot, i })).filter((x) => x.slot === pos)).filter((r) => r.length)
  const court = sport.id === 'basketball'
  return (
    <div
      className={`relative overflow-hidden rounded-xl p-4 ring-1 ring-line ${court ? 'bg-[linear-gradient(180deg,#5a3a1e,#3d2714)]' : 'bg-[repeating-linear-gradient(180deg,#254b3a_0_44px,#2a5441_44px_88px)]'}`}
    >
      <div className="pointer-events-none absolute inset-3 rounded-lg border border-white/15" />
      <div className="pointer-events-none absolute inset-x-3 top-1/2 border-t border-white/15" />
      <div className="relative flex flex-col gap-3">
        {rows.map((row, r) => (
          <div key={r} className="flex justify-center gap-2">
            {row.map(({ slot, i }) => {
              const a = lineup[i]
              const fit = a ? (a.positions[0] === slot ? 'ok' : a.positions.includes(slot) ? 'alt' : 'bad') : 'empty'
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!onSlot}
                  onClick={() => onSlot?.(i)}
                  className={`flex w-[clamp(64px,18%,104px)] flex-col items-center rounded-lg px-1 py-1.5 text-center ring-1 transition ${
                    activeSlot === i ? 'bg-gold/30 ring-gold' : a ? 'bg-ink/70 ring-white/15' : 'border border-dashed border-white/30 bg-ink/30 ring-transparent'
                  } ${onSlot ? 'hover:ring-gold' : ''}`}
                >
                  <PosBadge pos={slot} />
                  {a ? (
                    <>
                      <span className="mt-1 font-display text-lg font-extrabold leading-none">{a.rating}</span>
                      <span className="w-full truncate text-[11px] font-semibold leading-tight">{a.name.split(' ').slice(-1)[0]}</span>
                      {fit !== 'ok' && <span className={`text-[9px] font-bold uppercase ${fit === 'bad' ? 'text-loss' : 'text-gold-soft'}`}>{fit === 'bad' ? 'Out of pos' : 'Alt pos'}</span>}
                    </>
                  ) : (
                    <span className="mt-1 text-lg text-white/40">?</span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

const LABELS: { key: keyof typeof SCORE_WEIGHTS; label: string; hint: string }[] = [
  { key: 'quality', label: 'Player quality', hint: 'Average rating' },
  { key: 'balance', label: 'Positional balance', hint: 'Players in their natural positions' },
  { key: 'chemistry', label: 'Team chemistry', hint: 'Shared clubs and nations' },
  { key: 'tactics', label: 'Tactical fit', hint: 'No weak unit in the formation' },
  { key: 'efficiency', label: 'Budget efficiency', hint: 'Value for money' },
]

export function ScoreBreakdown({ score }: { score: SquadScore }) {
  return (
    <div className="space-y-2.5">
      {LABELS.filter((l) => l.key !== 'efficiency' || score.efficiency !== null).map((l) => {
        const v = (score[l.key] ?? 0) as number
        return (
          <div key={l.key}>
            <div className="flex justify-between text-sm">
              <span>
                {l.label} <span className="text-xs text-muted">· {Math.round(SCORE_WEIGHTS[l.key] * 100)}%</span>
              </span>
              <span className="font-display font-bold">{v}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-2">
              <div className="h-full rounded-full bg-gradient-to-r from-gold to-gold-soft" style={{ width: `${v}%` }} />
            </div>
          </div>
        )
      })}
      {score.notes.length > 0 && (
        <ul className="pt-1 text-xs text-muted">
          {score.notes.map((n) => (
            <li key={n}>• {n}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
