import { Outlet, NavLink } from 'react-router-dom'
import { Atom, Activity, FileChartLine, Info, Waves } from 'lucide-react'

export default function App() {
  return (
    <div className="min-h-screen">
      <nav className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2 text-brand-700">
              <Waves className="h-6 w-6" />
              <span className="font-bold">AirSense</span>
              <span className="text-slate-400">NO₂ Monitor</span>
            </div>
            <div className="flex items-center gap-1 text-sm">
              <NavLink to="/" end className={({isActive}) => navCls(isActive)}>
                <Activity className="h-4 w-4" /> Dashboard
              </NavLink>
              <NavLink to="/separation" className={({isActive}) => navCls(isActive)}>
                <Atom className="h-4 w-4" /> Separation
              </NavLink>
              <NavLink to="/logs" className={({isActive}) => navCls(isActive)}>
                <FileChartLine className="h-4 w-4" /> Data Logs
              </NavLink>
              <NavLink to="/about" className={({isActive}) => navCls(isActive)}>
                <Info className="h-4 w-4" /> About
              </NavLink>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Outlet />
      </main>
      <footer className="py-8 text-center text-slate-500 text-sm">
        © {new Date().getFullYear()} AirSense Prototype
      </footer>
    </div>
  )
}

function navCls(active: boolean) {
  return `btn ${active ? 'text-brand-700' : 'text-slate-600 hover:text-brand-700'} gap-1`;
}


