# AirSense – NO₂ Detection and Gas Separation Monitor

React + Vite + Tailwind CSS prototype that simulates NO₂ detection, gas composition, and virtual separation.

## Tech
- React 18, React Router
- Tailwind CSS
- Recharts
- lucide-react icons

## Run Locally
```bash
# From the project root
npm install
npm run dev
```
Visit the printed local URL (usually http://localhost:5173).

## Pages
- Dashboard: realtime NO₂ line chart (2s), gas composition pie, gauge, alert
- Separation: animated gas splitting with progress and final ratios
- Data Logs: last 10 readings, CSV export
- About: project description and team

## Notes
- Data is simulated between 0.01–0.25 ppm and also stored briefly in localStorage for logs.
- Alert triggers when NO₂ > 0.15 ppm.

## Real Sensor Integration

Currently using **simulated data**. To integrate real ESP32 sensors:

1. **Set up backend server** - See `docs/INTEGRATION_GUIDE.md`
2. **Program ESP32** - Upload sensor code to ESP32 microcontroller
3. **Configure environment** - Update `.env` file (see `.env.example`)
4. **Connect sensors** - Wire NO₂ and flow sensors to ESP32

**Data Flow:**
```
Sensors → ESP32 → Backend Server → React Frontend
```

For detailed information:
- **Data Sources**: See `docs/DATA_SOURCES.md`
- **Integration Guide**: See `docs/INTEGRATION_GUIDE.md`
- **Architecture**: See `docs/SENSOR_DATA_FLOW.md`


