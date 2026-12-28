// =========================================================================
// [PR] PREMIER ROADWAYS — Root Application Shell, Live Sim & Modals
// =========================================================================
(() => {
  const { useState, useMemo, useEffect, useRef } = React;
  const {
    FLEET_DATA,
    EXTRA_DRIVERS,
    SHIFT_CAPTAINS,
    NAGAWARA_CORRIDOR,
    DOCS_STORAGE_KEY,
    buildDefaultVehicleDocs,
    NAV_ITEMS,
    STORAGE_KEY,
    THEME_STORAGE_KEY,
    LAYOUT_STORAGE_KEY,
    DEFAULT_LAYOUT_ORDER,
  } = window.PR.DataStore;
  const { toTelHref, toWaHref, getVehicleDocReadiness, mergeLayoutOrder } = window.PR.Utils;
  const {
    Icon,
    MainDashboard,
    TripsDashboard,
    DevicesDashboard,
    DriversDashboard,
    DieselDashboard,
    MaintenanceDashboard,
    DocumentsDashboard,
  } = window.PR.UI;

  const App = () => {
    const [activeTab, setActiveTab] = useState('Dashboard');
    const [fleet, setFleet] = useState(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length === FLEET_DATA.length) {
            return parsed.map((item, idx) => ({ ...FLEET_DATA[idx], ...item }));
          }
        }
      } catch (e) {
        // Ignore malformed localStorage
      }
      return FLEET_DATA;
    });
    const [selectedVehicleNo, setSelectedVehicleNo] = useState(FLEET_DATA[0].vehicleNo);
    const [highlightedVehicleNo, setHighlightedVehicleNo] = useState(null);
    const [globalSearch, setGlobalSearch] = useState('');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [routeMetricsByVehicle, setRouteMetricsByVehicle] = useState({});
    const [isSimulating, setIsSimulating] = useState(false);
    const [cinematicFocus, setCinematicFocus] = useState(false);
    const [theme, setTheme] = useState(() => {
      try {
        return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
      } catch (e) {
        return 'dark';
      }
    });
    const [dragMode, setDragMode] = useState(false);
    const [layoutOrder, setLayoutOrder] = useState(() => {
      try {
        const saved = localStorage.getItem(LAYOUT_STORAGE_KEY);
        return mergeLayoutOrder(saved ? JSON.parse(saved) : null, DEFAULT_LAYOUT_ORDER);
      } catch (e) {
        return mergeLayoutOrder(null, DEFAULT_LAYOUT_ORDER);
      }
    });
    const [layoutVersion, setLayoutVersion] = useState(0);
    const [nagawaraActive, setNagawaraActive] = useState(false);
    const [nagawaraTrigger, setNagawaraTrigger] = useState(0);
    const [nagawaraProgress, setNagawaraProgress] = useState(NAGAWARA_CORRIDOR.defaultProgress);
    const nagawaraActiveRef = useRef(false);
    useEffect(() => {
      nagawaraActiveRef.current = nagawaraActive;
    }, [nagawaraActive]);
    const [notifOpen, setNotifOpen] = useState(false);
    const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
    const [emergencyVehicleNo, setEmergencyVehicleNo] = useState(FLEET_DATA[0].vehicleNo);
    const [emergencyIncidentType, setEmergencyIncidentType] = useState('Breakdown');
    const [emergencyRouteTarget, setEmergencyRouteTarget] = useState('Shift-A Captain (Shashank K)');
    const [emergencyNote, setEmergencyNote] = useState('');
    const [toastMessage, setToastMessage] = useState(null);
    const [emergencyAlerts, setEmergencyAlerts] = useState(() => {
      try {
        const saved = localStorage.getItem('pr_premier_roadways_emergency_alerts');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {
        // Ignore malformed localStorage
      }
      return [];
    });
    const [refillLogs, setRefillLogs] = useState(() => {
      try {
        const saved = localStorage.getItem('pr_premier_roadways_refill_log');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {
        // Ignore malformed localStorage
      }
      return [];
    });
    const [vehicleDocs, setVehicleDocs] = useState(() => {
      const defaults = buildDefaultVehicleDocs();
      try {
        const saved = localStorage.getItem(DOCS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const hydrated = { ...defaults };
            Object.keys(defaults).forEach((vNo) => {
              if (Array.isArray(parsed[vNo])) {
                const missingDefaults = (defaults[vNo] || []).filter(
                  (defDoc) => !parsed[vNo].some((existingDoc) => existingDoc && existingDoc.docType === defDoc.docType)
                );
                hydrated[vNo] = missingDefaults.length > 0 ? [...parsed[vNo], ...missingDefaults] : parsed[vNo];
              }
            });
            return hydrated;
          }
        }
      } catch (e) {
        // Ignore malformed localStorage
      }
      return defaults;
    });

    const selectedVehicle = useMemo(
      () => fleet.find((v) => v.vehicleNo === selectedVehicleNo) || fleet[0],
      [fleet, selectedVehicleNo]
    );

    const avgFuelPct = useMemo(() => {
      const total = fleet.reduce((sum, v) => sum + v.fuel, 0);
      return Math.round((total / (fleet.length * 70)) * 100);
    }, [fleet]);

    // Persist fleet state, emergency alerts & refill logs to localStorage
    useEffect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fleet));
      } catch (e) {
        // Ignore storage quota errors
      }
    }, [fleet]);

    useEffect(() => {
      try {
        localStorage.setItem('pr_premier_roadways_emergency_alerts', JSON.stringify(emergencyAlerts));
      } catch (e) {
        // Ignore storage quota errors
      }
    }, [emergencyAlerts]);

    useEffect(() => {
      try {
        localStorage.setItem('pr_premier_roadways_refill_log', JSON.stringify(refillLogs));
      } catch (e) {
        // Ignore storage quota errors
      }
    }, [refillLogs]);

    useEffect(() => {
      try {
        localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(vehicleDocs));
      } catch (e) {
        // Ignore storage quota errors cleanly
      }
    }, [vehicleDocs]);

    // Sync Light / Dark Mode class & persist in localStorage
    useEffect(() => {
      const rootEl = document.documentElement;
      if (theme === 'light') {
        rootEl.classList.remove('dark');
        rootEl.classList.add('light-mode');
      } else {
        rootEl.classList.remove('light-mode');
        rootEl.classList.add('dark');
      }
      try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch (e) {
        // Ignore storage quota errors
      }
    }, [theme]);

    // Persist Drag Mode section ordering to localStorage
    useEffect(() => {
      try {
        localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layoutOrder));
      } catch (e) {
        // Ignore storage quota errors
      }
    }, [layoutOrder]);

    // Live Simulation Mode: 1-second interval advancing ALL 11 vehicles simultaneously
    useEffect(() => {
      if (!isSimulating) return;
      const interval = setInterval(() => {
        setFleet((prev) =>
          prev.map((v) => {
            const baseAvgSpeed = v.avgSpeed || 45;
            const progressStep = +(0.3 + baseAvgSpeed / 200).toFixed(2);
            const nextProgress = v.progress + progressStep >= 100 ? 5 : +(v.progress + progressStep).toFixed(2);
            const liveSpeed = Math.max(20, Math.round(baseAvgSpeed + (Math.random() * 4 - 2)));
            const nextOdo = +(v.currentOdo + 0.2).toFixed(1);
            const nextRemainingKm = Math.max(0, +(v.nextDueOdo - nextOdo).toFixed(1));
            const fuelBurned = 0.2 / (v.avgMileage || 13.0);
            const nextFuel = Math.max(5, +(v.fuel - fuelBurned).toFixed(2));
            return {
              ...v,
              progress: nextProgress,
              speed: liveSpeed,
              speedLabel: `${liveSpeed} km/h`,
              currentOdo: nextOdo,
              remainingKm: nextRemainingKm,
              fuel: nextFuel,
              fuelLabel: `${nextFuel.toFixed(1)} L`,
            };
          })
        );
        if (nagawaraActiveRef.current) {
          setNagawaraProgress((prevProg) => (prevProg + 0.5 >= 100 ? 5 : +(prevProg + 0.5).toFixed(2)));
        }
      }, 1000);
      return () => clearInterval(interval);
    }, [isSimulating]);

    // Dynamic Notification Center Alerts (Emergency + Hardware + Service + Fuel)
    const alerts = useMemo(() => {
      const list = [...emergencyAlerts];
      fleet.forEach((v) => {
        if (v.connectionStatus === 'Not Connected') {
          list.push({
            id: `hw-${v.vehicleNo}`,
            type: 'Hardware Alert',
            tab: 'Devices',
            vehicleNo: v.vehicleNo,
            message: `${v.vehicleNo} (${v.jioTag}) — GPS Not Connected`,
            tone: 'rose',
          });
        }
        if (v.remainingKm < 1000) {
          list.push({
            id: `svc-${v.vehicleNo}`,
            type: 'Service Alert',
            tab: 'Maintenance',
            vehicleNo: v.vehicleNo,
            message: `${v.vehicleNo} — Only ${v.remainingKm.toLocaleString()} km until 10,000 km service`,
            tone: 'amber',
          });
        }
        if (v.fuel < 30) {
          list.push({
            id: `fuel-${v.vehicleNo}`,
            type: 'Fuel Alert',
            tab: 'Diesel Dashboard',
            vehicleNo: v.vehicleNo,
            message: `${v.vehicleNo} — Low diesel (${v.fuel.toFixed(1)} L remaining)`,
            tone: 'amber',
          });
        }
      });
      return list;
    }, [fleet, emergencyAlerts]);

    const handleSelectVehicle = (vehicle) => {
      setNagawaraActive(false);
      setSelectedVehicleNo(vehicle.vehicleNo);
    };

    const handleRouteMetricsUpdate = (vehicleNo, totalKm) => {
      setRouteMetricsByVehicle((prev) => {
        if (prev[vehicleNo]?.totalKm === totalKm) return prev;
        return { ...prev, [vehicleNo]: { totalKm } };
      });
    };

    const handleInspectVehicle = (vehicle) => {
      setNagawaraActive(false);
      setSelectedVehicleNo(vehicle.vehicleNo);
      setActiveTab('Dashboard');
    };

    const handleTriggerNagawara = () => {
      setNagawaraActive(true);
      setNagawaraProgress(NAGAWARA_CORRIDOR.defaultProgress);
      setNagawaraTrigger((prev) => prev + 1);
    };

    const handleToggleCinematic = () => {
      setCinematicFocus((prev) => !prev);
    };

    const handleToggleTheme = () => {
      setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    };

    const handleToggleDragMode = () => {
      setCinematicFocus(false);
      setDragMode((prev) => !prev);
    };

    const handleMoveSection = (tabKey, fromId, targetId, position = 'after') => {
      setLayoutOrder((prev) => {
        const current = [...(prev[tabKey] || DEFAULT_LAYOUT_ORDER[tabKey] || [])];
        const fromIdx = current.indexOf(fromId);
        const targetIdx = current.indexOf(targetId);
        if (fromIdx === -1 || targetIdx === -1 || fromId === targetId) return prev;
        current.splice(fromIdx, 1);
        const adjustedTargetIdx = current.indexOf(targetId);
        const insertIdx = position === 'before' ? adjustedTargetIdx : adjustedTargetIdx + 1;
        current.splice(insertIdx, 0, fromId);
        return { ...prev, [tabKey]: current };
      });
      setLayoutVersion((v) => v + 1);
    };

    const handleMoveSectionByOffset = (tabKey, sectionId, delta) => {
      setLayoutOrder((prev) => {
        const current = [...(prev[tabKey] || DEFAULT_LAYOUT_ORDER[tabKey] || [])];
        const idx = current.indexOf(sectionId);
        const nextIdx = idx + delta;
        if (idx === -1 || nextIdx < 0 || nextIdx >= current.length) return prev;
        const [moved] = current.splice(idx, 1);
        current.splice(nextIdx, 0, moved);
        return { ...prev, [tabKey]: current };
      });
      setLayoutVersion((v) => v + 1);
    };

    const handleResetLayout = () => {
      setLayoutOrder(mergeLayoutOrder(null, DEFAULT_LAYOUT_ORDER));
      setLayoutVersion((v) => v + 1);
      try {
        localStorage.removeItem(LAYOUT_STORAGE_KEY);
      } catch (e) {
        // Ignore
      }
      setToastMessage('Dashboard layout reset to default');
      setTimeout(() => setToastMessage(null), 3000);
    };

    const handleCreateTrip = ({
      vehicleNo,
      origin,
      destination,
      originLatLng,
      destLatLng,
      storeId,
      targetEta,
      tripNote,
      estimatedKm,
    }) => {
      const cleanOrigin = origin.trim();
      const cleanDest = destination.trim();
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const oLat = Number(originLatLng[0]);
      const oLng = Number(originLatLng[1]);
      const dLat = Number(destLatLng[0]);
      const dLng = Number(destLatLng[1]);
      const estDistKm = Number(estimatedKm) || 15.0;

      setFleet((prev) =>
        prev.map((v) => {
          if (v.vehicleNo !== vehicleNo) return v;
          const resolvedStoreId = storeId || v.storeId;
          const resolvedEta = targetEta || 'On Time';
          const nextSpeed = v.speed > 0 ? v.speed : Math.round(v.avgSpeed || 42);
          const originShort = cleanOrigin.split(',')[0].trim();
          const destShort = cleanDest.split(',')[0].trim();
          return {
            ...v,
            origin: cleanOrigin,
            destination: cleanDest,
            originLatLng: [oLat, oLng],
            destLatLng: [dLat, dLng],
            storeId: resolvedStoreId,
            progress: 0,
            driverStatus: 'ACTIVE',
            speed: nextSpeed,
            speedLabel: `${nextSpeed} km/h`,
            eta: resolvedEta,
            totalDistanceKm: estDistKm,
            location: cleanOrigin,
            lat: `${oLat.toFixed(4)}° N`,
            lng: `${oLng.toFixed(4)}° E`,
            checkpoints: [
              {
                time: nowTime,
                place: cleanOrigin,
                status: 'Departed',
                note: tripNote || `Manifest ${resolvedStoreId} dispatched • ${v.jioTag}`,
              },
              {
                time: resolvedEta,
                place: `${originShort} → ${destShort} Corridor`,
                status: 'In Transit',
                note: `0% dispatched • Est. ${estDistKm.toFixed(1)} km live corridor`,
              },
              {
                time: 'Scheduled',
                place: cleanDest,
                status: 'Arriving',
                note: `Target ETA: ${resolvedEta}`,
              },
            ],
          };
        })
      );

      setRouteMetricsByVehicle((prev) => {
        if (!prev[vehicleNo]) return prev;
        const next = { ...prev };
        delete next[vehicleNo];
        return next;
      });

      setNagawaraActive(false);
      setSelectedVehicleNo(vehicleNo);
      setToastMessage(`Trip dispatched: ${vehicleNo} (${cleanOrigin} → ${cleanDest})`);
      setTimeout(() => setToastMessage(null), 4000);
    };

    const handleLogRefill = (vehicleNo, amount, isFullTank, rate = 89.0, note = 'Highway Fuel Station') => {
      const targetVeh = fleet.find((v) => v.vehicleNo === vehicleNo);
      const actualAdded = targetVeh
        ? isFullTank
          ? Math.max(0, +(70.0 - targetVeh.fuel).toFixed(1))
          : Math.min(+(70.0 - targetVeh.fuel).toFixed(1), +Number(amount).toFixed(1))
        : +Number(amount).toFixed(1);

      setFleet((prev) =>
        prev.map((v) => {
          if (v.vehicleNo !== vehicleNo) return v;
          const nextFuel = isFullTank ? 70.0 : Math.min(70.0, +(v.fuel + amount).toFixed(1));
          return {
            ...v,
            fuel: nextFuel,
            fuelLabel: `${nextFuel.toFixed(1)} L`,
          };
        })
      );

      if (targetVeh && actualAdded > 0) {
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const cost = Math.round(actualAdded * rate);
        setRefillLogs((prev) => [
          {
            id: `refill-${Date.now()}`,
            timestamp,
            vehicleNo,
            driver: targetVeh.driver,
            liters: actualAdded.toFixed(1),
            rate: rate.toFixed(2),
            cost,
            note,
          },
          ...prev,
        ]);
        setToastMessage(`Logged +${actualAdded.toFixed(1)} L refill for ${vehicleNo} (₹${cost.toLocaleString('en-IN')})`);
        setTimeout(() => setToastMessage(null), 4000);
      }
    };

    const handleMarkServiced = (vehicleNo) => {
      setFleet((prev) =>
        prev.map((v) => {
          if (v.vehicleNo !== vehicleNo) return v;
          const newLastOdo = Math.round(v.currentOdo);
          return {
            ...v,
            lastServiceDate: '04 Dec 2026',
            lastServiceOdo: newLastOdo,
            nextDueOdo: newLastOdo + 10000,
            remainingKm: 10000,
            serviceStatus: 'Healthy',
          };
        })
      );
    };

    const handleAlertClick = (alert) => {
      setCinematicFocus(false);
      setNagawaraActive(false);
      setHighlightedVehicleNo(alert.vehicleNo);
      setSelectedVehicleNo(alert.vehicleNo);
      setActiveTab(alert.tab);
      setNotifOpen(false);
    };

    const handleOpenEmergencyModal = (vehicleNo) => {
      setEmergencyVehicleNo(vehicleNo || selectedVehicleNo);
      setEmergencyModalOpen(true);
    };

    const handleDispatchEmergencyAlert = (e) => {
      e.preventDefault();
      const targetVeh = fleet.find((v) => v.vehicleNo === emergencyVehicleNo) || fleet[0];
      const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const noteText = emergencyNote.trim() ? ` — ${emergencyNote.trim()}` : '';
      const newAlert = {
        id: `sos-${Date.now()}`,
        type: `SOS: ${emergencyIncidentType}`,
        tab: emergencyIncidentType === 'JioTag Offline' ? 'Devices' : emergencyIncidentType === 'Fuel / Theft Alert' ? 'Diesel Dashboard' : 'Dashboard',
        vehicleNo: targetVeh.vehicleNo,
        message: `[${timestamp}] ${targetVeh.vehicleNo} (${targetVeh.driver}) → Routed to ${emergencyRouteTarget}${noteText}`,
        tone: 'rose',
      };
      setEmergencyAlerts((prev) => [newAlert, ...prev]);
      setEmergencyNote('');
      setEmergencyModalOpen(false);
      setToastMessage(`Alert dispatched to ${emergencyRouteTarget}`);
      setTimeout(() => setToastMessage(null), 4000);
    };

    const handleResetDemo = () => {
      setIsSimulating(false);
      setCinematicFocus(false);
      setNagawaraActive(false);
      setNagawaraProgress(NAGAWARA_CORRIDOR.defaultProgress);
      setFleet(FLEET_DATA);
      setEmergencyAlerts([]);
      setRefillLogs([]);
      setVehicleDocs(buildDefaultVehicleDocs());
      setSelectedVehicleNo(FLEET_DATA[0].vehicleNo);
      setHighlightedVehicleNo(null);
      setGlobalSearch('');
      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem('pr_premier_roadways_emergency_alerts');
        localStorage.removeItem('pr_premier_roadways_refill_log');
        localStorage.removeItem(DOCS_STORAGE_KEY);
      } catch (e) {
        // Ignore
      }
      setToastMessage('Demo fleet state restored to defaults');
      setTimeout(() => setToastMessage(null), 3000);
    };

    const handleSaveDocument = (vehicleNo, docRecord) => {
      setVehicleDocs((prev) => ({
        ...prev,
        [vehicleNo]: [docRecord, ...(prev[vehicleNo] || [])],
      }));
      setToastMessage(`Saved ${docRecord.docType} for ${vehicleNo}`);
      setTimeout(() => setToastMessage(null), 3500);
    };

    const handleDeleteDocument = (vehicleNo, docId) => {
      setVehicleDocs((prev) => ({
        ...prev,
        [vehicleNo]: (prev[vehicleNo] || []).filter((d) => d.id !== docId),
      }));
      setToastMessage(`Removed document from ${vehicleNo}`);
      setTimeout(() => setToastMessage(null), 3000);
    };

    return (
      <div className="min-h-screen bg-[#0a0a0c] text-slate-100 flex relative">
        {/* Subtle Monochrome Background Textures & Ambient Artwork */}
        <div className="canvas-ambient-glow" aria-hidden="true" />
        <div className="canvas-geo-grid" aria-hidden="true" />
        <div className="canvas-grain-noise" aria-hidden="true" />

        {/* Mobile Sidebar Backdrop */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-30 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Slim Vertical Icon Rail Sidebar (w-16 on desktop) */}
        <aside
          onClick={() => cinematicFocus && setCinematicFocus(false)}
          className={`sidebar-shell fixed lg:sticky top-0 left-0 z-40 h-screen w-16 bg-[#0e0e11] border-r border-[#242429] py-4 ${mobileMenuOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 lg:translate-x-0 lg:opacity-100'
            } ${cinematicFocus ? 'cursor-pointer' : ''}`}
          title={cinematicFocus ? 'Click to exit Cinematic Focus' : undefined}
        >
          <div className={`sidebar-inner w-full h-full flex flex-col items-center justify-between cinematic-target ${cinematicFocus ? 'cinematic-blurred' : ''}`}>
            <div className="flex flex-col items-center gap-5 w-full">
              {/* Company Logo Emblem */}
              <button
                type="button"
                onClick={() => setActiveTab('Dashboard')}
                className="transition-transform duration-200 ease-out hover:scale-105 active:scale-[0.98] cursor-pointer"
                title="[PR] Premier Roadways"
              >
                <img src="./logo.png" alt="Premier Roadways" className="w-11 h-11 rounded-xl object-cover border border-amber-400/30 shadow-lg" />
              </button>

              {/* Circular Icon Nav */}
              <nav className="sidebar-nav flex flex-col items-center gap-2.5 w-full px-2">
                {NAV_ITEMS.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <div key={item.id} className="relative group flex items-center justify-center w-full">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        aria-label={item.label}
                        className={`sidebar-nav-btn w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${isActive
                          ? 'is-active bg-white text-[#0a0a0c]'
                          : 'bg-[#141417] text-slate-400 border border-[#242429] hover:text-white hover:border-[#fef08a]/60'
                          }`}
                      >
                        <Icon name={item.icon} className="w-4 h-4" />
                      </button>
                      {/* Fine-lined gold arrow pointer beside active / hovered icon */}
                      <svg
                        viewBox="0 0 12 12"
                        fill="none"
                        aria-hidden="true"
                        className={`pointer-events-none absolute -right-1 w-2.5 h-2.5 text-[#f59e0b] transition-all duration-300 ${isActive
                          ? 'opacity-100 translate-x-0 drop-shadow-[0_0_6px_rgba(245,158,11,0.75)]'
                          : 'opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0'
                          }`}
                      >
                        <path
                          d="M2 2.25L8.25 6L2 9.75"
                          stroke="currentColor"
                          strokeWidth="1.35"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M1.5 6H7.75"
                          stroke="currentColor"
                          strokeWidth="1.1"
                          strokeLinecap="round"
                        />
                      </svg>
                      {/* Hover Tooltip */}
                      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-14 px-2.5 py-1 rounded-lg bg-[#141417] border border-[#242429] text-[11px] font-mono font-semibold text-white whitespace-nowrap shadow-xl z-50">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Rail Controls: Reset Demo + Admin Initials */}
            <div className="flex flex-col items-center gap-3">
              <div className="relative group flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="w-9 h-9 rounded-full bg-[#141417] hover:bg-[#ef4444]/20 border border-[#242429] hover:border-[#ef4444]/50 text-slate-400 hover:text-[#ef4444] flex items-center justify-center transition-all cursor-pointer"
                  aria-label="Reset Demo Data"
                >
                  <Icon name="reset" className="w-4 h-4" />
                </button>
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-12 px-2.5 py-1 rounded-lg bg-[#141417] border border-[#242429] text-[11px] font-mono text-white whitespace-nowrap shadow-xl z-50">
                  Reset Demo Data
                </span>
              </div>

              <div
                className="w-9 h-9 rounded-full bg-[#242429] border border-white/15 flex items-center justify-center font-bold text-[11px] text-[#eaf5a0]"
                title="Pavan Kalyan Y — ADMIN TERMINAL"
              >
                PK
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 relative z-10">
          {/* Top Pill Telemetry Strip & Command Header */}
          <header
            onClick={() => cinematicFocus && setCinematicFocus(false)}
            className={`sticky top-0 z-20 bg-[#0a0a0c]/90 backdrop-blur-xl border-b border-[#242429] px-4 sm:px-6 py-3 ${cinematicFocus ? 'cursor-pointer' : ''}`}
            title={cinematicFocus ? 'Click to exit Cinematic Focus' : undefined}
          >
            <div className={`w-full flex flex-wrap items-center justify-between gap-3 cinematic-target ${cinematicFocus ? 'cinematic-blurred' : ''}`}>
              {/* Left: Mobile Menu + Brand + Status Pill Strip */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden p-2 rounded-xl bg-[#141417] border border-[#242429] text-slate-300 hover:text-white"
                  aria-label="Open menu"
                >
                  <Icon name="menu" className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2 pr-2">
                  <img src="./logo.png" alt="Premier Roadways" className="w-8 h-8 rounded-lg object-cover border border-amber-400/30 shadow-md" />
                  <span className="font-mono text-sm font-extrabold text-[#eaf5a0]">[PR]</span>
                  <span className="text-sm font-bold tracking-tight text-white">PREMIER ROADWAYS</span>
                </div>

                {/* Top Horizontal Status Pill Strip */}
                <div className="hidden xl:flex items-center gap-1.5 tabular-nums">
                  <span className="px-2.5 py-1 rounded-full bg-[#141417] border border-[#242429] text-[11px] font-mono text-slate-300">
                    Active: <strong className="text-[#22c55e]">11/11</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#141417] border border-[#242429] text-[11px] font-mono text-slate-300">
                    Drivers: <strong className="text-white">21</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#141417] border border-[#242429] text-[11px] font-mono text-slate-300">
                    Avg Fuel: <strong className="text-[#eaf5a0]">{avgFuelPct}%</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#141417] border border-[#242429] text-[11px] font-mono text-slate-300">
                    On-Time: <strong className="text-[#22c55e]">94.2%</strong>
                  </span>
                </div>
              </div>

              {/* Right: Search Bar + Simulate Live + Emergency + Bell + Profile Pill */}
              <div className="flex flex-wrap items-center gap-2 relative">
                {/* Global Search Bar */}
                <div className="relative hidden md:block">
                  <Icon name="search" className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={globalSearch}
                    onChange={(e) => setGlobalSearch(e.target.value)}
                    placeholder="Search vehicles, drivers, stores..."
                    className="w-56 bg-[#141417] border border-[#242429] rounded-xl pl-8 pr-8 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#eaf5a0] transition-colors"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 px-1 py-0.5 rounded bg-[#242429] text-[9px] font-mono text-slate-400">
                    ⌘K
                  </span>
                </div>

                {/* Live Simulation Toggle */}
                <button
                  type="button"
                  onClick={() => setIsSimulating((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold transition-all duration-200 cursor-pointer ${isSimulating
                    ? 'bg-[#f59e0b] text-[#0a0a0c] shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                    : 'bg-[#eaf5a0] hover:bg-white text-[#0a0a0c] shadow-[0_0_18px_rgba(234,245,160,0.22)]'
                    }`}
                >
                  <span>{isSimulating ? '⏸ Pause Live' : '▶ Simulate Live'}</span>
                </button>

                {/* Light / Dark Theme Toggle */}
                <button
                  type="button"
                  onClick={handleToggleTheme}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#141417] hover:bg-[#242429] border border-[#242429] text-xs font-mono font-bold text-slate-200 transition-all duration-200 cursor-pointer"
                  title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
                  aria-label="Toggle Light or Dark Mode"
                >
                  <span>{theme === 'light' ? '🌙 Dark' : '☀️ Light'}</span>
                </button>

                {/* Drag Mode Toggle (OFF by default) */}
                <button
                  type="button"
                  onClick={handleToggleDragMode}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-mono font-bold transition-all duration-200 cursor-pointer ${dragMode
                    ? 'bg-[#fbbf24] text-[#0a0a0c] border-[#fef08a] shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                    : 'bg-[#141417] hover:bg-[#242429] border-[#242429] text-slate-200'
                    }`}
                  title="Toggle Drag Mode to reorder dashboard cards & sections"
                  aria-pressed={dragMode}
                >
                  <span>{dragMode ? '✓ Drag Mode: ON' : '⋮⋮ Drag Mode'}</span>
                </button>

                {/* Reset Layout (Shown when Drag Mode is ON) */}
                {dragMode && (
                  <button
                    type="button"
                    onClick={handleResetLayout}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#141417] hover:bg-[#ef4444]/15 border border-[#242429] hover:border-[#ef4444]/50 text-xs font-mono font-bold text-slate-200 hover:text-[#ef4444] transition-all duration-200 cursor-pointer"
                    title="Restore default dashboard section order"
                  >
                    <span>↺ Reset Layout</span>
                  </button>
                )}

                {/* Emergency Button */}
                <button
                  type="button"
                  onClick={() => handleOpenEmergencyModal(selectedVehicle.vehicleNo)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ef4444]/15 hover:bg-[#ef4444]/25 border border-[#ef4444]/50 text-[#ef4444] text-xs font-mono font-bold animate-pulse transition-all cursor-pointer"
                  title="Emergency Command & Dual Captain Escalation"
                >
                  <span>🚨 Emergency</span>
                </button>

                {/* Notification Bell */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    className="relative w-9 h-9 rounded-full bg-[#141417] hover:bg-[#242429] border border-[#242429] text-slate-200 flex items-center justify-center transition-all cursor-pointer"
                    title="Fleet Notification Center"
                  >
                    <Icon name="bell" className={`w-4 h-4 ${alerts.length > 0 ? 'text-[#f59e0b]' : 'text-slate-300'}`} />
                    {alerts.length > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#ef4444] text-white text-[9px] font-mono font-bold flex items-center justify-center">
                        {alerts.length}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-card rounded-2xl border border-[#242429] shadow-2xl z-50 overflow-hidden animate-scale-in">
                      <div className="px-4 py-3 border-b border-[#242429] flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-white">
                          Notification Center ({alerts.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-[#242429]">
                        {alerts.length === 0 ? (
                          <div className="p-4 text-xs text-[#22c55e] font-mono text-center">
                            All 11 units nominal — zero active alerts.
                          </div>
                        ) : (
                          alerts.map((al) => (
                            <button
                              key={al.id}
                              type="button"
                              onClick={() => handleAlertClick(al)}
                              className="w-full text-left px-4 py-3 hover:bg-white/[0.03] transition-colors flex items-start gap-3 cursor-pointer"
                            >
                              <span
                                className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${al.tone === 'rose' ? 'bg-[#ef4444]' : 'bg-[#f59e0b]'
                                  }`}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`text-[10px] font-mono font-bold uppercase ${al.tone === 'rose' ? 'text-[#ef4444]' : 'text-[#f59e0b]'}`}>
                                    {al.type}
                                  </span>
                                  <span className="text-[10px] font-mono text-[#eaf5a0]">Open {al.tab} →</span>
                                </div>
                                <p className="text-xs text-slate-200 mt-0.5">{al.message}</p>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Pavan Kalyan Y Admin Profile Pill */}
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#141417] border border-[#242429]">
                  <div className="w-7 h-7 rounded-full bg-[#eaf5a0] text-[#0a0a0c] font-extrabold text-[11px] flex items-center justify-center">
                    PK
                  </div>
                  <div className="hidden sm:block leading-tight pr-1">
                    <p className="text-[11px] font-bold text-white">Pavan Kalyan Y</p>
                    <p className="text-[9px] font-mono text-slate-400">ADMIN TERMINAL</p>
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* Active Module Body (keyed for instant glossy 60fps transitions) */}
          <main key={activeTab} className="flex-1 p-4 sm:p-6 max-w-[1620px] w-full mx-auto animate-tab-enter animate-section-gloss">
            {activeTab === 'Dashboard' && (
              <MainDashboard
                fleet={fleet}
                selectedVehicle={selectedVehicle}
                onSelectVehicle={handleSelectVehicle}
                routeMetricsByVehicle={routeMetricsByVehicle}
                onRouteMetricsUpdate={handleRouteMetricsUpdate}
                onReportIssue={handleOpenEmergencyModal}
                isSimulating={isSimulating}
                globalSearch={globalSearch}
                nagawaraActive={nagawaraActive}
                nagawaraTrigger={nagawaraTrigger}
                nagawaraProgress={nagawaraProgress}
                onTriggerNagawara={handleTriggerNagawara}
                cinematicFocus={cinematicFocus}
                onToggleCinematic={handleToggleCinematic}
                appTheme={theme}
                dragMode={dragMode}
                sectionOrder={layoutOrder.Dashboard}
                onMoveSection={handleMoveSection}
                onMoveSectionByOffset={handleMoveSectionByOffset}
                layoutVersion={layoutVersion}
              />
            )}
            {activeTab === 'Trips' && (
              <TripsDashboard
                fleet={fleet}
                selectedVehicle={selectedVehicle}
                onSelectVehicle={handleSelectVehicle}
                routeMetricsByVehicle={routeMetricsByVehicle}
                onRouteMetricsUpdate={handleRouteMetricsUpdate}
                onReportIssue={handleOpenEmergencyModal}
                nagawaraActive={nagawaraActive}
                nagawaraTrigger={nagawaraTrigger}
                nagawaraProgress={nagawaraProgress}
                onTriggerNagawara={handleTriggerNagawara}
                cinematicFocus={cinematicFocus}
                onToggleCinematic={handleToggleCinematic}
                onCreateTrip={handleCreateTrip}
                appTheme={theme}
                dragMode={dragMode}
                sectionOrder={layoutOrder.Trips}
                onMoveSection={handleMoveSection}
                onMoveSectionByOffset={handleMoveSectionByOffset}
                layoutVersion={layoutVersion}
              />
            )}
            {activeTab === 'Devices' && (
              <DevicesDashboard fleet={fleet} highlightedVehicleNo={highlightedVehicleNo} />
            )}
            {activeTab === 'Drivers' && (
              <DriversDashboard
                fleet={fleet}
                onInspectVehicle={handleInspectVehicle}
                dragMode={dragMode}
                sectionOrder={layoutOrder.Drivers}
                onMoveSection={handleMoveSection}
                onMoveSectionByOffset={handleMoveSectionByOffset}
              />
            )}
            {activeTab === 'Diesel Dashboard' && (
              <DieselDashboard
                fleet={fleet}
                onLogRefill={handleLogRefill}
                refillLogs={refillLogs}
                highlightedVehicleNo={highlightedVehicleNo}
                dragMode={dragMode}
                sectionOrder={layoutOrder['Diesel Dashboard']}
                onMoveSection={handleMoveSection}
                onMoveSectionByOffset={handleMoveSectionByOffset}
              />
            )}
            {activeTab === 'Maintenance' && (
              <MaintenanceDashboard
                fleet={fleet}
                onMarkServiced={handleMarkServiced}
                highlightedVehicleNo={highlightedVehicleNo}
                dragMode={dragMode}
                sectionOrder={layoutOrder.Maintenance}
                onMoveSection={handleMoveSection}
                onMoveSectionByOffset={handleMoveSectionByOffset}
              />
            )}
            {activeTab === 'Documents' && (
              <DocumentsDashboard
                fleet={fleet}
                selectedVehicle={selectedVehicle}
                onSelectVehicle={handleSelectVehicle}
                vehicleDocs={vehicleDocs}
                onSaveDocument={handleSaveDocument}
                onDeleteDocument={handleDeleteDocument}
                globalSearch={globalSearch}
                dragMode={dragMode}
                sectionOrder={layoutOrder.Documents}
                onMoveSection={handleMoveSection}
                onMoveSectionByOffset={handleMoveSectionByOffset}
              />
            )}
          </main>
        </div>

        {/* Emergency Command & Escalation Modal (Dual Shift Captains) */}
        {emergencyModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-backdrop-fade">
            <div className="glass-card rounded-2xl p-6 w-full max-w-xl border border-[#ef4444]/40 shadow-[0_25px_70px_rgba(0,0,0,0.9)] relative max-h-[92vh] overflow-y-auto animate-modal-pop">
              <button
                type="button"
                onClick={() => setEmergencyModalOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-[#0a0a0c] hover:bg-[#ef4444]/20 border border-[#242429] text-slate-300 hover:text-white flex items-center justify-center font-bold cursor-pointer"
                aria-label="Close Emergency Modal"
              >
                ×
              </button>

              <div className="flex items-center gap-3 mb-4">
                <img src="./logo.png" alt="Premier Roadways" className="w-8 h-8 rounded-lg object-cover border border-amber-400/30 shadow-md" />
                <span className="text-xl">🚨</span>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                    Emergency Command &amp; Escalation Terminal
                  </h2>
                  <p className="text-[11px] font-mono text-[#ef4444] uppercase tracking-wider">
                    [PR] PREMIER ROADWAYS • 24/7 INCIDENT RESPONSE
                  </p>
                </div>
              </div>

              {/* Dual Captain Hotline: Shift-A (Shashank K) & Shift-B (Mohammed Salik) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {SHIFT_CAPTAINS.map((cap) => {
                  const isShiftA = cap.captainShift === 'SHIFT-A';
                  return (
                    <div
                      key={cap.vehicleNo}
                      className={`rounded-xl p-3.5 bg-[#0e0e11] border ${isShiftA ? 'border-[#f59e0b]/50' : 'border-cyan-400/50'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-xs ${isShiftA
                              ? 'bg-[#f59e0b]/20 text-amber-200 ring-2 ring-[#f59e0b]/60'
                              : 'bg-cyan-500/20 text-cyan-200 ring-2 ring-cyan-400/60'
                              }`}
                          >
                            {cap.initials}
                          </div>
                          <div>
                            <span className="text-sm font-bold text-white block">{cap.name}</span>
                            <span className="text-[11px] font-mono text-slate-400">{cap.vehicleNo}</span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${isShiftA
                            ? 'bg-[#f59e0b]/20 border-[#f59e0b]/50 text-[#f59e0b]'
                            : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                            }`}
                        >
                          ★ {cap.role}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-300 mb-2.5">
                        {cap.phone} • <span className={isShiftA ? 'text-[#f59e0b]' : 'text-cyan-300'}>{cap.shiftHours}</span>
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={toTelHref(cap.phone)}
                          className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#22c55e]/20 hover:bg-[#22c55e]/30 border border-[#22c55e]/50 text-[11px] font-mono font-bold text-[#22c55e] transition-all"
                        >
                          📞 Call
                        </a>
                        <a
                          href={toWaHref(
                            cap.phone,
                            `URGENT [PR Premier Roadways] ${cap.role} ${cap.name} (${cap.vehicleNo}) — Fleet Alert...`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#eaf5a0]/15 hover:bg-[#eaf5a0]/25 border border-[#eaf5a0]/45 text-[11px] font-mono font-bold text-[#eaf5a0] transition-all"
                        >
                          💬 WhatsApp
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* National Emergency Quick-Dial Strip */}
              <div className="grid grid-cols-3 gap-2 mb-5">
                <a
                  href="tel:1033"
                  className="p-2.5 rounded-xl bg-[#0e0e11] hover:bg-[#ef4444]/15 border border-[#242429] hover:border-[#ef4444]/50 text-center transition-all"
                >
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">Highway Helpline</span>
                  <span className="text-sm font-mono font-extrabold text-[#f59e0b]">📞 1033</span>
                </a>
                <a
                  href="tel:112"
                  className="p-2.5 rounded-xl bg-[#0e0e11] hover:bg-[#ef4444]/15 border border-[#242429] hover:border-[#ef4444]/50 text-center transition-all"
                >
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">Police / SOS</span>
                  <span className="text-sm font-mono font-extrabold text-[#ef4444]">📞 112</span>
                </a>
                <a
                  href="tel:108"
                  className="p-2.5 rounded-xl bg-[#0e0e11] hover:bg-[#ef4444]/15 border border-[#242429] hover:border-[#ef4444]/50 text-center transition-all"
                >
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">Ambulance</span>
                  <span className="text-sm font-mono font-extrabold text-[#22c55e]">📞 108</span>
                </a>
              </div>

              {/* Quick Incident / SOS Dispatch Form */}
              <form onSubmit={handleDispatchEmergencyAlert} className="space-y-3.5 pt-3 border-t border-[#242429]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Quick Incident / SOS Dispatch Form
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 mb-1">Select Vehicle</label>
                    <select
                      value={emergencyVehicleNo}
                      onChange={(e) => setEmergencyVehicleNo(e.target.value)}
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#ef4444]"
                    >
                      {fleet.map((v) => (
                        <option key={v.vehicleNo} value={v.vehicleNo}>
                          {v.vehicleNo} — {v.driver}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 mb-1">Incident Type</label>
                    <select
                      value={emergencyIncidentType}
                      onChange={(e) => setEmergencyIncidentType(e.target.value)}
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#ef4444]"
                    >
                      {['Breakdown', 'Accident / SOS', 'Fuel / Theft Alert', 'Route Delay', 'JioTag Offline'].map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 mb-1">Route Alert To</label>
                    <select
                      value={emergencyRouteTarget}
                      onChange={(e) => setEmergencyRouteTarget(e.target.value)}
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#ef4444]"
                    >
                      <option value="Shift-A Captain (Shashank K)">Shift-A Captain (Shashank K)</option>
                      <option value="Shift-B Captain (Mohammed Salik)">Shift-B Captain (Mohammed Salik)</option>
                      <option value="Both Captains (Shashank K & Mohammed Salik)">Both Captains</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 mb-1">Short Note</label>
                  <input
                    type="text"
                    value={emergencyNote}
                    onChange={(e) => setEmergencyNote(e.target.value)}
                    placeholder="e.g., Tyre puncture near Budigere Cross, assistance requested..."
                    className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#ef4444]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-[#ef4444] hover:bg-rose-500 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  🚨 Dispatch Alert to Captain
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Confirmation Toast */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-[60] glass-card rounded-xl px-4 py-3 border border-[#22c55e]/50 shadow-[0_0_24px_rgba(34,197,94,0.3)] flex items-center gap-2.5 animate-scale-in">
            <span className="w-2 h-2 rounded-full bg-[#22c55e] animate-ping" />
            <span className="text-xs font-mono font-bold text-[#22c55e]">{toastMessage}</span>
          </div>
        )}
      </div>
    );
  };

  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(<App />);
})();
