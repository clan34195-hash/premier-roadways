# Premier Roadways — Real-Time Bengaluru Corridor Telemetry & Fleet Command

A client-side fleet operations and live corridor telemetry dashboard built for **[PR] Premier Roadways**, tracking 11 Bengaluru 8FT LCV trucks, 21 drivers, Jio Tag GPS devices, routes, diesel economics, maintenance cycles, compliance documents, and incident escalation — with **no backend and no ML**.

---

## Architecture & Tech Stack

- **Zero-Build Client-Side Stack:** Runs directly in the browser via CDNs without Vite, Webpack, or a backend server.
  - **Modular Active App:** `index.html` loads organized `styles/`, `data/`, `utils/`, `ui/`, and `app.jsx` modules cleanly.
  - **Single-File Standalone Backup:** `index.backup.html` preserves the original self-contained single-file build.
- **UI & Framework:** React 18 (UMD) + Babel Standalone JSX transpilation
- **Styling:** Tailwind CSS (CDN) + custom CSS (`styles/theme.css`) with Inter & JetBrains Mono (`tabular-nums`) and GPU-composited transitions
- **Mapping & Routing:** Leaflet.js v1.9.4 with persistent OpenStreetMap tiles (CARTO Voyager `tileerror` fallback) and OSRM real road-geometry routing (`router.project-osrm.org` with `routing.openstreetmap.de` fallback)
- **Live Simulation:** 1-second multi-vehicle simulation interval updating all 11 trucks simultaneously (road progress, speed variance, odometer `+0.2 km/tick`, remaining service km, fuel burn, ETA)
- **Persistence:** Browser `localStorage` only (**no backend, no database, no ML**)

---

## Modules & Features

1. **Operations Dashboard (`ui/MainDashboard.jsx`)**
   - Full-bleed Leaflet/OSRM corridor map with a glowing 3-layer golden highway trail and auto-rotating top-down 8FT cargo truck SVG.
   - Floating glassmorphic telemetry card with radial arc speedometer, circular liquid-wave fuel gauge, compass widget, live distance/ETA HUD, and quick `Call` / `WhatsApp` / `Report` actions.
   - Dark View / Street View toggle, `Nagawara` high-res ORR quick-route (`flyTo` zoom 15), `Focus Mode` blur overlay, Fullscreen Map modal, active 11-vehicle directory, and interactive Daily/Weekly On-Time Delivery Performance SVG area chart.

2. **`+ Add Trip` & Checkpoint Tracker (`ui/TripsDashboard.jsx`)**
   - `+ Add Trip` modal supporting any of the 11 fleet vehicles (`KA51AM5226`–`KA51AM5229`).
   - 20 mapped Bengaluru hub presets (plus custom hub name & lat/lng fallback), 1-click Origin/Destination swap, auto-filled Store ID, corridor distance/ETA estimator, fresh 3-stage checkpoint log (`Departed`, `In Transit`, `Arriving`), and coordinate-keyed OSRM cache invalidation (`routeCoordSig`) so dispatched routes re-fetch real road geometry and refit map bounds.

3. **Hardware & GPS Device Registry (`ui/DevicesDashboard.jsx`)**
   - Full registry of all 11 fleet trackers (`JIO-1F74B` through `JIO-11F74B`) with model, Store ID, assigned driver, SIM/network, installation date, location, GSM/battery health, connectivity alerts, and CSV export.

4. **Driver Management (`ui/DriversDashboard.jsx`)**
   - All **21 operators** (11 primary fleet drivers + 10 Shift-B / Relief pool drivers) with **Board | List** views, category filters, search, and 1-click `Call` (`tel:`) / `WhatsApp` (`wa.me`) actions.
   - **Dual Shift Captains** pinned at the top:
     - **Shashank K** (`KA51AL3609`, `TBM1 / TBH8`, `JIO-4F74B`) — ★ **Shift-A Captain** (`06:00 AM – 06:00 PM`)
     - **Mohammed Salik** (`KA596768`, `TBF2 / TBI6`, `JIO-7F74B`) — ★ **Shift-B Captain** (`06:00 PM – 06:00 AM`)

5. **Diesel Dashboard (`ui/DieselDashboard.jsx`)**
   - Fuel intelligence KPIs across 11 × 70 L tanks at the Bengaluru diesel rate (**₹89.0/L**): total reserve, valuation in INR, average mileage (`km/L`), average `₹/km` running cost, and low-fuel priority filter (`< 30 L`).
   - Visual tank & cost matrix with efficiency ratings, siphon/anomaly watch, `+ Log Refill` modal (`+20 L`, `+40 L`, `Full Tank 70L`, custom rate & pump receipt note), persisted refill expense log, and CSV export.

6. **10,000 km Maintenance Inspector (`ui/MaintenanceDashboard.jsx`)**
   - Tracks 10,000 km LCV service intervals, last service date/odometer, current odometer, next service due, color-coded remaining km status, slide-up bottom inspector drawer with driver phone/call action, and 1-click service reset (`+10,000 km`).

