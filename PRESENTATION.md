# QuietZone — Presentation Script

---

## Opening (30 seconds)

"Good [morning/afternoon]. Today I'm presenting **QuietZone** — a real-time campus noise monitoring system.

The problem we're solving is simple: students on campus have no way of knowing which rooms or study areas are quiet before they walk in. They waste time moving from building to building looking for a place to study or work. This system solves that by giving them a live map of noise conditions across every room on campus — from their phone or laptop, before they even leave their seat."

---

## What the System Does (1 minute)

"QuietZone monitors noise levels in campus buildings using IoT sound sensors placed in each room. The data flows in real-time to a central dashboard where students and administrators can:

- See the current noise status of every room — color-coded green, yellow, orange, or red
- Get instant alerts when a room becomes too loud, especially during quiet hours after 10 PM
- Receive a recommendation for the quietest available room in that building
- View noise trends over time — which buildings are consistently loud, which rooms are always quiet
- Compare rooms side by side and see a heat map of an entire building floor by floor

Everything updates live — no page refresh needed."

---

## Live Demo Walkthrough

### Dashboard
"This is the main dashboard. At the top you can see summary cards — how many rooms are currently quiet, moderate, loud, and critical across the entire campus. Below that is the 'Best Study Spots Right Now' panel — these are rooms confirmed quiet by at least 5 consecutive sensor readings, meaning they've been stable for roughly 50 seconds in this demo, or about 10 minutes with real sensors.

The building cards below show each building's worst current status. You can filter by status — click 'Quiet' to see only buildings that are currently in good condition."

### Buildings Page
"The Buildings page gives a breakdown per building. Each card shows how many rooms are in each category right now, with a color bar showing the proportion. Click any building to go deeper."

### Building Detail — Grid View
"Inside a building you see every room as a card. The noise meter shows percentage — not raw decibels — so it's immediately readable. Status changes are tracked: if a room just got louder you'll see an arrow and the previous status. You can filter by floor, room type, or status, and sort by noise level."

### Building Detail — Heat Map
"Switch to Heat Map view and you get a floor-by-floor grid. Each cell is color-coded by the room's current noise status. This is exactly what a facilities manager would use to spot problem areas at a glance."

### Building Detail — Comparison
"The Comparison view ranks all rooms from quietest to loudest. Quiet zones are highlighted in green. If there are no quiet rooms, it warns you and shows the least noisy option available."

### Alerts Page
"The Alerts page shows all triggered alerts. Each alert includes the building, room, noise level, and a recommendation — the quietest confirmed room in that building. The recommendation only appears after 5 stable quiet readings, so we're not sending students to a room that was quiet for one second."

### Statistics Page
"The Statistics page is for administrators. You can filter by last 7, 14, or 30 days. It shows the quietest and loudest rooms by average noise, average noise per building as a bar chart, noise trends over time as a line chart, and a pie chart showing the distribution of quiet vs loud readings. This helps identify patterns — maybe one building is consistently critical on weekday evenings."

---

## Architecture (1 minute)

"The system has three layers:

**IoT Layer** — Sound sensors in each room take readings and send them to the backend. In this prototype, a simulator generates realistic data for all 56 rooms across 4 buildings. The simulator is designed to be swapped out for real hardware with a single change in one file.

**Backend** — Node.js and Express server with MongoDB. It receives sensor data, classifies it, stores it, checks alert rules, and broadcasts updates to all connected clients via WebSocket in real time.

**Frontend** — Next.js dashboard. It connects to the WebSocket on load and receives live updates without any polling. The UI re-renders only the components that changed, so it stays fast even with 56 rooms updating every 10 seconds."

---

## How the IoT Layer Talks to the Backend

"Let me walk through exactly how a sensor reading travels from a room to the dashboard.

A sound sensor — something like a MAX4466 microphone module attached to an ESP32 microcontroller — sits on the wall in a room. Every 10 seconds it measures the ambient noise level and produces a single number in decibels. That number is all we need.

The sensor then sends that number to our backend over WiFi. There are two ways it can do this:

**Path 1 — Direct HTTP POST.** The sensor sends a simple HTTP request directly to our server:

```
POST /api/noise
{ building_name: 'MUHABURA', room_number: '101', noise_level: 65 }
```

This is the simplest approach. The sensor just needs to know the server address. Good for a small deployment of 10–20 rooms.

