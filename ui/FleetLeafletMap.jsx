// =========================================================================
// [PR] PREMIER ROADWAYS — Interactive Leaflet & OSRM Road Routing Map Engine
// =========================================================================
(() => {
  window.PR = window.PR || {};
  window.PR.UI = window.PR.UI || {};
  const { useState, useEffect, useRef } = React;
  const { OSRM_ROUTE_CACHE, NAGAWARA_CORRIDOR } = window.PR.DataStore;
  const { toTelHref, toWaHref, getVehicleDistanceMetrics } = window.PR.Utils;
  const { Icon, CaptainBadge, RadialSpeedGauge, LiquidFuelGauge, MapCompassWidget } = window.PR.UI;

  const FleetLeafletMap = ({
    vehicle,
    fleet = [],
    mapHeightClass = 'h-full',
    isExpandedExternal,
    onExpandedChange,
    routeMetricsByVehicle,
    onRouteMetricsUpdate,
    showRoutes = true,
    showAlerts = true,
    onReportIssue,
    showFloatingCard = true,
    nagawaraActive = false,
    nagawaraTrigger = 0,
    nagawaraProgress = NAGAWARA_CORRIDOR.defaultProgress,
    onTriggerNagawara,
    cinematicFocus = false,
    onToggleCinematic,
    appTheme = 'dark',
    layoutVersion = 0,
  }) => {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const tileLayerRef = useRef(null);
    const routeLayerRef = useRef(null);
    const lastBoundsRef = useRef(null);
    const lastFittedKeyRef = useRef('');
    const truckMarkerRef = useRef(null);
    const truckKeyRef = useRef('');
    const truckHeadingRef = useRef(0);
    const tileFallbackUsedRef = useRef(false);
    const [isDarkMap, setIsDarkMap] = useState(appTheme !== 'light');
    const [routeVersion, setRouteVersion] = useState(0);
    const [internalExpanded, setInternalExpanded] = useState(false);
    const [cardMinimized, setCardMinimized] = useState(false);
    const [now, setNow] = useState(() => new Date());

    const isFullscreen = isExpandedExternal !== undefined ? isExpandedExternal : internalExpanded;
    const setFullscreen = (val) => {
      if (onExpandedChange) onExpandedChange(val);
      else setInternalExpanded(val);
    };

    // Live 1-second ticking clock
    useEffect(() => {
      const interval = setInterval(() => setNow(new Date()), 1000);
      return () => clearInterval(interval);
    }, []);

    // Escape key closes fullscreen map modal
    useEffect(() => {
      if (!isFullscreen) return;
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') setFullscreen(false);
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isFullscreen]);

    // CRITICAL LEAFLET FIX: Non-animated invalidateSize immediate + 150ms + post-glide on mount/fullscreen
    useEffect(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize({ animate: false });
      }
      const timer1 = setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize({ animate: false });
          if (lastBoundsRef.current && isFullscreen) {
            mapRef.current.fitBounds(lastBoundsRef.current, { padding: [46, 46], animate: false });
          }
        }
      }, 150);
      const timer2 = setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize({ animate: false });
        }
      }, 380);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    }, [isFullscreen]);

    // Exact OSRM distances (from shared top-level state) & Real-Time Clock ETA math
    const baseMetrics = getVehicleDistanceMetrics(vehicle, routeMetricsByVehicle);
    const nagawaraLiveDist = routeMetricsByVehicle && routeMetricsByVehicle[NAGAWARA_CORRIDOR.id]?.totalKm;
    const nagawaraTotal = +(Number(nagawaraLiveDist ?? NAGAWARA_CORRIDOR.defaultDistanceKm)).toFixed(1);
    const nagawaraCovered = +(nagawaraTotal * (nagawaraProgress / 100)).toFixed(1);
    const nagawaraRemaining = +(Math.max(0, nagawaraTotal - nagawaraCovered)).toFixed(1);

    const totalKm = nagawaraActive ? nagawaraTotal.toFixed(1) : baseMetrics.totalKm;
    const coveredKm = nagawaraActive ? nagawaraCovered.toFixed(1) : baseMetrics.coveredKm;
    const remainingKm = nagawaraActive ? nagawaraRemaining.toFixed(1) : baseMetrics.remainingKm;
    const coveredKmNum = nagawaraActive ? nagawaraCovered : baseMetrics.coveredKmNum;
    const remainingKmNum = nagawaraActive ? nagawaraRemaining : baseMetrics.remainingKmNum;
    const activeProgressPct = nagawaraActive ? nagawaraProgress : vehicle.progress;
    const activeOriginLabel = nagawaraActive ? 'Hebbal Depot' : vehicle.origin;
    const activeDestLabel = nagawaraActive ? 'Nagawara Jn → Segeehalli' : vehicle.destination;

    const avgSpeed = vehicle.speed > 0 ? vehicle.speed : 45;
    const elapsedHours = coveredKmNum / avgSpeed;
    const remainingHours = remainingKmNum / avgSpeed;
    const tripStartDate = new Date(now.getTime() - elapsedHours * 3600000);
    const estEndDate = new Date(now.getTime() + remainingHours * 3600000);

    const formatClock = (d) =>
      d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const liveClockStr = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const remainingTotalMin = Math.max(0, Math.round(remainingHours * 60));
    const timeRemainingLabel =
      remainingTotalMin < 60
        ? `${remainingTotalMin} min left`
        : `${Math.floor(remainingTotalMin / 60)}h ${remainingTotalMin % 60}m left`;

    const tripStartedStr = formatClock(tripStartDate);
    const estEndStr = formatClock(estEndDate);

    // Initialize Leaflet Map once with persistent OpenStreetMap layer & CARTO Voyager tileerror fallback
    useEffect(() => {
      if (!containerRef.current || mapRef.current || typeof L === 'undefined') return;

      const map = L.map(containerRef.current, {
        center: vehicle.originLatLng,
        zoom: 11,
        maxZoom: 19,
        zoomControl: false,
        attributionControl: true,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      const osmTiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
        crossOrigin: true,
      });

      osmTiles.on('tileerror', () => {
        if (!tileFallbackUsedRef.current && tileLayerRef.current) {
          tileFallbackUsedRef.current = true;
          tileLayerRef.current.setUrl('https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png');
        }
      });

      osmTiles.addTo(map);
      tileLayerRef.current = osmTiles;

      const routeGroup = L.layerGroup().addTo(map);
      routeLayerRef.current = routeGroup;
      mapRef.current = map;

      map.invalidateSize({ animate: false });
      const timer = setTimeout(() => {
        map.invalidateSize({ animate: false });
      }, 150);
      const timerPostGlide = setTimeout(() => {
        map.invalidateSize({ animate: false });
      }, 380);

      return () => {
        clearTimeout(timer);
        clearTimeout(timerPostGlide);
        if (truckMarkerRef.current) {
          truckMarkerRef.current.remove();
          truckMarkerRef.current = null;
        }
        truckKeyRef.current = '';
        map.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        routeLayerRef.current = null;
      };
    }, []);

    // Never unmount/clear tiles when switching Dark View <-> Street View, Nagawara, Focus Mode, or route; force crisp invalidateSize({ animate: false })
    const routeCoordSig = `${Number(vehicle.originLatLng[0]).toFixed(4)},${Number(vehicle.originLatLng[1]).toFixed(4)}->${Number(vehicle.destLatLng[0]).toFixed(4)},${Number(vehicle.destLatLng[1]).toFixed(4)}`;
    const routeIdentity = `${vehicle.vehicleNo}:${routeCoordSig}`;

    useEffect(() => {
      if (!mapRef.current) return;
      mapRef.current.invalidateSize({ animate: false });
      const t = setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize({ animate: false });
        }
      }, 150);
      return () => clearTimeout(t);
    }, [isDarkMap, cinematicFocus, nagawaraActive, vehicle.vehicleNo, routeCoordSig, layoutVersion]);

    // Sync map dark filter automatically when Light / Dark app theme toggles (keep map mounted & invalidateSize)
    useEffect(() => {
      setIsDarkMap(appTheme !== 'light');
      if (!mapRef.current) return;
      mapRef.current.invalidateSize({ animate: false });
      const t = setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize({ animate: false });
        }
      }, 150);
      return () => clearTimeout(t);
    }, [appTheme]);

    // High-Res Teleport flyTo when Quick Route Target 📍 Nagawara is clicked
    useEffect(() => {
      if (!nagawaraActive || nagawaraTrigger === 0 || !mapRef.current) return;
      lastFittedKeyRef.current = '';
      mapRef.current.invalidateSize({ animate: false });
      mapRef.current.flyTo([13.0285, 77.6190], 15, {
        animate: true,
        duration: 1.6,
        easeLinearity: 0.25,
      });
      const t = setTimeout(() => {
        if (mapRef.current) mapRef.current.invalidateSize({ animate: false });
      }, 150);
      return () => clearTimeout(t);
    }, [nagawaraActive, nagawaraTrigger]);

    // Effect A: Fetch Real OSRM Driving Route ONLY when vehicle route coordinates or Nagawara corridor changes (never cancelled by progress ticks)
    useEffect(() => {
      const cacheKey = nagawaraActive ? NAGAWARA_CORRIDOR.id : routeIdentity;
      if (OSRM_ROUTE_CACHE.has(cacheKey)) {
        setRouteVersion((v) => v + 1);
        return;
      }

      let cancelled = false;
      const coordsParam = nagawaraActive
        ? '77.5970,13.0358;77.6190,13.0285;77.7289,12.9840'
        : `${vehicle.originLatLng[1]},${vehicle.originLatLng[0]};${vehicle.destLatLng[1]},${vehicle.destLatLng[0]}`;
      const primaryUrl = `https://router.project-osrm.org/route/v1/driving/${coordsParam}?overview=full&geometries=geojson`;
      const mirrorUrl = `https://routing.openstreetmap.de/routed-car/route/v1/driving/${coordsParam}?overview=full&geometries=geojson`;

      const tryFetchOsrm = (url) =>
        fetch(url).then((res) => {
          if (!res.ok) throw new Error('OSRM HTTP error');
          return res.json();
        });

      tryFetchOsrm(primaryUrl)
        .catch(() => tryFetchOsrm(mirrorUrl))
        .then((data) => {
          if (cancelled) return;
          const route = data && data.routes && data.routes[0];
          if (!route || !route.geometry || !Array.isArray(route.geometry.coordinates) || route.geometry.coordinates.length < 2) {
            return;
          }
          const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
          const distKm = nagawaraActive
            ? NAGAWARA_CORRIDOR.defaultDistanceKm
            : Number((route.distance / 1000).toFixed(1));
          OSRM_ROUTE_CACHE.set(cacheKey, { coords, distanceKm: distKm });
          setRouteVersion((v) => v + 1);
        })
        .catch(() => {
          // Keep graceful fallback geometry if both OSRM endpoints are unreachable
        });

      return () => {
        cancelled = true;
      };
    }, [vehicle.vehicleNo, routeCoordSig, nagawaraActive]);

    // Effect B: Synchronously render OSRM golden road trails & smooth rotating top-down truck on every tick
    useEffect(() => {
      const map = mapRef.current;
      const routeGroup = routeLayerRef.current;
      if (!map || !routeGroup || typeof L === 'undefined') return;

      const cacheKey = nagawaraActive ? NAGAWARA_CORRIDOR.id : routeIdentity;
      const metricKey = nagawaraActive ? NAGAWARA_CORRIDOR.id : vehicle.vehicleNo;
      const cached = OSRM_ROUTE_CACHE.get(cacheKey);
      const fallbackCoords = nagawaraActive
        ? NAGAWARA_CORRIDOR.waypoints
        : [vehicle.originLatLng, vehicle.destLatLng];
      const safeCoords =
        cached && Array.isArray(cached.coords) && cached.coords.length >= 2 ? cached.coords : fallbackCoords;
      const isOsrmReady = !!(cached && Array.isArray(cached.coords) && cached.coords.length >= 2);
      const distKm = isOsrmReady
        ? cached.distanceKm
        : nagawaraActive
          ? NAGAWARA_CORRIDOR.defaultDistanceKm
          : vehicle.totalDistanceKm;

      if (onRouteMetricsUpdate && typeof distKm === 'number' && !Number.isNaN(distKm)) {
        onRouteMetricsUpdate(metricKey, distKm);
      }
      routeGroup.clearLayers();

      const pct = Math.min(100, Math.max(0, Number(nagawaraActive ? nagawaraProgress : vehicle.progress) || 0));
      const exactIdx = (safeCoords.length - 1) * (pct / 100);
      const splitIdx = Math.min(safeCoords.length - 1, Math.max(0, Math.floor(exactIdx)));
      const frac = exactIdx - splitIdx;

      const basePt = safeCoords[splitIdx];
      const nextPt = safeCoords[Math.min(safeCoords.length - 1, splitIdx + 1)];
      const livePos =
        splitIdx < safeCoords.length - 1 && frac > 0
          ? [
            basePt[0] + (nextPt[0] - basePt[0]) * frac,
            basePt[1] + (nextPt[1] - basePt[1]) * frac,
          ]
          : basePt;

      const coveredCoords =
        splitIdx >= 1 ? [...safeCoords.slice(0, splitIdx + 1), livePos] : [safeCoords[0], livePos];
      const remainingCoords =
        splitIdx < safeCoords.length - 1
          ? [livePos, ...safeCoords.slice(splitIdx + 1)]
          : [livePos, safeCoords[safeCoords.length - 1]];

      if (showRoutes) {
        // Remaining road ahead (subtle dashed amber-gold line)
        L.polyline(remainingCoords, {
          color: '#fbbf24',
          weight: 3.5,
          opacity: 0.45,
          dashArray: '6, 8',
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(routeGroup);

        // 3-Layer Glowing Golden Highway Trail along exact OSRM covered route
        // 1. Outer warm glow
        L.polyline(coveredCoords, {
          color: '#f59e0b',
          weight: 12,
          opacity: 0.22,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(routeGroup);

        // 2. Mid golden beam
        L.polyline(coveredCoords, {
          color: '#fbbf24',
          weight: 6,
          opacity: 0.55,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(routeGroup);

        // 3. Bright inner core
        L.polyline(coveredCoords, {
          color: '#fef08a',
          weight: 2.5,
          opacity: 1,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(routeGroup);

        // Origin Marker
        const originIcon = L.divIcon({
          className: '',
          html: `<div style="width:11px;height:11px;border-radius:9999px;background:#6366f1;border:2px solid #fff;box-shadow:0 0 12px #6366f1;"></div>`,
          iconSize: [11, 11],
          iconAnchor: [5, 5],
        });
        L.marker(safeCoords[0], { icon: originIcon })
          .bindPopup(`<div style="font-size:11px;"><b>Origin:</b> ${activeOriginLabel}<br/>Hub Dispatch Point</div>`)
          .addTo(routeGroup);

        // Nagawara Junction Midpoint Marker
        if (nagawaraActive) {
          const jnIcon = L.divIcon({
            className: '',
            html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;">
              <div style="width:13px;height:13px;border-radius:9999px;background:#f59e0b;border:2px solid #fff;box-shadow:0 0 14px #f59e0b;"></div>
              <div style="position:absolute;top:16px;white-space:nowrap;padding:2px 6px;border-radius:5px;background:#141417;border:1px solid #f59e0b;color:#f59e0b;font-family:JetBrains Mono,monospace;font-size:9px;font-weight:700;">
                Nagawara Jn · ORR
              </div>
            </div>`,
            iconSize: [13, 13],
            iconAnchor: [6, 6],
          });
          L.marker(NAGAWARA_CORRIDOR.waypoints[1], { icon: jnIcon })
            .bindPopup(`<div style="font-size:11px;"><b>Nagawara Junction</b><br/>Outer Ring Rd &amp; Thanisandra Main Rd</div>`)
            .addTo(routeGroup);
        }

        // Destination Marker
        const destIcon = L.divIcon({
          className: '',
          html: `<div style="width:11px;height:11px;border-radius:9999px;background:#22c55e;border:2px solid #fff;box-shadow:0 0 12px #22c55e;"></div>`,
          iconSize: [11, 11],
          iconAnchor: [5, 5],
        });
        L.marker(safeCoords[safeCoords.length - 1], { icon: destIcon })
          .bindPopup(`<div style="font-size:11px;"><b>Destination:</b> ${nagawaraActive ? 'Segeehalli Target' : vehicle.destination}<br/>Store: ${vehicle.storeId}</div>`)
          .addTo(routeGroup);
      }

      // Optional Alert Markers for Alerted Trucks when Show Alerts is ON
      if (showAlerts && Array.isArray(fleet)) {
        fleet.forEach((v) => {
          if (v.vehicleNo === vehicle.vehicleNo) return;
          const hasAlert = v.connectionStatus === 'Not Connected' || v.fuel < 30 || v.remainingKm < 1000;
          if (!hasAlert) return;
          const alertIcon = L.divIcon({
            className: '',
            html: `<div style="width:10px;height:10px;border-radius:9999px;background:${v.connectionStatus === 'Not Connected' ? '#ef4444' : '#f59e0b'};border:1.5px solid #0a0a0c;box-shadow:0 0 10px ${v.connectionStatus === 'Not Connected' ? '#ef4444' : '#f59e0b'};"></div>`,
            iconSize: [10, 10],
            iconAnchor: [5, 5],
          });
          L.marker(v.destLatLng, { icon: alertIcon })
            .bindPopup(`<div style="font-size:11px;"><b>${v.vehicleNo}</b> (${v.driver})<br/>Fuel: ${v.fuel.toFixed(1)}L · ${v.connectionStatus}</div>`)
            .addTo(routeGroup);
        });
      }

      // Top-Down Animated Rotating 8FT Cargo Truck Marker (Persistent for 0.95s linear glide)
      const isAlertState = vehicle.connectionStatus === 'Not Connected' || vehicle.eta === 'Delayed';
      const markerHex = isAlertState && showAlerts ? '#ef4444' : '#fbbf24';

      let p1 = safeCoords[splitIdx];
      let p2 = p1;
      for (let k = splitIdx + 1; k < safeCoords.length; k++) {
        const cand = safeCoords[k];
        if (Math.abs(cand[0] - p1[0]) > 1e-6 || Math.abs(cand[1] - p1[1]) > 1e-6) {
          p2 = cand;
          break;
        }
      }
      if (p2 === p1 && splitIdx > 0) {
        for (let k = splitIdx - 1; k >= 0; k--) {
          const cand = safeCoords[k];
          if (Math.abs(p1[0] - cand[0]) > 1e-6 || Math.abs(p1[1] - cand[1]) > 1e-6) {
            p1 = cand;
            p2 = safeCoords[splitIdx];
            break;
          }
        }
      }
      const rawHeading = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * (180 / Math.PI);
      const headingDelta = ((rawHeading - truckHeadingRef.current + 540) % 360) - 180;
      const smoothHeading = Number.isFinite(headingDelta) ? truckHeadingRef.current + headingDelta : rawHeading;
      truckHeadingRef.current = smoothHeading;

      const truckBadgeLabel = nagawaraActive ? 'LIVE RADAR TRUCK' : vehicle.vehicleNo;
      const popupHtml = `<div style="font-size:11px;line-height:1.45;">
            <b style="color:${markerHex};">${truckBadgeLabel}</b> (${vehicle.jioTag})<br/>
            Driver: ${vehicle.driver}<br/>
            Speed: ${vehicle.speedLabel} • Covered: ${coveredKm} km / Remaining: ${remainingKm} km
          </div>`;

      const markerSignature = `${cacheKey}-${isAlertState ? 'alert' : 'ok'}-${nagawaraActive ? 'nag' : 'std'}`;

      if (!truckMarkerRef.current || truckKeyRef.current !== markerSignature) {
        if (truckMarkerRef.current) {
          truckMarkerRef.current.remove();
        }
        truckKeyRef.current = markerSignature;
        const gradId = `beam-${cacheKey.replace(/[^a-zA-Z0-9]/g, '')}`;
        const truckIcon = L.divIcon({
          className: 'pr-smooth-truck-marker',
          html: `<div style="position:relative;width:44px;height:68px;display:flex;align-items:center;justify-content:center;">
              <div class="pr-truck-rotator" style="width:44px;height:68px;display:flex;align-items:center;justify-content:center;transform:rotate(${smoothHeading}deg);filter:drop-shadow(0 6px 10px rgba(0,0,0,0.8));">
                <svg viewBox="0 0 44 68" width="40" height="62" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="${gradId}" x1="0" y1="1" x2="0" y2="0">
                      <stop offset="0%" stop-color="#fef08a" stop-opacity="0.58" />
                      <stop offset="60%" stop-color="#fbbf24" stop-opacity="0.18" />
                      <stop offset="100%" stop-color="#fef08a" stop-opacity="0" />
                    </linearGradient>
                  </defs>
                  <ellipse cx="22" cy="37" rx="13" ry="23" fill="${markerHex}" fill-opacity="0.14" />
                  <polygon points="15,15 8,0 20,0 18,15" fill="url(#${gradId})" />
                  <polygon points="26,15 24,0 36,0 29,15" fill="url(#${gradId})" />
                  <rect x="11.5" y="18" width="2.5" height="6" rx="1" fill="#090d16" />
                  <rect x="30" y="18" width="2.5" height="6" rx="1" fill="#090d16" />
                  <rect x="11" y="34" width="2.5" height="6.5" rx="1" fill="#090d16" />
                  <rect x="30.5" y="34" width="2.5" height="6.5" rx="1" fill="#090d16" />
                  <rect x="11" y="48" width="2.5" height="6.5" rx="1" fill="#090d16" />
                  <rect x="30.5" y="48" width="2.5" height="6.5" rx="1" fill="#090d16" />
                  <rect x="10.5" y="16" width="3" height="1.8" rx="0.7" fill="#e2e8f0" />
                  <rect x="30.5" y="16" width="3" height="1.8" rx="0.7" fill="#e2e8f0" />
                  <rect x="14" y="13.5" width="16" height="12.5" rx="3.2" fill="#f8fafc" stroke="#fbbf24" stroke-width="1.2" />
                  <path d="M 15.5 17 C 15.5 15.6 17 15 22 15 C 27 15 28.5 15.6 28.5 17 L 28 19.8 L 16 19.8 Z" fill="#0f172a" />
                  <rect x="19" y="21" width="6" height="3" rx="1" fill="#fbbf24" opacity="0.85" />
                  <rect x="14.8" y="13.2" width="3.2" height="1.6" rx="0.7" fill="#fef08a" />
                  <rect x="26" y="13.2" width="3.2" height="1.6" rx="0.7" fill="#fef08a" />
                  <rect x="18" y="25.8" width="8" height="2" fill="#334155" />
                  <rect x="13" y="27.2" width="18" height="33" rx="2.5" fill="#131c2e" stroke="#475569" stroke-width="1.2" />
                  <rect x="14.5" y="28.7" width="15" height="30" rx="1.6" fill="#0f172a" stroke="#1e293b" stroke-width="0.8" />
                  <line x1="15.5" y1="33" x2="28.5" y2="33" stroke="#334155" stroke-width="1" />
                  <line x1="15.5" y1="38.5" x2="28.5" y2="38.5" stroke="#334155" stroke-width="1" />
                  <line x1="15.5" y1="44" x2="28.5" y2="44" stroke="#334155" stroke-width="1" />
                  <line x1="15.5" y1="49.5" x2="28.5" y2="49.5" stroke="#334155" stroke-width="1" />
                  <line x1="15.5" y1="55" x2="28.5" y2="55" stroke="#334155" stroke-width="1" />
                  <rect x="20.7" y="29.5" width="2.6" height="28" rx="1" fill="${markerHex}" opacity="0.75" />
                  <rect x="14.5" y="59.4" width="3" height="1.3" rx="0.5" fill="#ef4444" />
                  <rect x="26.5" y="59.4" width="3" height="1.3" rx="0.5" fill="#ef4444" />
                </svg>
              </div>
              <div style="position:absolute;top:-19px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:2px 7px;border-radius:6px;background:rgba(14,14,17,0.92);border:1px solid ${markerHex};color:${markerHex === '#ef4444' ? '#fca5a5' : '#fef08a'};font-family:JetBrains Mono,monospace;font-size:9px;font-weight:800;letter-spacing:0.03em;box-shadow:0 4px 12px rgba(0,0,0,0.75);pointer-events:none;">
                ${truckBadgeLabel}
              </div>
            </div>`,
          iconSize: [44, 68],
          iconAnchor: [22, 34],
        });
        truckMarkerRef.current = L.marker(livePos, { icon: truckIcon, zIndexOffset: 650 })
          .bindPopup(popupHtml)
          .addTo(map);
      } else {
        truckMarkerRef.current.setLatLng(livePos);
        const markerEl = truckMarkerRef.current.getElement();
        if (markerEl) {
          const rotatorEl = markerEl.querySelector('.pr-truck-rotator');
          if (rotatorEl) {
            rotatorEl.style.transform = `rotate(${smoothHeading}deg)`;
          }
        }
        truckMarkerRef.current.setPopupContent(popupHtml);
      }

      // Fit bounds for regular vehicle selection (Nagawara uses flyTo zoom 15 above)
      const bounds = L.latLngBounds(safeCoords);
      lastBoundsRef.current = bounds;
      if (!nagawaraActive) {
        const fitKey = `${routeIdentity}-${isOsrmReady ? 'osrm' : 'init'}`;
        if (lastFittedKeyRef.current !== fitKey && (!lastFittedKeyRef.current.startsWith(routeIdentity + '-') || isOsrmReady)) {
          lastFittedKeyRef.current = fitKey;
          map.flyToBounds(bounds, {
            padding: [55, 55],
            animate: true,
            duration: 1.35,
            easeLinearity: 0.25,
          });
        }
      }
    }, [vehicle, showRoutes, showAlerts, nagawaraActive, nagawaraProgress, routeVersion, routeIdentity]);

    const warningNote =
      vehicle.connectionStatus === 'Not Connected'
        ? `GPS Link Alert: ${vehicle.jioTag} reporting Not Connected`
        : vehicle.fuel < 30
          ? `Low Diesel Watch: ${vehicle.fuel.toFixed(1)} L remaining`
          : vehicle.eta === 'Delayed'
            ? `Corridor Delay Alert: Inspect route telemetry`
            : null;

    return (
      <>
        {/* Fullscreen Backdrop */}
        {isFullscreen && (
          <div
            className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm animate-backdrop-fade"
            onClick={() => setFullscreen(false)}
          />
        )}

        <div
          className={
            isFullscreen
              ? 'fixed inset-4 z-50 bg-[#0a0a0c]/95 backdrop-blur-2xl rounded-2xl border border-[#242429] flex flex-col p-4 gap-3 shadow-[0_25px_70px_rgba(0,0,0,0.9)] animate-modal-pop'
              : 'flex flex-col flex-1 min-h-0 gap-2.5'
          }
        >
          {/* Fullscreen Modal Header */}
          {isFullscreen && (
            <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-[#242429]">
              <div className="flex items-center gap-3">
                <img src="./logo.png" alt="Premier Roadways" className="w-8 h-8 rounded-lg object-cover border border-amber-400/30 shadow-md" />
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white tracking-wide">
                    {vehicle.vehicleNo} — {vehicle.origin} → {vehicle.destination}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400">
                    Driver: {vehicle.driver} • Store: {vehicle.storeId} • {vehicle.jioTag}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#22c55e]/15 border border-[#22c55e]/35 text-[#22c55e] text-[11px] font-mono font-bold tabular-nums">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-ping" />
                  LIVE {liveClockStr}
                </span>
                <button
                  type="button"
                  onClick={() => setFullscreen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141417] hover:bg-[#ef4444]/20 border border-[#242429] hover:border-[#ef4444]/50 text-xs font-bold text-white transition-all cursor-pointer"
                  title="Close Fullscreen Map (Esc)"
                >
                  ✕ Close
                </button>
              </div>
            </div>
          )}

          {/* Full-Bleed Interactive Map Container (Drag-isolated so panning map never drags parent card) */}
          <div
            className={`relative flex-1 min-h-[380px] rounded-2xl overflow-hidden border border-[#242429] ${isFullscreen ? 'min-h-0' : mapHeightClass}`}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onDragStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <div
              ref={containerRef}
              className={`w-full h-full min-h-[380px] ${isDarkMap ? 'map-dark-filter' : ''}`}
            />

            {/* Floating Top-Center Map HUD */}
            <div className="hidden lg:flex items-center gap-2.5 xl:gap-3 absolute top-3 left-1/2 -translate-x-1/2 z-[500] px-3.5 py-1.5 rounded-full bg-[#0e0e11]/88 border border-[#fbbf24]/35 backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.75)] tabular-nums pointer-events-none whitespace-nowrap">
              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                <span className="text-slate-400 uppercase tracking-wider">Distance Covered</span>
                <strong className="text-[#fef08a] font-bold">{coveredKm} / {totalKm} km</strong>
              </div>
              <span className="w-px h-3 bg-white/15" />
              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                <span className="text-slate-400 uppercase tracking-wider">Remaining</span>
                <strong className="text-[#fbbf24] font-bold">{remainingKm} km</strong>
              </div>
              <span className="w-px h-3 bg-white/15" />
              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />
                <span className="text-slate-400 uppercase tracking-wider">Live Clock / ETA</span>
                <strong className="text-[#22c55e] font-bold">{liveClockStr} · {estEndStr}</strong>
              </div>
            </div>

            {/* Top-Right Compass + Map Controls */}
            <div className="absolute top-3 right-3 z-[500] flex flex-col items-end gap-2">
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {onTriggerNagawara && (
                  <button
                    type="button"
                    onClick={onTriggerNagawara}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[10px] font-mono font-bold backdrop-blur-md shadow-lg transition-all duration-200 cursor-pointer ${nagawaraActive
                      ? 'bg-[#fbbf24] text-[#0a0a0c] border-[#fef08a] shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                      : 'bg-[#141417]/90 hover:bg-[#242429] text-[#fbbf24] border-[#f59e0b]/40'
                      }`}
                    title="Fly to Nagawara Junction / ORR High-Res Corridor (Zoom 15)"
                  >
                    📍 Nagawara
                  </button>
                )}

                {onToggleCinematic && (
                  <button
                    type="button"
                    onClick={onToggleCinematic}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[10px] font-mono font-bold backdrop-blur-md shadow-lg transition-all duration-200 cursor-pointer ${cinematicFocus
                      ? 'bg-[#fef08a] text-[#0a0a0c] border-[#fef08a] shadow-[0_0_18px_rgba(254,240,138,0.45)]'
                      : 'bg-[#141417]/90 hover:bg-[#242429] text-slate-100 border-[#242429]'
                      }`}
                    title="Toggle Cinematic Focus Mode (Blur Surroundings)"
                  >
                    🎬 {cinematicFocus ? 'Exit Focus' : 'Focus Mode'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsDarkMap((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#141417]/90 hover:bg-[#242429] border border-[#242429] text-[10px] font-mono font-semibold text-slate-100 backdrop-blur-md shadow-lg transition-all duration-200 cursor-pointer"
                  title="Toggle Dark / Street Map"
                >
                  <Icon name="layers" className="w-3.5 h-3.5 text-[#eaf5a0]" />
                  {isDarkMap ? 'Street View' : 'Dark View'}
                </button>

                {!isFullscreen && (
                  <button
                    type="button"
                    onClick={() => setFullscreen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#eaf5a0] hover:bg-white text-[#0a0a0c] text-[10px] font-mono font-bold shadow-lg transition-all duration-200 cursor-pointer"
                    title="Expand Map to Fullscreen"
                  >
                    <span>⤢</span>
                    <span className="hidden sm:inline">Expand</span>
                  </button>
                )}
              </div>

              {/* Compass Widget */}
              <MapCompassWidget speed={vehicle.speed} />
            </div>

            {/* Floating Glassmorphic Vehicle Telemetry Overlay Card (Left) */}
            {showFloatingCard && !cardMinimized && (
              <div className="hidden md:flex flex-col gap-2.5 absolute top-3 left-3 z-[500] md:w-[305px] xl:w-[335px] max-w-[calc(100%-96px)] map-overlay-card rounded-2xl p-3.5 animate-tab-enter">
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#242429] border border-white/10 flex items-center justify-center text-[#eaf5a0] flex-shrink-0">
                      <Icon name="truck" className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-sm font-extrabold text-white">{vehicle.vehicleNo}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold ${vehicle.connectionStatus === 'Connected'
                            ? 'bg-[#22c55e]/20 text-[#22c55e]'
                            : 'bg-[#ef4444]/20 text-[#ef4444]'
                            }`}
                        >
                          {vehicle.connectionStatus === 'Connected' ? 'Active' : 'Alert'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#242429] text-[9px] font-mono text-slate-300">
                          {vehicle.type}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {vehicle.driver}
                        <CaptainBadge driverName={vehicle.driver} />
                        <span className="text-slate-500"> · {vehicle.storeId}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCardMinimized(true)}
                    className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white flex items-center justify-center text-xs cursor-pointer"
                    title="Minimize Overlay Card"
                  >
                    ×
                  </button>
                </div>

                {/* Route Progress Section */}
                <div className="bg-[#0a0a0c]/75 border border-[#242429] rounded-xl p-2.5 tabular-nums">
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="font-semibold text-white truncate pr-2">
                      {activeOriginLabel} → {activeDestLabel}
                    </span>
                    <span className="font-mono font-bold text-[#eaf5a0] flex-shrink-0">
                      {totalKm} km <span className="text-slate-400">{Number(activeProgressPct).toFixed(0)}%</span>
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#242429] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#2dd4bf] transition-all duration-700 ease-out"
                      style={{ width: `${activeProgressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mt-2">
                    <span>Covered: <strong className="text-[#2dd4bf]">{coveredKm} km</strong></span>
                    <span>Remaining: <strong className="text-[#f59e0b]">{remainingKm} km</strong></span>
                  </div>
                </div>

                {/* Dual Gauges: Radial Speedometer (Left) + Circular Liquid-Wave Fuel (Right) */}
                <div className="grid grid-cols-2 gap-2.5">
                  <RadialSpeedGauge speed={vehicle.speed} />
                  <LiquidFuelGauge fuel={vehicle.fuel} avgMileage={vehicle.avgMileage} />
                </div>

                {/* Warning / Direct Contact Bar */}
                {warningNote ? (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#f59e0b]/12 border border-[#f59e0b]/30 text-[10px] font-mono text-[#f59e0b]">
                    <span className="truncate">⚠ {warningNote}</span>
                    {onReportIssue && (
                      <button
                        type="button"
                        onClick={() => onReportIssue(vehicle.vehicleNo)}
                        className="text-[9px] font-bold underline cursor-pointer flex-shrink-0"
                      >
                        SOS
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1.5">
                    <a
                      href={toTelHref(vehicle.phone)}
                      className="flex-1 py-1.5 rounded-lg bg-[#22c55e]/15 hover:bg-[#22c55e]/25 border border-[#22c55e]/30 text-center text-[10px] font-mono font-bold text-[#22c55e] transition-colors"
                    >
                      📞 Call
                    </a>
                    <a
                      href={toWaHref(
                        vehicle.phone,
                        `[PR Premier Roadways] Hi ${vehicle.driver}, checking status on ${vehicle.vehicleNo} (Store ${vehicle.storeId}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 rounded-lg bg-[#eaf5a0]/15 hover:bg-[#eaf5a0]/25 border border-[#eaf5a0]/35 text-center text-[10px] font-mono font-bold text-[#eaf5a0] transition-colors"
                    >
                      💬 WhatsApp
                    </a>
                    {onReportIssue && (
                      <button
                        type="button"
                        onClick={() => onReportIssue(vehicle.vehicleNo)}
                        className="flex-1 py-1.5 rounded-lg bg-[#ef4444]/15 hover:bg-[#ef4444]/25 border border-[#ef4444]/35 text-center text-[10px] font-mono font-bold text-[#ef4444] transition-colors cursor-pointer"
                      >
                        🚨 Report
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Restore Overlay Button if minimized */}
            {showFloatingCard && cardMinimized && (
              <button
                type="button"
                onClick={() => setCardMinimized(false)}
                className="hidden md:inline-flex items-center gap-1.5 absolute top-3 left-3 z-[500] px-3 py-1.5 rounded-xl bg-[#141417]/95 border border-[#242429] text-[11px] font-mono font-bold text-[#eaf5a0] shadow-lg cursor-pointer"
              >
                ◩ Show {vehicle.vehicleNo} Card
              </button>
            )}

            {/* Bottom-Left Route Chip */}
            <div className="absolute bottom-3 left-3 z-[500] px-2.5 py-1 rounded-lg bg-[#141417]/90 border border-[#242429] text-[10px] font-mono text-slate-200 backdrop-blur-md pointer-events-none">
              <span className="text-[#eaf5a0] font-bold">{nagawaraActive ? 'LIVE RADAR TRUCK' : vehicle.jioTag}</span>
              <span className="text-slate-500 mx-1.5">•</span>
              <span>{activeOriginLabel} → {activeDestLabel}</span>
            </div>
          </div>

          {/* Bottom HUD / Distance Bar */}
          {isFullscreen ? (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-[#141417] border border-[#242429] rounded-xl p-3 text-center tabular-nums shadow-xl">
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Vehicle No.</span>
                <span className="text-xs font-mono font-bold text-[#eaf5a0]">{nagawaraActive ? 'LIVE RADAR TRUCK' : vehicle.vehicleNo}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Route</span>
                <span className="text-xs font-semibold text-white truncate block">{activeOriginLabel} → {activeDestLabel}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Total Distance</span>
                <span className="text-xs font-mono font-bold text-white">{totalKm} km</span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Remaining</span>
                <span className="text-xs font-mono font-bold text-[#f59e0b]">{remainingKm} km ({timeRemainingLabel})</span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Trip Started</span>
                <span className="text-xs font-mono font-bold text-slate-200">{tripStartedStr}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Est. End Time (ETA)</span>
                <span className="text-xs font-mono font-bold text-[#22c55e]">{estEndStr}</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-[#0e0e11] border border-[#242429] rounded-xl px-3 py-2 text-center tabular-nums">
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 block">Total</span>
                <span className="text-xs font-mono font-bold text-white">{totalKm} km</span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 block">Covered</span>
                <span className="text-xs font-mono font-bold text-[#eaf5a0]">{coveredKm} km</span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 block">Remaining</span>
                <span className="text-xs font-mono font-bold text-[#f59e0b]">{remainingKm} km</span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 block">Time Left</span>
                <span className="text-xs font-mono font-bold text-[#22c55e]">{timeRemainingLabel}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 block">Trip Started</span>
                <span className="text-xs font-mono font-bold text-slate-200">{tripStartedStr}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 block">LIVE Clock · ETA</span>
                <span className="text-[11px] font-mono font-bold text-[#22c55e]">{liveClockStr} · {estEndStr}</span>
              </div>
            </div>
          )}
        </div>
      </>
    );
  };

  Object.assign(window.PR.UI, {
    FleetLeafletMap,
  });
})();
