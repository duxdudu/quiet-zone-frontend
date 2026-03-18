# QuietZone — Campus Noise Pollution Mapper

A real-time IoT noise monitoring dashboard for campus buildings. Built as a **prototype** that simulates what actual sound sensors would produce. The simulator can be swapped out for real hardware with minimal changes.

---

## What This System Does

Students and admins open the dashboard and instantly see:

- Which rooms across all buildings are quiet, moderate, loud, or critical
- Live noise levels updating every 10 seconds via WebSocket
- Alerts when noise exceeds limits (>100 dB anytime, >70 dB after 10 PM)
- Recommended quiet rooms — only suggested after 5 consecutive quiet readings confirm stability
- Statistics: trends over 7/14/30 days, quietest/loudest rooms, per-building averages, status distribution charts
- Heat map and room comparison views per building

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js + Express |
| Database | MongoDB (Atlas or local) |
| Real-time | WebSockets (ws library) |
| Frontend | Next.js 14 (App Router) |
| Styling | Tailwind CSS |
| Charts | Recharts |

---

## Project Structure

```
campus-quiet-zone/
├── backend/
│   ├── src/
│   │   ├── index.js                  ← Server entry point, WS server, starts simulator
│   │   ├── simulator.js              ← IoT data simulator (replace with real sensors)
│   │   ├── seed.js                   ← Seeds buildings + rooms into MongoDB
│   │   ├── models/
│   │   │   ├── Building.js
│   │   │   ├── Room.js
│   │   │   ├── NoiseData.js
│   │   │   └── Alert.js
│   │   ├── controllers/
│   │   │   ├── buildingController.js
│   │   │   ├── noiseController.js    ← Receives sensor data, fires alerts
│   │   │   └── statsController.js   ← Aggregation queries for statistics page
│   │   ├── services/
│   │   │   └── noiseService.js       ← Classification logic, alert rules, recommendations
│   │   └── routes/
│   │       └── index.js
│   ├── .env
│   └── package.json
│
└── frontend/
    ├── app/
    │   ├── page.js                   ← Dashboard entry (server component)
    │   ├── layout.js                 ← Root layout, theme script, font
    │   ├── globals.css               ← CSS variables for dark/light palette
    │   ├── DashboardClient.jsx       ← Main dashboard UI
    │   ├── buildings/
    │   │   ├── page.js               ← Buildings list page
    │   │   ├── BuildingsListClient.jsx
    │   │   └── [id]/
    │   │       ├── page.js           ← Single building page
    │   │       └── BuildingClient.jsx
    │   ├── alerts/
    │   │   ├── page.js
    │   │   └── AlertsClient.jsx
    │   ├── statistics/
    │   │   ├── page.js
    │   │   └── StatisticsClient.jsx
    │   ├── components/
    │   │   ├── AppShell.jsx          ← Sidebar + top bar wrapper
    │   │   ├── Sidebar.jsx           ← Nav, theme toggle, collapse
    │   │   ├── BuildingCard.jsx
    │   │   ├── RoomCard.jsx
    │   │   ├── NoiseMeter.jsx        ← Percentage bar (not raw dB)
    │   │   ├── HeatMap.jsx           ← Floor-by-floor color grid
    │   │   ├── RoomComparison.jsx    ← Ranked noise comparison
    │   │   ├── AlertPanel.jsx        ← Dropdown alert list with recommendations
    │   │   ├── ConnectionBadge.jsx   ← Live / Connecting... indicator
    │   │   └── StatusBadge.jsx
    │   ├── hooks/
    │   │   ├── useWebSocket.js       ← WS connection with auto-reconnect + ping
    │   │   ├── useNoiseStore.js      ← Global noise state from WS messages
    │   │   └── useTheme.js           ← Dark/light mode context
    │   └── lib/
    │       ├── api.js                ← REST fetch helpers
    │       └── noise.js              ← classifyNoise, getStatusMeta, formatTime
    └── package.json
```

---

## Setup & Running

### 1. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env` in the backend folder and fill in your MongoDB URI:

```env
PORT=4000
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/campus_noise
```

For local MongoDB use:
```env
MONGODB_URI=mongodb://localhost:27017/campus_noise
```

### 3. Seed the database

This creates the 4 buildings and all rooms. Run once before first start:

```bash
cd backend
npm run seed
```

### 4. Start the backend

```bash
cd backend
npm run dev
```

The simulator starts automatically — no separate terminal needed. You will see:

```
MongoDB connected
Server running on http://localhost:4000
[Simulator] Started — 56 rooms, tick every 10s, switch every 30s
```

### 5. Start the frontend

```bash
cd frontend
npm run dev
```

Open `http://localhost:3000`

---

## How the Simulator Works

`backend/src/simulator.js` mimics what real IoT sound sensors would send.

- **56 rooms** across 4 buildings, spread evenly across all 4 noise categories on startup
- **Every 10 seconds** — each room emits a noise reading within its current category range
- **Every 30 seconds** — 30–60% of rooms randomly switch to a different category, simulating real conditions (class starts, people leave, etc.)

