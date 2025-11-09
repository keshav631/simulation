# Where Sensor Data Actually Comes From

## Quick Answer

**Real sensor data comes from:**
1. **Hardware Sensors** → ESP32 Microcontroller → Backend Server → React Frontend

## Detailed Data Flow

### 1. Physical Sensors (Hardware Layer)

```
┌─────────────────────────────────────────┐
│         Physical Sensors                │
│                                         │
│  • NO₂ Gas Sensor (Inlet)              │
│  • NO₂ Gas Sensor (Outlet)             │
│  • Flow Rate Sensor                    │
│  • Temperature Sensor (optional)       │
│  • Pressure Sensor (optional)          │
└─────────────────┬───────────────────────┘
                  │
                  │ Analog/Digital Signals
                  ▼
```

**What these sensors do:**
- **NO₂ Gas Sensors**: Measure nitrogen dioxide concentration in parts per million (ppm)
- **Flow Sensor**: Measures air flow rate in liters per minute (L/min)
- These sensors output electrical signals (voltage/current) that represent measurements

### 2. ESP32 Microcontroller (Data Collection Layer)

```
┌─────────────────────────────────────────┐
│           ESP32 Board                   │
│                                         │
│  • Reads sensor signals (ADC)          │
│  • Converts to digital values          │
│  • Processes/calibrates data           │
│  • Connects to WiFi                    │
│  • Sends data to backend server        │
└─────────────────┬───────────────────────┘
                  │
                  │ WiFi / Ethernet / Serial
                  ▼
```

**ESP32 Responsibilities:**
- Reads analog signals from sensors via ADC (Analog-to-Digital Converter)
- Converts raw sensor readings to actual values (ppm, L/min)
- Connects to WiFi network
- Sends data to backend server via HTTP POST, WebSocket, or MQTT
- Can run continuously, sending readings every few seconds

**Example ESP32 Code Flow:**
```cpp
1. Read NO₂ sensor (analog pin) → Get voltage (0-3.3V)
2. Convert voltage to ppm using sensor calibration
3. Read flow sensor → Get flow rate in L/min
4. Create JSON: { timestamp, no2_in_ppm, no2_out_ppm, flow_lpm }
5. Send JSON to backend via WiFi HTTP POST
6. Wait 3 seconds, repeat
```

### 3. Backend Server (Data Processing Layer)

```
┌─────────────────────────────────────────┐
│        Backend Server                   │
│  (Node.js, Python, etc.)                │
│                                         │
│  • Receives data from ESP32            │
│  • Validates data                      │
│  • Stores in database                  │
│  • Provides REST API                   │
│  • WebSocket server for real-time      │
└─────────────────┬───────────────────────┘
                  │
                  │ HTTP REST API / WebSocket
                  ▼
```

**Backend Server Responsibilities:**
- Receives HTTP POST requests from ESP32 with sensor data
- Validates data (check ranges, format, etc.)
- Stores data in database (PostgreSQL, MongoDB, InfluxDB, etc.)
- Provides REST API endpoints for frontend to query data
- Runs WebSocket server to push real-time updates to frontend
- Can process/aggregate data, generate alerts, etc.

**Backend API Endpoints:**
- `POST /api/sensors/reading` - ESP32 sends data here
- `GET /api/sensors/latest` - Frontend gets latest reading
- `GET /api/sensors/history` - Frontend gets historical data
- `WebSocket /` - Real-time data streaming

### 4. React Frontend (This Project)

```
┌─────────────────────────────────────────┐
│      React Application                  │
│      (airsense-no2)                     │
│                                         │
│  • Fetches data from backend API       │
│  • WebSocket for real-time updates     │
│  • Displays in Dashboard               │
│  • Shows charts and metrics            │
└─────────────────────────────────────────┘
```

**Frontend Responsibilities:**
- Calls backend REST API to get latest sensor readings
- Connects to WebSocket for real-time updates
- Displays data in Dashboard component
- Shows Activated Carbon Filter status
- Updates charts in real-time
- Stores recent readings in localStorage (optional)

## Complete Data Path

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│  Sensor  │────▶│  ESP32   │────▶│ Backend  │────▶│ Frontend │
│ Hardware │     │ WiFi     │     │ Server   │     │ React    │
└──────────┘     └──────────┘     └──────────┘     └──────────┘
  0.08 ppm           JSON              Database        Dashboard
  (voltage)        HTTP POST           Storage         Display
```

## Real-World Example

### Scenario: ESP32 sends reading every 3 seconds

1. **ESP32 reads sensors:**
   - NO₂ Inlet Sensor: Reads 2.5V → Converts to 0.08 ppm
   - NO₂ Outlet Sensor: Reads 0.5V → Converts to 0.015 ppm
   - Flow Sensor: Reads 3.0V → Converts to 45 L/min

2. **ESP32 sends to backend:**
   ```http
   POST http://backend.example.com/api/sensors/reading
   Content-Type: application/json
   
   {
     "timestamp": "2025-01-08T14:30:00Z",
     "no2_in_ppm": 0.08,
     "no2_out_ppm": 0.015,
     "flow_lpm": 45
   }
   ```

3. **Backend processes:**
   - Validates data (all values in valid range)
   - Stores in PostgreSQL database
   - Broadcasts to WebSocket clients

4. **Frontend receives:**
   - WebSocket receives update
   - React component updates state
   - Dashboard re-renders with new data
   - Charts update in real-time

## Where Data is Stored

### Temporary Storage (Frontend)
- **localStorage**: Last 50 readings (for logs page)
- **React State**: Current readings (in memory)

### Permanent Storage (Backend)
- **Database**: All historical sensor readings
- **Options:**
  - **PostgreSQL**: Relational database, good for structured data
  - **InfluxDB**: Time-series database, optimized for sensor data
  - **MongoDB**: Document database, flexible schema

## Communication Protocols

### Option 1: HTTP REST API (Simple)
- ESP32 sends HTTP POST every 3 seconds
- Frontend polls backend API every few seconds
- **Pros**: Simple, works everywhere
- **Cons**: Not truly real-time, requires polling

### Option 2: WebSocket (Real-time)
- ESP32 sends to backend via HTTP POST
- Backend broadcasts to frontend via WebSocket
- **Pros**: True real-time updates
- **Cons**: Requires persistent connection

### Option 3: MQTT (IoT Standard)
- ESP32 publishes to MQTT broker
- Backend subscribes to MQTT topics
- Backend provides API to frontend
- **Pros**: Industry standard, reliable, scalable
- **Cons**: Requires MQTT broker

## Current Implementation Status

### ✅ What We Have (Simulated)
- React frontend with simulation
- Data visualization components
- Chart displays
- Local storage

### ⚠️ What We Need (Real Sensors)
- ESP32 hardware with sensors
- Backend server (Node.js/Python)
- Database setup
- WiFi configuration on ESP32
- API integration in frontend

## Next Steps to Get Real Data

1. **Set up backend server** (see `INTEGRATION_GUIDE.md`)
2. **Program ESP32** with sensor code
3. **Connect sensors** to ESP32
4. **Configure WiFi** on ESP32
5. **Update `.env` file** in React app
6. **Test data flow** end-to-end

## Summary

**Where does data come from?**
- **Hardware**: Physical NO₂ and flow sensors
- **Microcontroller**: ESP32 reads sensors and sends data
- **Backend**: Server receives and stores data
- **Frontend**: React app displays data

**Current status**: Using simulated data. To use real sensors, you need to set up the backend server and ESP32 hardware as described in the integration guide.