7. **4-Document Vault (`ui/DocumentsDashboard.jsx`)**
   - Two-column upload and certificate viewer across all 11 vehicles covering:
     - **Driving License**
     - **Vehicle RC**
     - **Vehicle Permit**
     - **Vehicle Insurance**
   - Drag-and-drop file uploads (up to 1.8 MB stored in `localStorage`), sample scan generator, expiry/compliance readiness badges, certificate preview modal, download, and removal.

8. **Emergency Command Modal & Notification Bell (`app.jsx`)**
   - Dual-captain emergency hotline cards (`Call` & `WhatsApp`), national emergency quick-dial strip (**1033**, **112**, **108**), and SOS dispatch form routing alerts to Shift-A Captain, Shift-B Captain, or Both Captains.
   - Live Notification Bell aggregating emergency, hardware disconnect, service due (`< 1,000 km`), and low-fuel (`< 30 L`) alerts with deep-linking to the relevant tab and vehicle.

9. **Light / Dark Mode & Drag Mode (`styles/theme.css`, `ui/CommonUI.jsx`, `app.jsx`)**
   - **Light / Dark Mode:** Toggle pill in the top header next to `Simulate Live`, saved under `pr_premier_roadways_theme`. Switches outer surfaces to light slate/white (`#f4f5f7` canvas, `#ffffff` cards, `#e2e8f0` borders, `#0f172a` text) with high-contrast status/accent badges, includes a pre-paint boot script to avoid theme flicker, and automatically disables `.map-dark-filter` so OpenStreetMap tiles render in full color while keeping the Leaflet map mounted and resized (`invalidateSize({ animate: false })`).
   - **Drag Mode:** Toggle button in the top header (OFF by default), saved per tab under `pr_premier_roadways_layout_order`. Enables handle-only drag-and-drop reordering (`⋮⋮` handles + `↑`/`↓` nudge buttons + drop indicators) on **Operations**, **Trips**, **Drivers**, **Diesel**, **Maintenance**, and **Documents**, with a **Reset Layout** button when ON. Leaflet panning/dragging is isolated (`stopPropagation`) so dragging the map never drags its parent card, and custom drag MIME filtering keeps document file dropzones working.

---

## Local Storage Keys

| Key | Purpose |
| --- | --- |
| `pr_premier_roadways_state` | Fleet telemetry, routes, odometers, service resets, fuel levels |
| `pr_premier_roadways_docs` | Uploaded & default 4-document compliance vault records |
| `pr_premier_roadways_emergency_alerts` | Dispatched SOS / emergency alerts |
| `pr_premier_roadways_refill_log` | Logged diesel refill receipts |
| `pr_premier_roadways_theme` | Selected UI theme (`dark` / `light`) |
| `pr_premier_roadways_layout_order` | Saved Drag Mode section ordering per tab |

---

## Project Structure

```text
premier-roadways/
├── index.html                  # Clean app entry shell (loads CDN libs + modular scripts)
├── index.backup.html           # Original standalone single-file backup
├── logo.png                    # Company emblem / favicon
├── styles/
│   └── theme.css               # Dark carbon & Light Mode themes, animations, Drag Mode CSS
├── data/
│   └── fleetStore.js           # Fleet, drivers, captains, hubs, defaults & storage keys
├── utils/
│   └── fleetHelpers.js         # Distance math, hub lookup, contact links & layout merge
├── ui/
│   ├── CommonUI.jsx            # Icons, gauges, compass, chart & DraggableSection
│   ├── FleetLeafletMap.jsx     # Leaflet + OSRM map engine & fullscreen modal
│   ├── MainDashboard.jsx       # Operations Dashboard
│   ├── TripsDashboard.jsx      # Trips, + Add Trip modal & Checkpoint Tracker
│   ├── DevicesDashboard.jsx    # Hardware & GPS Device Registry
│   ├── DriversDashboard.jsx    # Driver Management (21 operators & Dual Captains)
│   ├── DieselDashboard.jsx     # Diesel Intelligence & Refill Terminal
│   ├── MaintenanceDashboard.jsx# 10,000 km Maintenance Inspector
│   └── DocumentsDashboard.jsx  # 4-Document Vault (DL, RC, Permit, Insurance)
├── app.jsx                     # Root shell, header toggles, simulation, alerts & Emergency Modal
├── .gitignore
└── README.md
```

---

## Running Locally

Because the modular `index.html` loads external `.jsx` modules via Babel Standalone over HTTP (browsers block `file://` XHR requests), serve the folder locally:

```bash
npx --yes serve -l 8080
```

Then open **http://localhost:8080**. (For an offline single-file copy without a local server, open `index.backup.html` directly.)

---

## Team & Guide

- **Francis** — `1VI25AI400`
- **Jayakirthi** — `1VI25AI401`
- **Pavan Kalyan Y** — `1VI25AI402`
- **Sheshanth K** — `1VI25AI403`

**Project Guide:** Mrs. Sowjanya S, Assistant Professor, Department of AIML, Vemana Institute of Technology