Noise ranges per category:

| Category | dB Range | Color |
|---|---|---|
| Quiet | 5 – 38 dB | 🟢 Green |
| Moderate | 42 – 68 dB | 🟡 Yellow |
| Loud | 72 – 98 dB | 🟠 Orange |
| Critical | 102 – 138 dB | 🔴 Red |

---

## Changing the Data

### Change buildings or rooms

Edit `backend/src/seed.js`:

```js
const buildings = [
  { name: 'MUHABURA',  location: 'North Block, CST Campus', floors: 3 },
  { name: 'KARISIMBI', location: 'East Block, CST Campus',  floors: 3 },
  // Add or rename buildings here
];
```

Also update the matching entries in `backend/src/simulator.js`:

```js
function buildAllRooms() {
  const defs = [
    { building_name: 'MUHABURA',  floors: 3 },
    { building_name: 'KARISIMBI', floors: 3 },
    // Must match seed.js building names exactly
  ];
```

Then re-run the seed:

```bash
cd backend
npm run seed
```

### Change noise thresholds

Edit `backend/src/services/noiseService.js`:

```js
function classifyNoise(db) {
  if (db <= 40)  return 'quiet';
  if (db <= 70)  return 'moderate';
  if (db <= 100) return 'loud';
  return 'critical';
}
```

The same thresholds are mirrored in `frontend/app/lib/noise.js` for client-side classification.

### Change alert rules

In `backend/src/services/noiseService.js`:

```js
function shouldAlert(db, timestamp) {
  const hour = new Date(timestamp).getHours();
  const isAfter10PM = hour >= 22 || hour < 6;
  return isAfter10PM ? db > 70 : db > 100;
  // After 10 PM: alert if > 70 dB
  // Daytime: alert if > 100 dB (critical only)
}
```

### Change simulator speed

In `backend/src/simulator.js`, top of file:

```js
const TICK_MS   = 10000;  // sensor reading interval (ms) — currently 10s
const SWITCH_MS = 30000;  // category switch interval (ms) — currently 30s
```

For a slower, more realistic demo: `TICK_MS = 120000` (2 min), `SWITCH_MS = 60000` (1 min).

### Change the quiet room recommendation threshold

In `backend/src/services/noiseService.js`:

```js
const REQUIRED_READINGS = 5;
// A room must have 5 consecutive quiet readings before being recommended.
// At 10s/tick that's ~50 seconds. At 2min/tick that's ~10 minutes.
```

---

## Connecting Real IoT Sensors

The simulator is a drop-in replacement for real hardware. When you have physical sensors, you have two options:

---

### How the IoT Layer Communicates with the Backend

```
┌─────────────────────────────────────────────────────────────────┐
│                        ROOM / BUILDING                          │
│                                                                 │
│   [Sound Sensor]  ──►  [Microcontroller]  ──►  WiFi / Network  │
│   (MAX4466 mic)        (ESP32 / Arduino)                        │
└─────────────────────────────────────────────────────────────────┘
                                  │
                    Two communication paths:
                                  │
              ┌───────────────────┴───────────────────┐
              │                                       │
              ▼                                       ▼
   ┌─────────────────────┐               ┌─────────────────────┐
   │   Option A: HTTP    │               │   Option B: MQTT    │
   │   POST /api/noise   │               │   Broker (Mosquitto)│
   │   (simple, direct)  │               │   (scalable, async) │
   └──────────┬──────────┘               └──────────┬──────────┘
              │                                     │
              └──────────────┬──────────────────────┘
                             │
                             ▼
              ┌──────────────────────────────┐
              │        BACKEND SERVER        │
              │   Node.js + Express          │
              │                              │
              │  1. Receive reading          │
              │  2. Classify (quiet/loud...) │
              │  3. Save to MongoDB          │
              │  4. Check alert rules        │
              │  5. Broadcast via WebSocket  │
              └──────────────┬───────────────┘
                             │  WebSocket push
                             ▼
              ┌──────────────────────────────┐
              │       DASHBOARD (Browser)    │
              │   Next.js frontend           │
              │   Updates live, no refresh   │
              └──────────────────────────────┘
```

---

### Option A — HTTP POST (simplest, good for small deployments)

Each sensor sends a POST request directly to the backend every time it takes a reading. No broker needed — the sensor just needs WiFi.

**Sensor firmware (ESP32 pseudocode):**
```cpp
// Runs on the microcontroller inside each room
void loop() {
  float db = readSoundSensor();   // read from MAX4466 or similar

  // Build JSON payload
  String payload = "{";
  payload += "\"building_name\":\"MUHABURA\",";
  payload += "\"room_number\":\"101\",";
  payload += "\"noise_level\":" + String(db);
  payload += "}";

  // POST to backend
  http.begin("https://your-server.com/api/noise");
  http.addHeader("Content-Type", "application/json");
  http.POST(payload);

  delay(10000);  // wait 10 seconds before next reading
}
```

