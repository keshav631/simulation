/**
 * Sensor Service
 * 
 * This service handles communication with real sensors or simulates data
 * depending on configuration. In production, replace simulation with actual
 * API calls to your backend server.
 * 
 * Data Flow:
 * ESP32 (Hardware) → Backend Server → This Frontend App
 */

// Configuration - Set these via environment variables
const USE_SIMULATION = import.meta.env.VITE_USE_SIMULATION !== 'false' // Default to true
const SENSOR_API_URL = import.meta.env.VITE_SENSOR_API_URL || 'http://localhost:3000/api'
const WEBSOCKET_URL = import.meta.env.VITE_WEBSOCKET_URL || 'ws://localhost:3000'

// Types
export interface SensorReading {
  timestamp: string
  no2_in_ppm: number
  no2_out_ppm: number
  flow_lpm: number
}

export interface NO2Reading {
  timestamp: number
  no2ppm: number
}

/**
 * Fetch latest sensor reading from backend API
 * This is used when ESP32 sends data via HTTP REST API
 */
export async function fetchSensorReading(): Promise<SensorReading> {
  if (USE_SIMULATION) {
    // Fallback to simulation if no backend available
    return generateSimulatedSensorData()
  }

  try {
    const response = await fetch(`${SENSOR_API_URL}/sensors/latest`)
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    const data = await response.json()
    return {
      timestamp: data.timestamp || new Date().toISOString(),
      no2_in_ppm: data.no2_in_ppm,
      no2_out_ppm: data.no2_out_ppm,
      flow_lpm: data.flow_lpm
    }
  } catch (error) {
    console.error('Failed to fetch sensor data, falling back to simulation:', error)
    return generateSimulatedSensorData()
  }
}

/**
 * Fetch latest NO₂ reading (for main dashboard)
 */
export async function fetchNO2Reading(): Promise<NO2Reading> {
  if (USE_SIMULATION) {
    return {
      timestamp: Date.now(),
      no2ppm: generateSimulatedNO2()
    }
  }

  try {
    const response = await fetch(`${SENSOR_API_URL}/sensors/no2/latest`)
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    const data = await response.json()
    return {
      timestamp: Date.parse(data.timestamp),
      no2ppm: data.no2ppm
    }
  } catch (error) {
    console.error('Failed to fetch NO₂ data, falling back to simulation:', error)
    return {
      timestamp: Date.now(),
      no2ppm: generateSimulatedNO2()
    }
  }
}

/**
 * Create WebSocket connection for real-time sensor updates
 * ESP32 or backend server can push data in real-time via WebSocket
 */
export function createSensorWebSocket(
  onMessage: (data: SensorReading) => void,
  onError?: (error: Event) => void
): WebSocket | null {
  if (USE_SIMULATION) {
    console.log('WebSocket simulation: Using polling instead')
    return null
  }

  try {
    const ws = new WebSocket(WEBSOCKET_URL)
    
    ws.onopen = () => {
      console.log('WebSocket connected to sensor server')
      // Subscribe to sensor data topic
      ws.send(JSON.stringify({ type: 'subscribe', topic: 'sensors' }))
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'sensor-reading') {
          onMessage({
            timestamp: data.timestamp,
            no2_in_ppm: data.no2_in_ppm,
            no2_out_ppm: data.no2_out_ppm,
            flow_lpm: data.flow_lpm
          })
        }
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error)
      }
    }

    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
      if (onError) onError(error)
    }

    ws.onclose = () => {
      console.log('WebSocket disconnected')
    }

    return ws
  } catch (error) {
    console.error('Failed to create WebSocket connection:', error)
    return null
  }
}

/**
 * Send sensor reading to backend (if ESP32 sends data directly to frontend)
 * Note: In production, ESP32 should send directly to backend, not frontend
 */
export async function sendSensorReading(reading: SensorReading): Promise<boolean> {
  if (USE_SIMULATION) {
    return false // Don't send in simulation mode
  }

  try {
    const response = await fetch(`${SENSOR_API_URL}/sensors/reading`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(reading)
    })
    return response.ok
  } catch (error) {
    console.error('Failed to send sensor reading:', error)
    return false
  }
}

// Simulation functions (fallback when no real sensors available)
function generateSimulatedSensorData(): SensorReading {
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

function generateSimulatedNO2(): number {
  const r = Math.random() ** 1.3
  return Math.min(0.25, Math.max(0.01, 0.01 + r * (0.25 - 0.01)))
}

/**
 * Health check - test if backend server is available
 */
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${SENSOR_API_URL}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000) // 5 second timeout
    })
    return response.ok
  } catch (error) {
    return false
  }
}

