import { useEffect, useState } from 'react'
import { Atom, Play, RefreshCw } from 'lucide-react'

type Phase = 'idle' | 'running' | 'done'

export default function Separation() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState(0)
  const [mix, setMix] = useState([
    { name: 'O₂', value: 40 },
    { name: 'N₂', value: 30 },
    { name: 'CO₂', value: 20 },
    { name: 'NO₂', value: 10 },
  ])

  useEffect(() => {
    if (phase !== 'running') return
    setProgress(0)
    const timer = window.setInterval(() => {
      setProgress(p => {
        const n = Math.min(100, p + 5)
        if (n === 100) {
          window.clearInterval(timer)
          setPhase('done')
          setMix(shuffleProportions())
        }
        return n
      })
    }, 200)
    return () => window.clearInterval(timer)
  }, [phase])

  function start() {
    setPhase('running')
  }

  function reset() {
    setPhase('idle')
    setProgress(0)
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <Atom className="h-6 w-6 text-brand-700" />
        <h1 className="text-2xl font-bold text-brand-800">Gas Separation Simulation</h1>
      </header>

      <div className="card p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-semibold">Gas Splitting Process</div>
            <div className="text-sm text-slate-500">Virtual chamber animation and separation progress</div>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary" onClick={start} disabled={phase==='running'}>
              <Play className="h-4 w-4" /> Start Simulation
            </button>
            <button className="btn btn-outline" onClick={reset}>
              <RefreshCw className="h-4 w-4" /> Reset
            </button>
          </div>
        </div>

        <div className="mt-6 grid md:grid-cols-2 gap-6">
          <div className="relative h-64 card p-4 overflow-hidden flex items-center justify-center">
            {/* Simple animation: moving bubbles */}
            <div className="absolute inset-0">
              {Array.from({ length: 16 }).map((_, i) => (
                <span
                  key={i}
                  className="absolute inline-block rounded-full bg-brand-500/20 animate-[float_6s_ease-in-out_infinite]"
                  style={{
                    width: 8 + (i % 4) * 6,
                    height: 8 + (i % 4) * 6,
                    top: `${(i * 13) % 90}%`,
                    left: `${(i * 23) % 90}%`,
                    animationDelay: `${(i % 5) * 0.4}s`
                  }}
                />
              ))}
            </div>
            <div className="relative">
              <div className="w-56 h-56 rounded-full border-4 border-brand-200 flex items-center justify-center">
                <div className="w-40 h-40 rounded-full bg-eco-500/10 border border-eco-500/40" />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-slate-600">{phase === 'running' ? 'Separating…' : phase === 'done' ? 'Separated' : 'Idle'}</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Progress</span>
                <span className="font-medium">{progress}%</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-3 bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {mix.map((g) => (
                <div key={g.name} className="card p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{g.name}</span>
                    <span className="text-slate-500 text-sm">{g.value}%</span>
                  </div>
                  <div className="mt-2 w-full h-2 bg-slate-100 rounded">
                    <div className="h-2 rounded bg-eco-500" style={{ width: `${g.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes float { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-10px) } }
      `}</style>
    </div>
  )
}

function shuffleProportions() {
  // random but normalized percentages that resemble separation outcome
  const vals = [
    35 + Math.random() * 15, // O2 35-50
    25 + Math.random() * 15, // N2 25-40
    10 + Math.random() * 10, // CO2 10-20
    5 + Math.random() * 10,  // NO2 5-15
  ]
  const s = vals.reduce((a, b) => a + b, 0)
  return [
    { name: 'O₂', value: Math.round((vals[0] / s) * 100) },
    { name: 'N₂', value: Math.round((vals[1] / s) * 100) },
    { name: 'CO₂', value: Math.round((vals[2] / s) * 100) },
    { name: 'NO₂', value: Math.round((vals[3] / s) * 100) },
  ]
}


