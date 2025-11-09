# Sensor Data Flow Architecture

## Overview
This document explains how real sensor data flows from hardware sensors to the web application.

## Complete Data Flow Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    HARDWARE LAYER                                │
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐     │
│  │  NO₂ Sensor  │    │  Flow Sensor │    │  Temperature │     │
│  │  (Inlet)     │    │              │    │  Sensor      │     │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘     │
│         │                   │                   │              │
│         └───────────────────┴───────────────────┘              │
│                           │                                    │
│                    ┌──────▼───────┐                            │
│                    │    ESP32     │                            │
│                    │ Microcontroller│                           │
│                    │  (WiFi/Serial) │                           │
│                    └──────┬───────┘                            │
└───────────────────────────┼────────────────────────────────────┘
                            │
                            │ WiFi / Ethernet / Serial
                            │
┌───────────────────────────▼────────────────────────────────────┐
│                    COMMUNICATION LAYER                          │
│                                                                 │
│  Option 1: Direct HTTP REST API                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  ESP32 → HTTP POST → Backend Server (Node.js/Python)     │  │
│  │  Example: POST /api/sensors/reading                       │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  Option 2: WebSocket (Real-time)                               │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  ESP32 → WebSocket Client → WebSocket Server             │  │
│  │  Example: ws://backend.example.com/sensors               │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  Option 3: MQTT (IoT Standard)                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  ESP32 → MQTT Client → MQTT Broker (Mosquitto/AWS IoT)   │  │
│  │  Topic: airsense/no2/filter-001                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
└───────────────────────────┬────────────────────────────────────┘
                            │
                            │ HTTP / WebSocket / MQTT
                            │
┌───────────────────────────▼────────────────────────────────────┐
│                    BACKEND SERVER LAYER                         │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Backend Server (Node.js/Express, Python/Flask, etc.)    │  │
│  │                                                           │  │
│  │  • Receives sensor data                                  │  │
│  │  • Validates data                                        │  │
│  │  • Stores in database (PostgreSQL, MongoDB, InfluxDB)    │  │
│  │  • Broadcasts to connected clients                       │  │
│  │  • Provides REST API endpoints                           │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  Database Examples:                                             │
│  • PostgreSQL - Structured data storage                        │
│  • InfluxDB - Time-series data (ideal for sensors)             │
│  • MongoDB - Flexible document storage                         │
│                                                                 │
└───────────────────────────┬────────────────────────────────────┘
                            │
                            │ HTTP REST API / WebSocket
                            │
┌───────────────────────────▼────────────────────────────────────┐
│                    FRONTEND LAYER (This Project)                │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  React Application (airsense-no2)                        │  │
│  │                                                           │  │
│  │  • Fetches data from backend API                         │  │
│  │  • WebSocket connection for real-time updates            │  │
│  │  • Displays data in Dashboard                            │  │
│  │  • Shows Activated Carbon Filter status                  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Data Sources in Practice

### 1. ESP32 Microcontroller

**What it does:**
- Reads analog/digital signals from sensors
- Converts sensor readings to digital values
- Sends data over WiFi/Ethernet to backend server
- Can run HTTP client, WebSocket client, or MQTT client

**Typical ESP32 Code Structure:**
```cpp
// ESP32 Arduino Code Example
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// Sensor pins
#define NO2_SENSOR_PIN A0
#define FLOW_SENSOR_PIN A1

// WiFi credentials
const char* ssid = "YourWiFi";
const char* password = "YourPassword";
const char* serverURL = "http://your-backend.com/api/sensors/reading";

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(1000);
    Serial.println("Connecting to WiFi...");
  }
}

void loop() {
  // Read sensors
  float no2_in = readNO2Sensor(NO2_SENSOR_PIN);
  float no2_out = readNO2Sensor(NO2_SENSOR_PIN_2);
  float flow = readFlowSensor(FLOW_SENSOR_PIN);
  
  // Create JSON payload
  JsonDocument doc;
  doc["timestamp"] = millis();
  doc["no2_in_ppm"] = no2_in;
  doc["no2_out_ppm"] = no2_out;
  doc["flow_lpm"] = flow;
  
  // Send to backend
  HTTPClient http;
  http.begin(serverURL);
  http.addHeader("Content-Type", "application/json");
  http.POST(doc.as<String>());
  http.end();
  
  delay(3000); // Send every 3 seconds
}
```

### 2. Backend Server

**Options:**
- **Node.js/Express** - JavaScript, easy integration
- **Python/Flask/FastAPI** - Good for data processing
- **Go/Chi** - High performance
- **Rust/Axum** - Maximum performance

