import { useEffect, useMemo, useState } from 'react'
import { loadReadings, getCondition, Reading } from '../lib/sim'
import { Download } from 'lucide-react'

export default function Logs() {
  const [rows, setRows] = useState<Reading[]>([])

  useEffect(() => {
    const r = loadReadings()
    setRows(r.slice(0, 10))
  }, [])

  const csv = useMemo(() => toCSV(rows), [rows])

  function download() {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `airsense_logs_${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-brand-800">Data Logs</h1>
        <button className="btn btn-primary" onClick={download} disabled={!rows.length}>
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>
      <div className="card overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left px-4 py-2">Time</th>
              <th className="text-left px-4 py-2">NO₂ (ppm)</th>
              <th className="text-left px-4 py-2">Condition</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="px-4 py-2">{new Date(r.timestamp).toLocaleString()}</td>
                <td className="px-4 py-2">{r.no2ppm.toFixed(3)}</td>
                <td className="px-4 py-2">{getCondition(r.no2ppm)}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={3}>No logs yet. Visit Dashboard to generate readings.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function toCSV(rows: Reading[]) {
  const header = 'timestamp,no2ppm,condition\n'
  const body = rows.map(r => `${new Date(r.timestamp).toISOString()},${r.no2ppm.toFixed(3)},${getCondition(r.no2ppm)}`).join('\n')
  return header + body
}