**What the backend receives:**
```json
{
  "building_name": "MUHABURA",
  "room_number": "101",
  "noise_level": 65
}
```

The backend endpoint `POST /api/noise` handles everything from there — classification, storage, alert check, and WebSocket broadcast.

---

### Option B — MQTT (recommended for 20+ sensors)

MQTT is a lightweight publish/subscribe protocol designed for IoT devices. Sensors publish to a central broker; the backend subscribes and processes messages. This is more reliable at scale because sensors don't need to know the backend address — they just publish to a topic.

**Data flow:**
```
Sensor  ──publish──►  MQTT Broker  ──subscribe──►  Backend
        topic:                        topic:
        campus/noise/MUHABURA/101     campus/noise/#
        payload: {"noise_level": 65}
```

**Sensor firmware (ESP32 pseudocode):**
```cpp
mqttClient.connect("broker.your-campus.com", 1883);

void loop() {
  float db = readSoundSensor();
  String payload = "{\"noise_level\":" + String(db) + "}";

  // Publish to topic — building and room are in the topic path
  mqttClient.publish("campus/noise/MUHABURA/101", payload.c_str());

  delay(10000);
}
```

**Backend subscriber (add to `backend/src/index.js`):**
```js
const mqtt = require('mqtt');
const { classifyNoise } = require('./services/noiseService');
const NoiseData = require('./models/NoiseData');

const mqttClient = mqtt.connect('mqtt://broker.your-campus.com:1883');
mqttClient.subscribe('campus/noise/#');

mqttClient.on('message', async (topic, message) => {
  // topic = "campus/noise/MUHABURA/101"
  const [, , building_name, room_number] = topic.split('/');
  const { noise_level } = JSON.parse(message.toString());

  const db     = parseFloat(noise_level);
  const status = classifyNoise(db);
  const ts     = new Date();

  await NoiseData.create({ building_name, room_number, noise_level: db, status, timestamp: ts });
  broadcastFn({ building_name, room_number, noise_level: db, status, timestamp: ts });
});
```

Install: `npm install mqtt`
MQTT broker options: **Mosquitto** (self-hosted, free), **HiveMQ** (cloud, free tier), **EMQX** (cloud, free tier)

---

### Recommended Hardware per Room

| Component | Purpose | Cost |
|---|---|---|
| ESP32 dev board | WiFi-enabled microcontroller | ~$4 |
| MAX4466 microphone module | Measures sound level in dB | ~$2 |
| USB power adapter | Powers the unit | ~$3 |
| **Total per room** | | **~$9** |

The ESP32 connects to campus WiFi, reads the microphone every 10 seconds, and sends the dB value to the backend. No audio is recorded — only the volume level as a single number.

---

### What to change when switching from simulator to real sensors

| File | What to do |
|---|---|
| `backend/src/simulator.js` | Stop calling `startSimulator()` in `index.js` — or just remove the import |
| `backend/src/index.js` | Remove the `startSimulator(broadcastFn)` call, add your MQTT subscriber or leave HTTP POST as-is |
| `backend/src/controllers/noiseController.js` | No changes needed — already handles real sensor POST payloads |
| `backend/src/services/noiseService.js` | Adjust thresholds and alert rules to match your sensor specs |
| `frontend/` | No changes needed — it only talks to the backend API and WebSocket |

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/buildings` | List all buildings |
| GET | `/api/buildings/:id/rooms` | Rooms in a building |
| POST | `/api/noise` | Receive sensor reading(s) |
| GET | `/api/rooms/status` | Latest noise reading per room |
| GET | `/api/alerts?resolved=false&limit=50` | Noise alerts |
| GET | `/api/stats?days=7` | Statistics (averages, trends, distribution) |
| GET | `/health` | Server health check |

WebSocket: `ws://localhost:4000/ws`

Messages pushed from server:
```json
{
  "type": "noise_update",
  "data": {
    "building_name": "MUHABURA",
    "room_number": "101",
    "noise_level": 45,
    "status": "moderate",
    "timestamp": "2026-03-18T22:00:00.000Z",
    "alert": null
  }
}
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `4000` | Backend server port |
| `MONGODB_URI` | `mongodb://localhost:27017/campus_noise` | MongoDB connection string |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api` | Frontend → backend REST base URL |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:4000/ws` | Frontend → backend WebSocket URL |

Set `NEXT_PUBLIC_*` variables in `frontend/.env.local` for the frontend.

---

## Noise Classification

```
0 – 40 dB   →  Quiet     🟢  (library, empty room)
41 – 70 dB  →  Moderate  🟡  (normal conversation)
71 – 100 dB →  Loud      🟠  (busy hallway, music)
101+ dB     →  Critical  🔴  (alarm, very loud event)
```

All noise meters in the UI show **percentage** (0–100%) rather than raw dB values, calculated as `(dB / 120) * 100`.