**Path 2 — MQTT broker.** For a full campus with hundreds of sensors, each sensor publishes to a topic on a central message broker:

```
Topic:   campus/noise/MUHABURA/101
Payload: { noise_level: 65 }
```

The backend subscribes to all topics matching `campus/noise/#` and processes every message. This is more reliable at scale because sensors don't need to know the backend address — they just publish and forget.

Either way, once the reading reaches the backend, the same pipeline runs:

1. Classify the dB value → quiet / moderate / loud / critical
2. Save to MongoDB with a timestamp
3. Check alert rules — is it after 10 PM? Is it above the threshold?
4. If alert fires, find the quietest confirmed room to recommend
5. Broadcast the update to every connected browser via WebSocket — instantly

The browser receives the message and updates only the room card that changed. No page refresh, no polling, no delay."

---

## Key Technical Decisions

**Why WebSockets?**
"Polling the API every few seconds would create unnecessary load and introduce latency. WebSockets give us a persistent connection — the server pushes data the moment a sensor reading arrives. The client also sends a ping every 25 seconds to keep the connection alive through firewalls and proxies."

**Why the 5-reading confirmation for recommendations?**
"A single quiet reading doesn't mean a room is actually usable — it could be a brief gap between noise. We require 5 consecutive quiet readings before recommending a room. That filters out false positives and means the recommendation is genuinely reliable."

**Why percentage instead of dB?**
"Decibels are logarithmic and not intuitive for most users. Showing 75% is immediately understood. The conversion is `(dB / 120) * 100`, where 120 dB is the upper bound of our sensor range."

**Dark and light mode**
"The theme is set by a blocking script that runs before React hydrates, so there's zero flash of the wrong theme on load. The palette uses a deep navy blue for dark mode and a light sky blue for light mode — both designed to keep the color-coded status indicators clearly readable."

---

## Connecting Real Hardware (30 seconds)

"Right now the simulator generates the data. To connect real IoT sensors, there are two paths:

The simplest is HTTP — each sensor sends a POST request to `/api/noise` with the building name, room number, and noise level. The backend handles everything from there.

For a larger deployment with many sensors, MQTT is the standard protocol. Sensors publish to a broker, the backend subscribes, and the same processing pipeline runs. The README documents exactly which files to change and includes the code to add."

---

## What This Prototype Proves

"This prototype demonstrates the complete data flow — from sensor reading to database to real-time dashboard update — using simulated data that behaves exactly like real sensors would. The architecture is production-ready:

- The database schema handles historical data for trend analysis
- The alert system has time-based rules (stricter after 10 PM)
- The recommendation engine is intelligent, not just 'pick the lowest number'
- The frontend handles reconnection, stale data, and loading states gracefully

The only thing separating this from a live deployment is replacing the simulator with physical hardware."

---

## Closing (15 seconds)

"QuietZone gives students real information to make better decisions about where to study, and gives administrators visibility into noise patterns they've never had before. The system is ready to be deployed — it just needs sensors on the walls.

Thank you. I'm happy to take questions."

---

## Likely Questions & Answers

**Q: What hardware would you use for the sensors?**
A: Any microcontroller with a sound sensor module works — an ESP32 or Raspberry Pi Pico with a MAX4466 or INMP441 microphone. They connect to WiFi and POST to the backend. Total cost per room is under $10.

**Q: How does it handle the backend going down?**
A: The WebSocket client auto-reconnects every 3 seconds. The frontend also does a server-side fetch on page load, so even if the WebSocket is down, the last known state is shown. The connection badge in the top bar always shows the real status.

**Q: Could this scale to a whole university?**
A: Yes. MongoDB handles time-series data well at scale. For very large deployments you'd add a message queue (like RabbitMQ or Kafka) between the sensors and the backend, and use MQTT instead of direct HTTP. The frontend architecture doesn't change.

**Q: What about privacy — are you recording audio?**
A: No. The sensors only measure decibel level — a single number. No audio is recorded or transmitted. It's the same principle as a noise meter app on a phone.

**Q: How accurate is the noise classification?**
A: The thresholds (40/70/100 dB) are based on standard acoustic guidelines — 40 dB is a quiet library, 70 dB is normal conversation, 100 dB is a loud event. These are configurable in one file if a specific campus has different standards.
