import { AlertTriangle } from 'lucide-react'

export default function Alert({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <div className="card border-red-200 bg-red-50 p-4 animate-pulse">
      <div className="flex items-center gap-3 text-red-700">
        <AlertTriangle className="h-5 w-5" />
        <div>
          <div className="font-semibold">Hazardous NO₂ Level Detected</div>
          <div className="text-sm">Take immediate safety measures and improve ventilation.</div>
        </div>
      </div>
      <audio autoPlay>
        <source src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABYAAABkYXRhBAAAAAAA" type="audio/wav" />
      </audio>
    </div>
  )
}


