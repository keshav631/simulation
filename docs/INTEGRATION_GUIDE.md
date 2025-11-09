# Real Sensor Integration Guide

## Overview
This guide explains how to integrate real ESP32 sensor hardware with this React application.

## Architecture Overview

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   ESP32     │────────▶│   Backend   │────────▶│  React App  │
│  (Sensors)  │  WiFi   │   Server    │  HTTP   │  (Frontend) │
│             │         │  (Node.js)  │  /WS    │             │
└─────────────┘         └─────────────┘         └─────────────┘
                              │
                              ▼
                        ┌─────────────┐
                        │  Database   │
                        │ (PostgreSQL)│
                        └─────────────┘
```

## Step-by-Step Integration

### Step 1: Set Up Backend Server

Create a Node.js backend server that receives data from ESP32:

```javascript
// backend/server.js
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const { Pool } = require('pg');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:5173", // Your React app URL
    methods: ["GET", "POST"]
  }
});

// Database connection
const pool = new Pool({
  user: 'your_user',
  host: 'localhost',
  database: 'airsense',
  password: 'your_password',
  port: 5432,
});

app.use(express.json());

// Endpoint to receive sensor data from ESP32
app.post('/api/sensors/reading', async (req, res) => {
  const { timestamp, no2_in_ppm, no2_out_ppm, flow_lpm } = req.body;
  
  // Validate data
  if (!no2_in_ppm || !no2_out_ppm || !flow_lpm) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  try {
    // Store in database
    await pool.query(
      `INSERT INTO sensor_readings (timestamp, no2_in_ppm, no2_out_ppm, flow_lpm)
       VALUES ($1, $2, $3, $4)`,
      [new Date(timestamp), no2_in_ppm, no2_out_ppm, flow_lpm]
    );
    
    // Broadcast to connected WebSocket clients
    io.emit('sensor-reading', {
      timestamp,
      no2_in_ppm,
      no2_out_ppm,
      flow_lpm
    });
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error storing sensor reading:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Endpoint to get latest sensor reading
app.get('/api/sensors/latest', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM sensor_readings ORDER BY timestamp DESC LIMIT 1'
    );
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching latest reading:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

server.listen(3000, () => {
  console.log('Backend server running on http://localhost:3000');
});
```

### Step 2: Program ESP32

Upload this code to your ESP32:

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// WiFi credentials
const char* ssid = "YourWiFiSSID";
const char* password = "YourWiFiPassword";

// Backend server URL
const char* serverURL = "http://your-backend-ip:3000/api/sensors/reading";

// Sensor pins (adjust based on your hardware)
#define NO2_IN_SENSOR_PIN A0
#define NO2_OUT_SENSOR_PIN A1
#define FLOW_SENSOR_PIN A2

// Sensor calibration values (adjust based on your sensors)
#define NO2_SENSOR_MAX 1024
#define NO2_PPM_MAX 0.25
#define FLOW_SENSOR_MAX 1024
#define FLOW_LPM_MAX 60

void setup() {
  Serial.begin(115200);
  
  // Connect to WiFi
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(1000);
    Serial.println("Connecting to WiFi...");
  }
  Serial.println("WiFi connected!");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    // Read sensors
    int no2InRaw = analogRead(NO2_IN_SENSOR_PIN);
    int no2OutRaw = analogRead(NO2_OUT_SENSOR_PIN);
    int flowRaw = analogRead(FLOW_SENSOR_PIN);
    
    // Convert to actual values
    float no2_in_ppm = (no2InRaw / (float)NO2_SENSOR_MAX) * NO2_PPM_MAX;
    float no2_out_ppm = (no2OutRaw / (float)NO2_SENSOR_MAX) * NO2_PPM_MAX;
    float flow_lpm = (flowRaw / (float)FLOW_SENSOR_MAX) * FLOW_LPM_MAX;
    
    // Create JSON payload
    JsonDocument doc;
    doc["timestamp"] = millis();
    doc["no2_in_ppm"] = no2_in_ppm;
    doc["no2_out_ppm"] = no2_out_ppm;
    doc["flow_lpm"] = flow_lpm;
    
    String jsonString;
    serializeJson(doc, jsonString);
    
    // Send to backend
    HTTPClient http;
    http.begin(serverURL);
    http.addHeader("Content-Type", "application/json");
    int httpResponseCode = http.POST(jsonString);
    
    if (httpResponseCode > 0) {
      Serial.printf("HTTP Response code: %d\n", httpResponseCode);
      String response = http.getString();
      Serial.println(response);
    } else {
      Serial.printf("Error code: %d\n", httpResponseCode);
    }
    
    http.end();
  } else {
    Serial.println("WiFi Disconnected");
  }
  
  delay(3000); // Send every 3 seconds
}
```

### Step 3: Configure React App

Create `.env` file in project root:

```env
# Set to false to use real sensors
VITE_USE_SIMULATION=false

# Backend API URL
VITE_SENSOR_API_URL=http://localhost:3000/api

# WebSocket URL for real-time updates
VITE_WEBSOCKET_URL=ws://localhost:3000
```

### Step 4: Update Components to Use Real Data

The `sensorService.ts` is already set up to work with real data. The components will automatically use real data when `VITE_USE_SIMULATION=false`.

## Alternative: Direct MQTT Integration

If you prefer MQTT (common for IoT projects):

### Backend MQTT Setup

```javascript
const mqtt = require('mqtt');
const client = mqtt.connect('mqtt://localhost:1883');

client.on('connect', () => {
  client.subscribe('airsense/sensors/#');
});

client.on('message', (topic, message) => {
  const data = JSON.parse(message.toString());
  // Store in database and broadcast to WebSocket clients
  io.emit('sensor-reading', data);
});
```

### ESP32 MQTT Code

```cpp
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

WiFiClient espClient;
PubSubClient client(espClient);

void setup() {
  // ... WiFi setup ...
  client.setServer("your-mqtt-broker-ip", 1883);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();
  
  // Read sensors and publish
  JsonDocument doc;
  doc["timestamp"] = millis();
  doc["no2_in_ppm"] = readNO2In();
  doc["no2_out_ppm"] = readNO2Out();
  doc["flow_lpm"] = readFlow();
  
  String jsonString;
  serializeJson(doc, jsonString);
  client.publish("airsense/sensors/reading", jsonString.c_str());
  
  delay(3000);
}
```

## Testing Without Hardware

You can test the integration by:

1. **Using a mock server**: Create a simple server that generates test data
2. **Using Postman**: Send POST requests to your backend API
3. **Using curl**: Command-line testing

```bash
# Test endpoint
curl -X POST http://localhost:3000/api/sensors/reading \
  -H "Content-Type: application/json" \
  -d '{
    "timestamp": "2025-01-08T10:00:00Z",
    "no2_in_ppm": 0.08,
    "no2_out_ppm": 0.015,
    "flow_lpm": 45
  }'
```

## Production Deployment

### Frontend Deployment
- Deploy React app to Vercel, Netlify, or your own server
- Update environment variables for production backend URL

### Backend Deployment
- Deploy Node.js server to AWS, DigitalOcean, or your own VPS
- Set up PostgreSQL database (AWS RDS, DigitalOcean Managed Database)
- Configure CORS for your frontend domain

### ESP32 Configuration
- Update WiFi credentials
- Update backend server URL to production URL
- Consider using HTTPS/WSS for secure communication

## Troubleshooting

### ESP32 can't connect to WiFi
- Check WiFi credentials
- Check WiFi signal strength
- Verify ESP32 is in range

### ESP32 can't reach backend
- Check backend server is running
- Verify IP address/URL is correct
- Check firewall settings
- Test with curl/Postman first

### Frontend shows "Failed to fetch"
- Check CORS settings on backend
- Verify API URL in `.env` file
- Check browser console for errors
- Verify backend is accessible from browser

### WebSocket connection fails
- Check WebSocket URL in `.env`
- Verify Socket.io is properly configured
- Check firewall allows WebSocket connections
- Test WebSocket connection with a WebSocket client tool

## Security Considerations

1. **Authentication**: Add API keys or JWT tokens
2. **HTTPS/WSS**: Use encrypted connections in production
3. **Input Validation**: Validate all sensor data on backend
4. **Rate Limiting**: Prevent ESP32 from flooding backend
5. **Error Handling**: Proper error handling and logging

## Next Steps

1. Set up backend server
2. Program ESP32 with sensor code
3. Configure React app environment variables
4. Test end-to-end data flow
5. Deploy to production

For questions or issues, refer to the main documentation or create an issue in the project repository.

