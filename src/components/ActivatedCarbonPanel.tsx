import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import {
  AreaChart, Area, Bar, ComposedChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend, ReferenceLine
} from 'recharts'
import {
  AlertTriangle, Calendar, Package,
  RefreshCw, Settings, HelpCircle, TrendingDown, Activity
} from 'lucide-react'

// Types
export interface SensorData {
  timestamp: string
  no2_in_ppm: number
  no2_out_ppm: number
  flow_lpm: number
}

export interface FilterState {
  totalAdsorbed: number // mg
  filterCapacity: number // mg (default 50000 mg = 50g)
  cartridgeId: string
  lastReplacementDate: string
  acknowledgedAlerts: boolean
}

interface TimeSeriesData {
  time: string
  no2_in: number
  no2_out: number
  efficiency: number
  adsorbed: number
}

interface CumulativeData {
  time: string
  adsorbed: number
  cumulative: number
}

// Constants
const DEFAULT_FILTER_CAPACITY = 50000 // mg (50g)
const UPDATE_INTERVAL = 3000 // 3 seconds
const TIME_WINDOW_MINUTES = 60
const LOW_CAPACITY_THRESHOLD = 25 // %
const CRITICAL_CAPACITY_THRESHOLD = 10 // %
const LOW_EFFICIENCY_THRESHOLD = 70 // %

// Simulated WebSocket/REST data generator
function generateSensorData(): SensorData {
  const baseNo2In = 0.05 + Math.random() * 0.15 // 0.05 - 0.20 ppm
  const efficiency = 0.75 + Math.random() * 0.20 // 75-95% efficiency
  const no2Out = baseNo2In * (1 - efficiency)
  const flow = 40 + Math.random() * 15 // 40-55 L/min

  return {
    timestamp: new Date().toISOString(),
    no2_in_ppm: Number(baseNo2In.toFixed(4)),
    no2_out_ppm: Number(no2Out.toFixed(4)),
    flow_lpm: Number(flow.toFixed(2))
  }
}

// Calculation functions
function calculateAdsorbedMass(
  no2In: number,
  no2Out: number,
  flowLpm: number,
  dtMinutes: number
): number {
  // NO2_adsorbed (mg) = (NO2_in - NO2_out) * conversion_factor * flow * dt
  // Convert ppm to mg/m³: 1 ppm NO₂ ≈ 1.88 mg/m³ at 25°C, 1 atm
  // Flow is in L/min, convert to m³/min: 1 L = 0.001 m³
  // Formula: mass = concentration_diff (ppm) * 1.88 (mg/m³ per ppm) * flow (L/min) * 0.001 (m³/L) * dt (min)
  const ppmToMgPerM3 = 1.88 // mg/m³ per ppm at 25°C
  const litersToCubicMeters = 0.001
  const concentrationDiffPpm = no2In - no2Out
  const concentrationDiffMgPerM3 = concentrationDiffPpm * ppmToMgPerM3
  const volumeM3 = flowLpm * litersToCubicMeters * dtMinutes
  const adsorbed = concentrationDiffMgPerM3 * volumeM3 // mg
  return Math.max(0, adsorbed)
}

function calculateEfficiency(no2In: number, no2Out: number): number {
  if (no2In === 0) return 0
  return ((no2In - no2Out) / no2In) * 100
}

function calculateRemainingCapacity(
  totalAdsorbed: number,
  filterCapacity: number
): number {
  return Math.max(0, 100 * (1 - totalAdsorbed / filterCapacity))
}

function estimateDaysLeft(
  totalAdsorbed: number,
  filterCapacity: number,
  recentRate: number // mg per day
): number {
  if (recentRate <= 0) return Infinity
  const remaining = filterCapacity - totalAdsorbed
  return Math.max(0, remaining / recentRate)
}

