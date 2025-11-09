import { AlertTriangle, CheckCircle2, Circle } from 'lucide-react'
import { getCondition } from '../lib/sim'

export default function NO2Card({ value }: { value: number }) {
  const condition = getCondition(value)
  const color = condition === 'Safe' ? 'text-emerald-600' : condition === 'Moderate' ? 'text-amber-600' : 'text-red-600'
  const bg = condition === 'Safe' ? 'bg-emerald-50' : condition === 'Moderate' ? 'bg-amber-50' : 'bg-red-50'
  const Icon = condition === 'Safe' ? CheckCircle2 : condition === 'Moderate' ? Circle : AlertTriangle
  return (
    <div className={`card p-6 ${bg}`}>
      <div className="flex items-center gap-3">
        <Icon className={`h-6 w-6 ${color}`} />
        <div>
          <div className="text-sm text-slate-500">Current NO₂ Level</div>
          <div className="text-3xl font-bold">{value.toFixed(3)} ppm</div>
          <div className={`font-medium ${color}`}>{condition}</div>
        </div>
      </div>
    </div>
  )
}


