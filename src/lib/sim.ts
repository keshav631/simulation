export type Reading = {
  timestamp: number;
  no2ppm: number; // in ppm
};

export type Condition = 'Safe' | 'Moderate' | 'Hazardous'

export function generateNO2(): number {
  // 0.01 - 0.25 ppm; slightly bias toward lower values
  const r = Math.random() ** 1.3
  return clamp(0.01 + r * (0.25 - 0.01), 0.01, 0.25)
}

export function getCondition(no2ppm: number): Condition {
  if (no2ppm < 0.05) return 'Safe'
  if (no2ppm <= 0.15) return 'Moderate'
  return 'Hazardous'
}

export function compositionFromNO2(no2ppm: number) {
  // Base composition without NO2 influence
  let o2 = 0.21
  let n2 = 0.78
  let co2 = 0.01
  // Increase NO2 reduces O2 and N2 proportionally
  const no2Factor = scale(no2ppm, 0.01, 0.25)
  const reduce = 0.15 * no2Factor
  o2 = clamp(o2 - reduce * 0.6, 0.05, 0.30)
  n2 = clamp(n2 - reduce * 0.35, 0.60, 0.90)
  co2 = clamp(co2 + reduce * 0.25, 0.005, 0.05)
  let no2 = clamp(0.005 + no2Factor * 0.05, 0.005, 0.08)
  // normalize to 1
  const sum = o2 + n2 + co2 + no2
  return {
    O2: o2 / sum,
    N2: n2 / sum,
    CO2: co2 / sum,
    NO2: no2 / sum,
  }
}

export function saveReading(r: Reading) {
  const key = 'airsense-readings'
  const arr: Reading[] = JSON.parse(localStorage.getItem(key) || '[]')
  arr.unshift(r)
  const trimmed = arr.slice(0, 50)
  localStorage.setItem(key, JSON.stringify(trimmed))
}

export function loadReadings(): Reading[] {
  try {
    return JSON.parse(localStorage.getItem('airsense-readings') || '[]')
  } catch {
    return []
  }
}

function scale(v: number, min: number, max: number) {
  return Math.min(1, Math.max(0, (v - min) / (max - min)))
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}