function getHealthStatus(remainingCapacity: number, efficiency: number): {
  status: 'Healthy' | 'Low' | 'Critical'
  color: string
  bgColor: string
} {
  if (remainingCapacity < CRITICAL_CAPACITY_THRESHOLD || efficiency < LOW_EFFICIENCY_THRESHOLD) {
    return { status: 'Critical', color: 'text-red-600', bgColor: 'bg-red-50' }
  }
  if (remainingCapacity < LOW_CAPACITY_THRESHOLD) {
    return { status: 'Low', color: 'text-amber-600', bgColor: 'bg-amber-50' }
  }
  return { status: 'Healthy', color: 'text-emerald-600', bgColor: 'bg-emerald-50' }
}

export default function ActivatedCarbonPanel() {
  const [sensorData, setSensorData] = useState<SensorData[]>([])
  const [filterState, setFilterState] = useState<FilterState>(() => {
    const saved = localStorage.getItem('filter-state')
    if (saved) {
      return JSON.parse(saved)
    }
    return {
      totalAdsorbed: 0,
      filterCapacity: DEFAULT_FILTER_CAPACITY,
      cartridgeId: `CAR-${Date.now().toString(36).toUpperCase()}`,
      lastReplacementDate: new Date().toISOString().split('T')[0],
      acknowledgedAlerts: false
    }
  })
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData[]>([])
  const [cumulativeData, setCumulativeData] = useState<CumulativeData[]>([])
  const [showSettings, setShowSettings] = useState(false)
  const [lastUpdateTime, setLastUpdateTime] = useState<Date | null>(null)
  
  // Use refs to track values within the interval closure
  const totalAdsorbedRef = useRef(filterState.totalAdsorbed)
  const lastDataRef = useRef<SensorData | null>(null)

  // Load state from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('filter-state')
    if (saved) {
      const loaded = JSON.parse(saved)
      setFilterState(loaded)
      totalAdsorbedRef.current = loaded.totalAdsorbed
    }
  }, [])

  // Save state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('filter-state', JSON.stringify(filterState))
    totalAdsorbedRef.current = filterState.totalAdsorbed
  }, [filterState])


  // Real-time data simulation
  useEffect(() => {
    const interval = setInterval(() => {
      const newData = generateSensorData()
      const now = new Date()
      setLastUpdateTime(now)

      // Calculate adsorbed mass for this interval
      if (lastDataRef.current) {
        const prevTime = new Date(lastDataRef.current.timestamp).getTime()
        const currTime = new Date(newData.timestamp).getTime()
        const dtMinutes = (currTime - prevTime) / (1000 * 60)

        const adsorbed = calculateAdsorbedMass(
          newData.no2_in_ppm,
          newData.no2_out_ppm,
          newData.flow_lpm,
          dtMinutes
        )

        // Update cumulative reference
        totalAdsorbedRef.current += adsorbed

        // Update filter state with new adsorbed mass
        setFilterState(prev => ({
          ...prev,
          totalAdsorbed: totalAdsorbedRef.current
        }))

        // Update time series
        const efficiency = calculateEfficiency(newData.no2_in_ppm, newData.no2_out_ppm)
        setTimeSeriesData(prev => {
          const updated = [...prev, {
            time: now.toLocaleTimeString(),
            no2_in: newData.no2_in_ppm,
            no2_out: newData.no2_out_ppm,
            efficiency,
            adsorbed
          }]
          return updated.slice(-120) // Last 60 minutes at 3s intervals
        })

        // Update cumulative data
        setCumulativeData(prev => {
          const updated = [...prev, {
            time: now.toLocaleTimeString(),
            adsorbed,
            cumulative: totalAdsorbedRef.current
          }]
          return updated.slice(-120)
        })
      } else {
        // First data point
        const efficiency = calculateEfficiency(newData.no2_in_ppm, newData.no2_out_ppm)
        setTimeSeriesData([{
          time: now.toLocaleTimeString(),
          no2_in: newData.no2_in_ppm,
          no2_out: newData.no2_out_ppm,
          efficiency,
          adsorbed: 0
        }])
        setCumulativeData([{
          time: now.toLocaleTimeString(),
          adsorbed: 0,
          cumulative: totalAdsorbedRef.current
        }])
      }

      // Update sensor data
      setSensorData(prev => {
        const updated = [...prev, newData]
        lastDataRef.current = newData
        // Keep only last 60 minutes of data (assuming 3s interval = 1200 points max)
        return updated.slice(-1200)
      })
    }, UPDATE_INTERVAL)

    // Initialize with first data point
    const initialData = generateSensorData()
    lastDataRef.current = initialData
    setSensorData([initialData])
    setLastUpdateTime(new Date())

    return () => clearInterval(interval)
  }, []) // Empty dependency array - only run once on mount

  // Calculate metrics
  const currentEfficiency = useMemo(() => {
    if (sensorData.length === 0) return 0
    const latest = sensorData[sensorData.length - 1]
    return calculateEfficiency(latest.no2_in_ppm, latest.no2_out_ppm)
  }, [sensorData])

  const remainingCapacity = useMemo(() => {
    return calculateRemainingCapacity(filterState.totalAdsorbed, filterState.filterCapacity)
  }, [filterState.totalAdsorbed, filterState.filterCapacity])

  const healthStatus = useMemo(() => {
    return getHealthStatus(remainingCapacity, currentEfficiency)
  }, [remainingCapacity, currentEfficiency])

  const daysLeft = useMemo(() => {
    if (cumulativeData.length < 2) return Infinity
    // Calculate recent adsorption rate (last 10 data points)
    const recent = cumulativeData.slice(-10)
    const totalRecent = recent.reduce((sum, d) => sum + d.adsorbed, 0)
    const timeSpan = (UPDATE_INTERVAL * 10) / (1000 * 60 * 60 * 24) // days
    const ratePerDay = totalRecent / timeSpan
    return estimateDaysLeft(filterState.totalAdsorbed, filterState.filterCapacity, ratePerDay)
  }, [cumulativeData, filterState.totalAdsorbed, filterState.filterCapacity])

  const needsMaintenance = useMemo(() => {
    return remainingCapacity < LOW_CAPACITY_THRESHOLD || currentEfficiency < LOW_EFFICIENCY_THRESHOLD
  }, [remainingCapacity, currentEfficiency])

  // Action handlers
  const handleCreateMaintenanceTicket = useCallback(() => {
    alert(`Maintenance ticket created for cartridge ${filterState.cartridgeId}\nRemaining capacity: ${remainingCapacity.toFixed(1)}%\nEfficiency: ${currentEfficiency.toFixed(1)}%`)
  }, [filterState.cartridgeId, remainingCapacity, currentEfficiency])

  const handleAcknowledgeAlert = useCallback(() => {
    setFilterState(prev => ({ ...prev, acknowledgedAlerts: true }))
  }, [])

  const handleCalibrateSensors = useCallback(() => {
    alert('Calibration initiated. Please follow on-device instructions.')
  }, [])

  const handleReplaceCartridge = useCallback(() => {
    if (confirm('Reset filter state? This will clear all adsorbed mass data.')) {
      totalAdsorbedRef.current = 0
      lastDataRef.current = null
      setFilterState({
        totalAdsorbed: 0,
        filterCapacity: filterState.filterCapacity,
        cartridgeId: `CAR-${Date.now().toString(36).toUpperCase()}`,
        lastReplacementDate: new Date().toISOString().split('T')[0],
        acknowledgedAlerts: false
      })
      setSensorData([])
      setTimeSeriesData([])
      setCumulativeData([])
    }
  }, [filterState.filterCapacity])

  const handleUpdateCapacity = useCallback((newCapacity: number) => {
    setFilterState(prev => ({ ...prev, filterCapacity: newCapacity }))
    setShowSettings(false)
  }, [])

  // Format tooltip content
  const formatTooltip = (value: number, name: string) => {
    if (name === 'efficiency') return [`${value.toFixed(2)}%`, 'Efficiency']
    if (name === 'no2_in' || name === 'no2_out') return [`${value.toFixed(4)} ppm`, name === 'no2_in' ? 'NO₂ Inlet' : 'NO₂ Outlet']
    if (name === 'adsorbed') return [`${value.toFixed(2)} mg`, 'Adsorbed']
    if (name === 'cumulative') return [`${value.toFixed(2)} mg`, 'Cumulative']
    return [value, name]
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-brand-800">Activated Carbon Filter Monitor</h2>
          <p className="text-slate-500">Real-time adsorption performance and NO₂ removal efficiency</p>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdateTime && (
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Activity className="h-3 w-3" />
              Last update: {lastUpdateTime.toLocaleTimeString()}
            </span>
          )}
          <button
            className="btn btn-outline"
            onClick={() => setShowSettings(!showSettings)}
          >
            <Settings className="h-4 w-4" />
            Settings
          </button>
        </div>
      </header>

      {/* Maintenance Alert */}
      {needsMaintenance && !filterState.acknowledgedAlerts && (
        <div className="card border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
              <div>
                <div className="font-semibold">Maintenance Recommended</div>
                <div className="text-sm">
                  {remainingCapacity < LOW_CAPACITY_THRESHOLD && `Filter capacity: ${remainingCapacity.toFixed(1)}%`}
                  {remainingCapacity < LOW_CAPACITY_THRESHOLD && currentEfficiency < LOW_EFFICIENCY_THRESHOLD && ' • '}
                  {currentEfficiency < LOW_EFFICIENCY_THRESHOLD && `Efficiency: ${currentEfficiency.toFixed(1)}%`}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button className="btn btn-primary" onClick={handleCreateMaintenanceTicket}>
                Create Ticket
              </button>
              <button className="btn btn-outline" onClick={handleAcknowledgeAlert}>
                Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Remaining Capacity Card */}
        <div className={`card p-6 ${healthStatus.bgColor}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Remaining Capacity</span>
            <Package className={`h-5 w-5 ${healthStatus.color}`} />
          </div>
          <div className={`text-3xl font-bold mb-1 ${healthStatus.color}`}>
            {remainingCapacity.toFixed(1)}%
          </div>
          <div className="text-sm text-slate-500">
            {((filterState.filterCapacity - filterState.totalAdsorbed) / 1000).toFixed(2)}g / {(filterState.filterCapacity / 1000).toFixed(2)}g
          </div>
          <div className="mt-3 w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className={`h-2 transition-all ${
                remainingCapacity >= 50 ? 'bg-emerald-500' :
                remainingCapacity >= 25 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${remainingCapacity}%` }}
            />
          </div>
          <div className="mt-2 flex items-center gap-1">
            <span className={`text-xs font-medium ${healthStatus.color}`}>
              {healthStatus.status}
            </span>
          </div>
        </div>

        {/* Efficiency Card */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Removal Efficiency</span>
            <TrendingDown className="h-5 w-5 text-brand-600" />
          </div>
          <div className="text-3xl font-bold text-brand-700 mb-1">
            {currentEfficiency.toFixed(1)}%
          </div>
          <div className="text-sm text-slate-500">
            {sensorData.length > 0 && (
              <>
                In: {sensorData[sensorData.length - 1].no2_in_ppm.toFixed(4)} ppm
                {' → '}
                Out: {sensorData[sensorData.length - 1].no2_out_ppm.toFixed(4)} ppm
              </>
            )}
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs text-slate-500">
            <HelpCircle className="h-3 w-3" />
            <span>Efficiency = (C_in - C_out) / C_in × 100%</span>
          </div>
        </div>

        {/* Total Adsorbed Card */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Total NO₂ Adsorbed</span>
            <Activity className="h-5 w-5 text-eco-600" />
          </div>
          <div className="text-3xl font-bold text-eco-700 mb-1">
            {(filterState.totalAdsorbed / 1000).toFixed(2)}g
          </div>
          <div className="text-sm text-slate-500">
            {filterState.totalAdsorbed.toFixed(0)} mg
          </div>
          <div className="mt-3 text-xs text-slate-500">
            Cartridge: {filterState.cartridgeId}
          </div>
        </div>

        {/* Days Left Card */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Estimated Days Left</span>
            <Calendar className="h-5 w-5 text-slate-600" />
          </div>
          <div className="text-3xl font-bold text-slate-700 mb-1">
            {isFinite(daysLeft) ? daysLeft.toFixed(1) : '∞'}
          </div>
          <div className="text-sm text-slate-500">
            Based on recent rate
          </div>
          <div className="mt-3 text-xs text-slate-500">
            Last replaced: {new Date(filterState.lastReplacementDate).toLocaleDateString()}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Live Chart: NO₂ Inlet/Outlet and Efficiency */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">NO₂ Inlet/Outlet & Efficiency</h3>
            <span className="text-xs text-slate-500">Live data</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  yAxisId="left"
                  label={{ value: 'NO₂ (ppm)', angle: -90, position: 'insideLeft' }}
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  label={{ value: 'Efficiency (%)', angle: 90, position: 'insideRight' }}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip formatter={formatTooltip} />
                <Legend />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="no2_in"
                  stroke="#ef4444"
                  fill="#ef4444"
                  fillOpacity={0.4}
                  name="NO₂ Inlet"
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="no2_out"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.4}
                  name="NO₂ Outlet"
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="efficiency"
                  stroke="#3fa3ff"
                  fill="none"
                  strokeWidth={2}
                  name="Efficiency"
                />
                <ReferenceLine
                  yAxisId="right"
                  y={LOW_EFFICIENCY_THRESHOLD}
                  stroke="#f59e0b"
                  strokeDasharray="5 5"
                  label={{ value: 'Low Efficiency', position: 'right' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Cumulative Adsorption Chart */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Cumulative Adsorption</h3>
            <span className="text-xs text-slate-500">Per interval & cumulative</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={cumulativeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  yAxisId="left"
                  label={{ value: 'Adsorbed (mg)', angle: -90, position: 'insideLeft' }}
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  label={{ value: 'Cumulative (mg)', angle: 90, position: 'insideRight' }}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip formatter={formatTooltip} />
                <Legend />
                <Bar yAxisId="left" dataKey="adsorbed" fill="#3fa3ff" fillOpacity={0.6} name="Adsorbed per interval" />
                <Line yAxisId="right" type="monotone" dataKey="cumulative" stroke="#10b981" strokeWidth={2} dot={false} name="Cumulative total" />
                <ReferenceLine
                  yAxisId="right"
                  y={filterState.filterCapacity}
                  stroke="#ef4444"
                  strokeDasharray="5 5"
                  label={{ value: 'Capacity Limit', position: 'top' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Filter Management</h3>
            <p className="text-sm text-slate-500">Actions and maintenance</p>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-outline" onClick={handleCalibrateSensors}>
              <Settings className="h-4 w-4" />
              Calibrate Sensors
            </button>
            <button className="btn btn-outline" onClick={handleReplaceCartridge}>
              <RefreshCw className="h-4 w-4" />
              Replace Cartridge
            </button>
            {needsMaintenance && (
              <button className="btn btn-primary" onClick={handleCreateMaintenanceTicket}>
                <AlertTriangle className="h-4 w-4" />
                Create Maintenance Ticket
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card p-6 max-w-md w-full mx-4">
            <h3 className="font-semibold text-lg mb-4">Filter Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Filter Capacity (mg)
                </label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  value={filterState.filterCapacity}
                  onChange={(e) => handleUpdateCapacity(Number(e.target.value))}
                />
                <p className="text-xs text-slate-500 mt-1">
                  Default: 50,000 mg (50g)
                </p>
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  className="btn btn-outline"
                  onClick={() => setShowSettings(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