**Backend Responsibilities:**
- Receive sensor data from ESP32
- Validate and sanitize data
- Store in database
- Provide REST API endpoints
- WebSocket server for real-time updates
- MQTT broker (if using MQTT)

**Example Backend Endpoint:**
```javascript
// Node.js/Express example
app.post('/api/sensors/reading', async (req, res) => {
  const { timestamp, no2_in_ppm, no2_out_ppm, flow_lpm } = req.body;
  
  // Validate data
  if (!no2_in_ppm || !no2_out_ppm || !flow_lpm) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  // Store in database
  await db.sensorReadings.create({
    timestamp: new Date(timestamp),
    no2_in_ppm,
    no2_out_ppm,
    flow_lpm
  });
  
  // Broadcast to connected WebSocket clients
  io.emit('sensor-reading', {
    timestamp,
    no2_in_ppm,
    no2_out_ppm,
    flow_lpm
  });
  
  res.json({ success: true });
});
```

### 3. Communication Protocols

#### Option A: HTTP REST API (Simple)
- **Pros:** Easy to implement, works everywhere
- **Cons:** Polling required, not real-time
- **Use case:** Periodic updates (every few seconds)

#### Option B: WebSocket (Real-time)
- **Pros:** True real-time, bidirectional communication
- **Cons:** Requires persistent connection
- **Use case:** Live dashboard updates

#### Option C: MQTT (IoT Standard)
- **Pros:** Lightweight, pub/sub pattern, reliable
- **Cons:** Requires MQTT broker
- **Use case:** Industrial IoT, multiple sensors

## Integration into This Project

### Step 1: Create Sensor Service

Create `src/lib/sensorService.ts`:
```typescript
// Configuration
const SENSOR_API_URL = import.meta.env.VITE_SENSOR_API_URL || 'http://localhost:3000/api'
const WEBSOCKET_URL = import.meta.env.VITE_WEBSOCKET_URL || 'ws://localhost:3000'

// REST API client
export async function fetchSensorReading() {
  const response = await fetch(`${SENSOR_API_URL}/sensors/latest`);
  return response.json();
}

// WebSocket client
export function createSensorWebSocket(onMessage: (data: any) => void) {
  const ws = new WebSocket(WEBSOCKET_URL);
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    onMessage(data);
  };
  return ws;
}
```

### Step 2: Replace Simulation with Real Data

In `Dashboard.tsx`:
```typescript
// Instead of: generateNO2()
// Use: await fetchSensorReading()

// Instead of: setInterval with random data
// Use: WebSocket connection for real-time updates
```

### Step 3: Environment Configuration

Create `.env` file:
```env
VITE_SENSOR_API_URL=http://your-backend.com/api
VITE_WEBSOCKET_URL=ws://your-backend.com
VITE_USE_SIMULATION=false
```

## Typical Deployment Architecture

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   ESP32     │────────▶│   Backend   │────────▶│  Frontend   │
│  (Hardware) │  WiFi   │   Server    │  HTTP   │  (React)    │
│             │         │  (Cloud/VPS)│         │  (Hosted)   │
└─────────────┘         └─────────────┘         └─────────────┘
                              │
                              ▼
                        ┌─────────────┐
                        │  Database   │
                        │ (PostgreSQL)│
                        └─────────────┘
```

## Real-World Examples

### Example 1: ESP32 + Node.js Backend + React Frontend
- ESP32 sends HTTP POST to Node.js server
- Node.js stores in PostgreSQL
- React polls REST API or connects via WebSocket

### Example 2: ESP32 + MQTT + Python Backend + React Frontend
- ESP32 publishes to MQTT broker (Mosquitto)
- Python backend subscribes to MQTT topics
- Python backend provides REST API
- React fetches from REST API

### Example 3: ESP32 + AWS IoT + React Frontend
- ESP32 connects to AWS IoT Core
- AWS IoT stores in DynamoDB/TimeStream
- AWS Lambda processes data
- React fetches from AWS API Gateway

## Next Steps for Implementation

1. **Set up backend server** (Node.js/Python)
2. **Configure ESP32** to send data to backend
3. **Create sensor service** in React app
4. **Replace simulation** with real API calls
5. **Add environment variables** for configuration
6. **Test with real hardware**

## Resources

- ESP32 Arduino Libraries: https://github.com/espressif/arduino-esp32
- MQTT Client for ESP32: https://github.com/knolleary/pubsubclient
- WebSocket Server: Socket.io (Node.js), FastAPI WebSockets (Python)
- MQTT Broker: Mosquitto, AWS IoT Core, HiveMQ

