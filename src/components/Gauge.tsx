import { getCondition } from '../lib/sim'

export default function Gauge({ value }: { value: number }) {
  const pct = Math.min(100, Math.max(0, ((value - 0.01) / (0.25 - 0.01)) * 100))
  const condition = getCondition(value)
  const color = condition === 'Safe' ? '#10b981' : condition === 'Moderate' ? '#f59e0b' : '#ef4444'
  return (
    <div className="card p-4 flex flex-col items-center">
      <div className="text-sm text-slate-500">NO₂ Level</div>
      <svg viewBox="0 0 120 70" className="w-48 h-28">
        <defs>
          <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981"/>
            <stop offset="60%" stopColor="#f59e0b"/>
            <stop offset="100%" stopColor="#ef4444"/>
          </linearGradient>
        </defs>
        <path d="M10,60 A50,50 0 0,1 110,60" fill="none" stroke="url(#g)" strokeWidth="12" strokeLinecap="round"/>
        <line x1="60" y1="60" x2={String(60 + 45 * Math.cos(Math.PI * (1 - pct/100)))} y2={String(60 - 45 * Math.sin(Math.PI * (1 - pct/100)))} stroke={color} strokeWidth="3" strokeLinecap="round"/>
      </svg>
      <div className="text-xl font-semibold">{value.toFixed(3)} ppm</div>
      <div className="text-slate-500 text-sm">{condition}</div>
    </div>
  )
}


