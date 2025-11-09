import { useEffect, useMemo, useRef, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import NO2Card from '../components/NO2Card'
import Alert from '../components/Alert'
import Gauge from '../components/Gauge'
import ActivatedCarbonPanel from '../components/ActivatedCarbonPanel'
import { compositionFromNO2, generateNO2, getCondition, saveReading } from '../lib/sim'

export default function Dashboard() {
  const [no2, setNo2] = useState<number>(generateNO2())
  const [data, setData] = useState<{ time: string, no2: number }[]>([])
  const timer = useRef<number | null>(null)

  useEffect(() => {
    // initialize series
    const now = Date.now()
    const init = Array.from({ length: 10 }).map((_, i) => {
      const t = new Date(now - (10 - i) * 2000)
      return { time: t.toLocaleTimeString(), no2: generateNO2() }
    })
    setData(init)
  }, [])

  useEffect(() => {
    timer.current = window.setInterval(() => {
      const value = generateNO2()
      setNo2(value)
      setData(prev => {
        const next = [...prev, { time: new Date().toLocaleTimeString(), no2: value }]
        return next.slice(-20)
      })
      saveReading({ timestamp: Date.now(), no2ppm: value })
    }, 2000)
    return () => { if (timer.current) window.clearInterval(timer.current) }
  }, [])

  const comp = useMemo(() => {
    const c = compositionFromNO2(no2)
    return [
      { name: 'O₂', value: Number((c.O2 * 100).toFixed(1)) },
      { name: 'N₂', value: Number((c.N2 * 100).toFixed(1)) },
      { name: 'CO₂', value: Number((c.CO2 * 100).toFixed(1)) },
      { name: 'NO₂', value: Number((c.NO2 * 100).toFixed(1)) },
    ]
  }, [no2])

  const COLORS = ['#3fa3ff', '#10b981', '#6b7280', '#ef4444']
  const cond = getCondition(no2)

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-800">AirSense – NO₂ Detection Dashboard</h1>
          <p className="text-slate-500">Real-time simulated NO₂ monitoring and gas composition</p>
        </div>
      </header>

      <Alert show={cond === 'Hazardous'} />

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 card p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold">NO₂ Concentration (ppm)</h2>
            <span className="text-xs text-slate-500">updates every 2s</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" hide/>
                <YAxis domain={[0, 0.26]} ticks={[0,0.05,0.1,0.15,0.2,0.25]} />
                <Tooltip formatter={(v:number) => v.toFixed(3) + ' ppm'} />
                <Line type="monotone" dataKey="no2" stroke="#3fa3ff" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="space-y-4">
          <NO2Card value={no2} />
          <Gauge value={no2} />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-4">
          <h2 className="font-semibold mb-2">Gas Composition</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie dataKey="value" data={comp} cx="50%" cy="50%" outerRadius={90} label>
                  {comp.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip formatter={(v:number) => v.toFixed(1) + '%'} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-4">
          <h2 className="font-semibold mb-2">Notes</h2>
          <ul className="list-disc pl-5 text-slate-600 text-sm space-y-1">
            <li>Values are simulated between 0.01–0.25 ppm.</li>
            <li>Higher NO₂ leads to lower O₂ and N₂ in composition.</li>
            <li>Alerts trigger when NO₂ exceeds 0.15 ppm.</li>
          </ul>
        </div>
      </div>

      {/* Activated Carbon Filter Panel */}
      <div className="mt-8 border-t border-slate-200 pt-8">
        <ActivatedCarbonPanel />
      </div>
    </div>
  )
}


