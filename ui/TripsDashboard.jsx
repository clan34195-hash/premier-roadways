// =========================================================================
// [PR] PREMIER ROADWAYS — Trips, Route Tracker & Add Trip Dispatch Modal
// =========================================================================
(() => {
  window.PR = window.PR || {};
  window.PR.UI = window.PR.UI || {};
  const { useState } = React;
  const { NAGAWARA_CORRIDOR, BENGALURU_HUBS } = window.PR.DataStore;
  const { getVehicleDistanceMetrics, getEtaBadgeClass, findMatchingHub, estimateRoadKm } = window.PR.Utils;
  const { CaptainBadge, FleetLeafletMap, DraggableSection } = window.PR.UI;

  // MODULE 2: TRIPS (TripsDashboard) with Floating Telemetry Map
  // =========================================================================
  const TripsDashboard = ({
    fleet,
    selectedVehicle,
    onSelectVehicle,
    routeMetricsByVehicle,
    onRouteMetricsUpdate,
    onReportIssue,
    nagawaraActive,
    nagawaraTrigger,
    nagawaraProgress,
    onTriggerNagawara,
    cinematicFocus,
    onToggleCinematic,
    onCreateTrip,
    appTheme = 'dark',
    dragMode = false,
    sectionOrder = ['trips-header', 'trips-kpis', 'trips-map', 'trips-progress', 'trips-checkpoints'],
    onMoveSection,
    onMoveSectionByOffset,
    layoutVersion = 0,
  }) => {
    const [tripsMapExpanded, setTripsMapExpanded] = useState(false);
    const [addTripOpen, setAddTripOpen] = useState(false);
    const [tripVehicleNo, setTripVehicleNo] = useState(selectedVehicle.vehicleNo);
    const [originPreset, setOriginPreset] = useState(BENGALURU_HUBS[0].label);
    const [originName, setOriginName] = useState(BENGALURU_HUBS[0].label);
    const [originLatInput, setOriginLatInput] = useState(String(BENGALURU_HUBS[0].coords[0]));
    const [originLngInput, setOriginLngInput] = useState(String(BENGALURU_HUBS[0].coords[1]));
    const [destPreset, setDestPreset] = useState(BENGALURU_HUBS[10].label);
    const [destName, setDestName] = useState(BENGALURU_HUBS[10].label);
    const [destLatInput, setDestLatInput] = useState(String(BENGALURU_HUBS[10].coords[0]));
    const [destLngInput, setDestLngInput] = useState(String(BENGALURU_HUBS[10].coords[1]));
    const [tripStoreId, setTripStoreId] = useState(selectedVehicle.storeId || '');
    const [tripEta, setTripEta] = useState('~25 min');
    const [etaManuallyEdited, setEtaManuallyEdited] = useState(false);
    const [tripNote, setTripNote] = useState('');
    const [tripFormError, setTripFormError] = useState('');

    const computeAutoEtaLabel = (oLat, oLng, dLat, dLng, vObj) => {
      if (![oLat, oLng, dLat, dLng].every((n) => Number.isFinite(n))) return '~30 min';
      const km = estimateRoadKm([oLat, oLng], [dLat, dLng]);
      const mins = Math.max(12, Math.round((km / (vObj?.avgSpeed || 42)) * 60));
      return `+${mins} min (On Time)`;
    };

    const openAddTripModal = () => {
      const targetVeh = fleet.find((v) => v.vehicleNo === selectedVehicle.vehicleNo) || selectedVehicle;
      const matchedOrigin = findMatchingHub(targetVeh.origin);
      const startOriginName = matchedOrigin ? matchedOrigin.label : targetVeh.origin || BENGALURU_HUBS[0].label;
      const startOriginCoords = matchedOrigin
        ? matchedOrigin.coords
        : Array.isArray(targetVeh.originLatLng)
          ? targetVeh.originLatLng
          : BENGALURU_HUBS[0].coords;

      const defaultDest =
        BENGALURU_HUBS.find((h) => h.label !== startOriginName && h.label.includes('Whitefield')) ||
        BENGALURU_HUBS.find((h) => h.label !== startOriginName) ||
        BENGALURU_HUBS[9];

      setTripVehicleNo(targetVeh.vehicleNo);
      setOriginPreset(matchedOrigin ? matchedOrigin.label : '__CUSTOM__');
      setOriginName(startOriginName);
      setOriginLatInput(String(startOriginCoords[0]));
      setOriginLngInput(String(startOriginCoords[1]));

      setDestPreset(defaultDest.label);
      setDestName(defaultDest.label);
      setDestLatInput(String(defaultDest.coords[0]));
      setDestLngInput(String(defaultDest.coords[1]));

      setTripStoreId(targetVeh.storeId || '');
      setEtaManuallyEdited(false);
      setTripEta(
        computeAutoEtaLabel(
          startOriginCoords[0],
          startOriginCoords[1],
          defaultDest.coords[0],
          defaultDest.coords[1],
          targetVeh
        )
      );
      setTripNote('');
      setTripFormError('');
      setAddTripOpen(true);
    };

    const handleModalVehicleChange = (newVNo) => {
      setTripVehicleNo(newVNo);
      const found = fleet.find((v) => v.vehicleNo === newVNo);
      if (found) {
        setTripStoreId(found.storeId || '');
        if (!etaManuallyEdited) {
          setTripEta(
            computeAutoEtaLabel(
              parseFloat(originLatInput),
              parseFloat(originLngInput),
              parseFloat(destLatInput),
              parseFloat(destLngInput),
              found
            )
          );
        }
      }
    };

    const applyOriginPreset = (presetValue) => {
      setOriginPreset(presetValue);
      if (presetValue === '__CUSTOM__') return;
      const found = BENGALURU_HUBS.find((h) => h.label === presetValue);
      if (found) {
        setOriginName(found.label);
        setOriginLatInput(String(found.coords[0]));
        setOriginLngInput(String(found.coords[1]));
        setTripFormError('');
        if (!etaManuallyEdited) {
          const vObj = fleet.find((v) => v.vehicleNo === tripVehicleNo);
          setTripEta(
            computeAutoEtaLabel(
              found.coords[0],
              found.coords[1],
              parseFloat(destLatInput),
              parseFloat(destLngInput),
              vObj
            )
          );
        }
      }
    };

    const applyDestPreset = (presetValue) => {
      setDestPreset(presetValue);
      if (presetValue === '__CUSTOM__') return;
      const found = BENGALURU_HUBS.find((h) => h.label === presetValue);
      if (found) {
        setDestName(found.label);
        setDestLatInput(String(found.coords[0]));
        setDestLngInput(String(found.coords[1]));
        setTripFormError('');
        if (!etaManuallyEdited) {
          const vObj = fleet.find((v) => v.vehicleNo === tripVehicleNo);
          setTripEta(
            computeAutoEtaLabel(
              parseFloat(originLatInput),
              parseFloat(originLngInput),
              found.coords[0],
              found.coords[1],
              vObj
            )
          );
        }
      }
    };

    const handleSwapHubs = () => {
      const prevOName = originName;
      const prevOPreset = originPreset;
      const prevOLat = originLatInput;
      const prevOLng = originLngInput;

      setOriginName(destName);
      setOriginPreset(destPreset);
      setOriginLatInput(destLatInput);
      setOriginLngInput(destLngInput);

      setDestName(prevOName);
      setDestPreset(prevOPreset);
      setDestLatInput(prevOLat);
      setDestLngInput(prevOLng);
      setTripFormError('');
    };

    const previewOriginLat = parseFloat(originLatInput);
    const previewOriginLng = parseFloat(originLngInput);
    const previewDestLat = parseFloat(destLatInput);
    const previewDestLng = parseFloat(destLngInput);
    const hasValidPreviewCoords =
      Number.isFinite(previewOriginLat) &&
      Number.isFinite(previewOriginLng) &&
      Number.isFinite(previewDestLat) &&
      Number.isFinite(previewDestLng) &&
      Math.abs(previewOriginLat) <= 90 &&
      Math.abs(previewDestLat) <= 90 &&
      Math.abs(previewOriginLng) <= 180 &&
      Math.abs(previewDestLng) <= 180;
    const previewEstKm = hasValidPreviewCoords
      ? estimateRoadKm([previewOriginLat, previewOriginLng], [previewDestLat, previewDestLng])
      : null;

    const handleDispatchSubmit = (e) => {
      e.preventDefault();
      const cleanOrigin = originName.trim();
      const cleanDest = destName.trim();
      if (!cleanOrigin || !cleanDest) {
        setTripFormError('Please enter both an Origin Hub and Destination Hub name.');
        return;
      }
      const oLat = parseFloat(originLatInput);
      const oLng = parseFloat(originLngInput);
      const dLat = parseFloat(destLatInput);
      const dLng = parseFloat(destLngInput);
      if (
        !Number.isFinite(oLat) ||
        !Number.isFinite(oLng) ||
        !Number.isFinite(dLat) ||
        !Number.isFinite(dLng) ||
        Math.abs(oLat) > 90 ||
        Math.abs(dLat) > 90 ||
        Math.abs(oLng) > 180 ||
        Math.abs(dLng) > 180
      ) {
        setTripFormError('Please enter valid Latitude (-90 to 90) and Longitude (-180 to 180) coordinates.');
        return;
      }
      if (Math.abs(oLat - dLat) < 0.001 && Math.abs(oLng - dLng) < 0.001) {
        setTripFormError('Origin and Destination coordinates are identical. Select a distinct corridor.');
        return;
      }
      if (onCreateTrip) {
        onCreateTrip({
          vehicleNo: tripVehicleNo,
          origin: cleanOrigin,
          destination: cleanDest,
          originLatLng: [oLat, oLng],
          destLatLng: [dLat, dLng],
          storeId: tripStoreId.trim(),
          targetEta: tripEta.trim() || '+30 min',
          tripNote: tripNote.trim(),
          estimatedKm: estimateRoadKm([oLat, oLng], [dLat, dLng]),
        });
      }
      setAddTripOpen(false);
    };
    const distMetrics = getVehicleDistanceMetrics(selectedVehicle, routeMetricsByVehicle);
    const nagLiveDist = routeMetricsByVehicle && routeMetricsByVehicle[NAGAWARA_CORRIDOR.id]?.totalKm;
    const nagTotal = +(Number(nagLiveDist ?? NAGAWARA_CORRIDOR.defaultDistanceKm)).toFixed(1);
    const nagCovered = +(nagTotal * (nagawaraProgress / 100)).toFixed(1);
    const nagRemaining = +(Math.max(0, nagTotal - nagCovered)).toFixed(1);

    const activeTotalKm = nagawaraActive ? nagTotal.toFixed(1) : distMetrics.totalKm;
    const activeCoveredKm = nagawaraActive ? nagCovered.toFixed(1) : distMetrics.coveredKm;
    const activeRemainingKm = nagawaraActive ? nagRemaining.toFixed(1) : distMetrics.remainingKm;
    const activeProgressPct = nagawaraActive ? nagawaraProgress : selectedVehicle.progress;

    const tripsSections = {
      'trips-header': {
        label: 'Route Selector & Trip Dispatch Bar',
        node: (
          <div
            onClick={() => cinematicFocus && onToggleCinematic && onToggleCinematic()}
            className={cinematicFocus ? 'cursor-pointer' : ''}
            title={cinematicFocus ? 'Click to exit Cinematic Focus' : undefined}
          >
            <div className={`glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cinematic-target ${cinematicFocus ? 'cinematic-blurred' : ''}`}>
              <div>
                <h2 className="text-lg font-bold text-white">Live Route &amp; Checkpoint Tracker</h2>
                <p className="text-xs text-slate-400 mt-0.5">Select a vehicle to inspect active OSRM road route, telemetry gauges, and checkpoints</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={openAddTripModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#eaf5a0] hover:bg-[#f2fa9e] text-[#0a0a0c] shadow-[0_0_16px_rgba(234,245,160,0.22)] transition-all duration-200 cursor-pointer"
                  title="Assign & Dispatch a New Route to Any Fleet Vehicle"
                >
                  <span>+ Add Trip</span>
                </button>
                <button
                  type="button"
                  onClick={onTriggerNagawara}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-mono font-bold border transition-all duration-200 cursor-pointer ${nagawaraActive
                    ? 'bg-[#fbbf24] border-[#fef08a] text-[#0a0a0c] shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                    : 'bg-[#0a0a0c] hover:bg-[#1e1e24] border-[#f59e0b]/40 text-[#fbbf24] hover:border-[#fbbf24]'
                    }`}
                  title="Fly to Nagawara Junction ORR High-Res Corridor (Zoom 15)"
                >
                  <span>📍 Nagawara</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleCinematic}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0a0a0c] hover:bg-[#242429] border border-[#242429] text-xs font-mono font-semibold text-slate-200 transition-all duration-200 cursor-pointer"
                  title="Toggle Cinematic Focus Mode (Blur Surroundings)"
                >
                  <span>🎬 Focus Mode</span>
                </button>
                <label className="text-xs font-mono uppercase text-slate-400">Vehicle:</label>
                <select
                  value={selectedVehicle.vehicleNo}
                  onChange={(e) => {
                    const found = fleet.find((v) => v.vehicleNo === e.target.value);
                    if (found) onSelectVehicle(found);
                  }}
                  className="bg-[#0a0a0c] border border-[#242429] rounded-xl px-4 py-2 text-sm font-mono font-semibold text-white focus:outline-none focus:border-[#eaf5a0] transition-colors"
                >
                  {fleet.map((v) => (
                    <option key={v.vehicleNo} value={v.vehicleNo}>
                      {v.vehicleNo} — {v.origin} → {v.destination}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ),
      },
      'trips-kpis': {
        label: 'Route Summary KPIs',
        node: (
          <div
            onClick={() => cinematicFocus && onToggleCinematic && onToggleCinematic()}
            className={cinematicFocus ? 'cursor-pointer' : ''}
            title={cinematicFocus ? 'Click to exit Cinematic Focus' : undefined}
          >
            <div className={`glass-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 tabular-nums cinematic-target ${cinematicFocus ? 'cinematic-blurred' : ''}`}>
              <div className="bg-[#0e0e11] border border-[#242429] rounded-xl p-4">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">Origin Hub</span>
                <p className="text-base font-bold text-white mt-1">
                  {nagawaraActive ? 'Hebbal Depot (ORR)' : selectedVehicle.origin}
                </p>
              </div>
              <div className="bg-[#0e0e11] border border-[#242429] rounded-xl p-4">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">Destination</span>
                <p className="text-base font-bold text-[#eaf5a0] mt-1">
                  {nagawaraActive ? 'Nagawara Jn → Segeehalli' : selectedVehicle.destination}
                </p>
              </div>
              <div className="bg-[#0e0e11] border border-[#242429] rounded-xl p-4">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">Store ID</span>
                <p className="text-base font-mono font-bold text-white mt-1">
                  {nagawaraActive ? NAGAWARA_CORRIDOR.id : selectedVehicle.storeId}
                </p>
              </div>
              <div className="bg-[#0e0e11] border border-[#242429] rounded-xl p-4">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">ETA Variance</span>
                <p className="mt-1.5">
                  <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border ${getEtaBadgeClass(selectedVehicle.eta)}`}>
                    {selectedVehicle.eta}
                  </span>
                </p>
              </div>
            </div>
          </div>
        ),
      },
      'trips-map': {
        label: 'Live Corridor Road Map',
        node: (
          <div className="glass-card rounded-2xl p-5 flex flex-col gap-2 relative z-30">
            <div
              onClick={() => cinematicFocus && onToggleCinematic && onToggleCinematic()}
              className={cinematicFocus ? 'cursor-pointer' : ''}
            >
              <div
                onClick={() => setTripsMapExpanded(true)}
                className={`flex items-center justify-between cursor-pointer group cinematic-target ${cinematicFocus ? 'cinematic-blurred' : ''}`}
                title="Click header to expand map"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 group-hover:text-[#eaf5a0] transition-colors">
                  Live Corridor Road Map — Click header or ⤢ to enlarge
                </span>
                <span className="text-[11px] font-mono text-[#eaf5a0]">OSRM Road Telemetry</span>
              </div>
            </div>
            <div
              className={`h-[460px] flex flex-col rounded-xl transition-shadow duration-300 ${cinematicFocus ? 'ring-1 ring-[#2dd4bf]/45 shadow-[0_0_50px_rgba(0,0,0,0.9)]' : ''
                }`}
            >
              <FleetLeafletMap
                vehicle={selectedVehicle}
                fleet={fleet}
                mapHeightClass="h-full"
                isExpandedExternal={tripsMapExpanded}
                onExpandedChange={setTripsMapExpanded}
                routeMetricsByVehicle={routeMetricsByVehicle}
                onRouteMetricsUpdate={onRouteMetricsUpdate}
                onReportIssue={onReportIssue}
                showFloatingCard={true}
                nagawaraActive={nagawaraActive}
                nagawaraTrigger={nagawaraTrigger}
                nagawaraProgress={nagawaraProgress}
                onTriggerNagawara={onTriggerNagawara}
                cinematicFocus={cinematicFocus}
                onToggleCinematic={onToggleCinematic}
                appTheme={appTheme}
                layoutVersion={layoutVersion}
              />
            </div>
          </div>
        ),
      },
      'trips-progress': {
        label: 'Route Progress Bar',
        node: (
          <div
            onClick={() => cinematicFocus && onToggleCinematic && onToggleCinematic()}
            className={cinematicFocus ? 'cursor-pointer' : ''}
            title={cinematicFocus ? 'Click to exit Cinematic Focus' : undefined}
          >
            <div className={`glass-card rounded-2xl p-4 cinematic-target ${cinematicFocus ? 'cinematic-blurred' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-white">
                    {nagawaraActive ? 'LIVE RADAR TRUCK' : selectedVehicle.vehicleNo}
                  </span>
                  <span className="text-xs text-slate-400">
                    • Driver: {selectedVehicle.driver}
                    <CaptainBadge driverName={selectedVehicle.driver} />
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                  <span className="text-slate-300">Total: <strong className="text-white">{activeTotalKm} km</strong></span>
                  <span className="text-slate-300">Covered: <strong className="text-[#eaf5a0]">{activeCoveredKm} km</strong></span>
                  <span className="text-slate-300">Remaining: <strong className="text-[#f59e0b]">{activeRemainingKm} km</strong></span>
                  <span className="font-bold text-[#22c55e]">{Number(activeProgressPct).toFixed(0)}% Complete</span>
                </div>
              </div>
              <div className="w-full h-3 bg-[#242429] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#eaf5a0] transition-all duration-700 ease-out"
                  style={{ width: `${activeProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        ),
      },
      'trips-checkpoints': {
        label: '3-Stage Checkpoint Log',
        node: (
          <div
            onClick={() => cinematicFocus && onToggleCinematic && onToggleCinematic()}
            className={cinematicFocus ? 'cursor-pointer' : ''}
            title={cinematicFocus ? 'Click to exit Cinematic Focus' : undefined}
          >
            <div className={`glass-card rounded-2xl p-5 cinematic-target ${cinematicFocus ? 'cinematic-blurred' : ''}`}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Timestamped Checkpoint Log (3-Stage Corridor Feed)
              </h3>
              <div className="overflow-x-auto rounded-xl border border-[#242429]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0e0e11] text-[11px] uppercase tracking-wider text-slate-400 border-b border-[#242429]">
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Checkpoint Location</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Telemetry Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#242429] text-sm">
                    {selectedVehicle.checkpoints.map((cp, idx) => (
                      <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs text-[#eaf5a0] whitespace-nowrap tabular-nums">{cp.time}</td>
                        <td className="py-3.5 px-4 font-medium text-white">{cp.place}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold ${cp.status === 'Alert' || cp.status === 'Halted'
                              ? 'bg-[#ef4444]/15 text-[#ef4444] border border-[#ef4444]/30'
                              : cp.status === 'Arriving'
                                ? 'bg-[#22c55e]/15 text-[#22c55e] border border-[#22c55e]/30'
                                : 'bg-[#eaf5a0]/15 text-[#eaf5a0] border border-[#eaf5a0]/30'
                              }`}
                          >
                            {cp.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-300 text-xs">{cp.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ),
      },
    };

    const orderedTripIds = sectionOrder.filter((id) => tripsSections[id]);

    return (
      <div className="space-y-5">
        {orderedTripIds.map((secId, idx) => (
          <DraggableSection
            key={secId}
            tabKey="Trips"
            sectionId={secId}
            label={tripsSections[secId].label}
            dragMode={dragMode}
            isFirst={idx === 0}
            isLast={idx === orderedTripIds.length - 1}
            onMoveSection={onMoveSection}
            onMoveSectionByOffset={onMoveSectionByOffset}
          >
            {tripsSections[secId].node}
          </DraggableSection>
        ))}

        {/* ADD NEW TRIP MODAL */}
        {addTripOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-backdrop-fade"
            onClick={() => setAddTripOpen(false)}
          >
            <div
              className="w-full max-w-2xl bg-[#141417] border border-[#242429] rounded-2xl p-6 shadow-2xl space-y-5 animate-modal-pop max-h-[92vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#242429] pb-4">
                <div className="flex items-center gap-3">
                  <img
                    src="./logo.png"
                    alt="Premier Roadways"
                    className="w-9 h-9 rounded-xl object-cover border border-amber-400/30 shadow-md"
                  />
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#eaf5a0]/15 text-[#eaf5a0] border border-[#eaf5a0]/35">
                      Dispatch New Corridor
                    </span>
                    <h3 className="text-lg font-extrabold text-white mt-1">
                      Assign &amp; Dispatch Fleet Trip
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Re-route any vehicle with live OSRM road geometry &amp; fresh 3-stage checkpoints
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAddTripOpen(false)}
                  className="w-8 h-8 rounded-full bg-[#0a0a0c] border border-[#242429] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                  aria-label="Close modal"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleDispatchSubmit} className="space-y-4">
                {/* Select Vehicle */}
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Select Vehicle (All 11 Units)
                  </label>
                  <select
                    value={tripVehicleNo}
                    onChange={(e) => handleModalVehicleChange(e.target.value)}
                    className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3.5 py-2.5 text-sm font-mono font-semibold text-white focus:outline-none focus:border-[#eaf5a0] transition-colors"
                  >
                    {fleet.map((v) => (
                      <option key={v.vehicleNo} value={v.vehicleNo}>
                        {v.vehicleNo} • {v.driver} ({v.driverStatus}) • {v.storeId}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Origin & Destination Hubs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative">
                  {/* Origin Hub Card */}
                  <div className="bg-[#0e0e11] border border-[#242429] rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#22c55e]">
                        Origin Hub (From)
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#22c55e]/10 text-[#22c55e] border border-[#22c55e]/25">
                        {originPreset === '__CUSTOM__' ? 'Custom GPS' : 'BLR Hub'}
                      </span>
                    </div>
                    <select
                      value={originPreset}
                      onChange={(e) => applyOriginPreset(e.target.value)}
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-[#eaf5a0]"
                    >
                      {BENGALURU_HUBS.map((h) => (
                        <option key={h.label} value={h.label}>
                          {h.label}
                        </option>
                      ))}
                      <option value="__CUSTOM__">Custom Hub (Enter Name &amp; Coords)</option>
                    </select>
                    <input
                      type="text"
                      value={originName}
                      onChange={(e) => {
                        setOriginName(e.target.value);
                        const matched = findMatchingHub(e.target.value);
                        setOriginPreset(matched ? matched.label : '__CUSTOM__');
                      }}
                      placeholder="e.g. KR Puram Hub, BLR"
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#eaf5a0]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-mono uppercase text-slate-500 mb-0.5">Origin Lat</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={originLatInput}
                          onChange={(e) => {
                            setOriginLatInput(e.target.value);
                            setOriginPreset('__CUSTOM__');
                            setTripFormError('');
                          }}
                          className="w-full bg-[#0a0a0c] border border-[#242429] rounded-lg px-2.5 py-1.5 text-[11px] font-mono tabular-nums text-slate-200 focus:outline-none focus:border-[#eaf5a0]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-mono uppercase text-slate-500 mb-0.5">Origin Lng</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={originLngInput}
                          onChange={(e) => {
                            setOriginLngInput(e.target.value);
                            setOriginPreset('__CUSTOM__');
                            setTripFormError('');
                          }}
                          className="w-full bg-[#0a0a0c] border border-[#242429] rounded-lg px-2.5 py-1.5 text-[11px] font-mono tabular-nums text-slate-200 focus:outline-none focus:border-[#eaf5a0]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Destination Hub Card */}
                  <div className="bg-[#0e0e11] border border-[#242429] rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f59e0b]">
                        Destination Hub (To)
                      </span>
                      <button
                        type="button"
                        onClick={handleSwapHubs}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#141417] hover:bg-[#242429] text-slate-300 border border-[#242429] cursor-pointer transition-colors"
                        title="Swap Origin and Destination hubs"
                      >
                        ⇄ Swap
                      </button>
                    </div>
                    <select
                      value={destPreset}
                      onChange={(e) => applyDestPreset(e.target.value)}
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-[#eaf5a0]"
                    >
                      {BENGALURU_HUBS.map((h) => (
                        <option key={h.label} value={h.label}>
                          {h.label}
                        </option>
                      ))}
                      <option value="__CUSTOM__">Custom Hub (Enter Name &amp; Coords)</option>
                    </select>
                    <input
                      type="text"
                      value={destName}
                      onChange={(e) => {
                        setDestName(e.target.value);
                        const matched = findMatchingHub(e.target.value);
                        setDestPreset(matched ? matched.label : '__CUSTOM__');
                      }}
                      placeholder="e.g. Whitefield, BLR"
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#eaf5a0]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-mono uppercase text-slate-500 mb-0.5">Dest Lat</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={destLatInput}
                          onChange={(e) => {
                            setDestLatInput(e.target.value);
                            setDestPreset('__CUSTOM__');
                            setTripFormError('');
                          }}
                          className="w-full bg-[#0a0a0c] border border-[#242429] rounded-lg px-2.5 py-1.5 text-[11px] font-mono tabular-nums text-slate-200 focus:outline-none focus:border-[#eaf5a0]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-mono uppercase text-slate-500 mb-0.5">Dest Lng</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={destLngInput}
                          onChange={(e) => {
                            setDestLngInput(e.target.value);
                            setDestPreset('__CUSTOM__');
                            setTripFormError('');
                          }}
                          className="w-full bg-[#0a0a0c] border border-[#242429] rounded-lg px-2.5 py-1.5 text-[11px] font-mono tabular-nums text-slate-200 focus:outline-none focus:border-[#eaf5a0]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Store ID, Target ETA & Trip Note */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Store ID
                    </label>
                    <input
                      type="text"
                      value={tripStoreId}
                      onChange={(e) => setTripStoreId(e.target.value)}
                      placeholder="e.g. TBJ7"
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3.5 py-2.5 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-[#eaf5a0]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Target ETA
                    </label>
                    <input
                      type="text"
                      value={tripEta}
                      onChange={(e) => {
                        setTripEta(e.target.value);
                        setEtaManuallyEdited(true);
                      }}
                      placeholder="e.g. +35 min (On Time)"
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3.5 py-2.5 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-[#eaf5a0]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Trip / Dispatch Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={tripNote}
                    onChange={(e) => setTripNote(e.target.value)}
                    placeholder="e.g. Priority express dispatch — sealed manifest synced"
                    className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#eaf5a0]"
                  />
                </div>

                {/* Corridor Preview Banner */}
                <div className="bg-[#0e0e11] border border-[#242429] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <div className="text-slate-300">
                    Route Preview:{' '}
                    <strong className="text-white">{originName || '—'}</strong>{' '}
                    <span className="text-[#eaf5a0]">→</span>{' '}
                    <strong className="text-white">{destName || '—'}</strong>
                  </div>
                  <div className="text-[#eaf5a0] tabular-nums">
                    {previewEstKm !== null ? `Est. Corridor: ~${previewEstKm} km (OSRM live on dispatch)` : 'Invalid coordinates'}
                  </div>
                </div>

                {tripFormError && (
                  <div className="p-3 rounded-xl bg-[#ef4444]/15 border border-[#ef4444]/40 text-xs text-[#fca5a5] font-medium">
                    {tripFormError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#242429]">
                  <button
                    type="button"
                    onClick={() => setAddTripOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-[#0a0a0c] hover:bg-[#242429] border border-[#242429] text-xs font-bold uppercase tracking-wider text-slate-300 cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#eaf5a0] hover:bg-[#f2fa9e] text-[#0a0a0c] text-xs font-extrabold uppercase tracking-wider shadow-[0_0_20px_rgba(234,245,160,0.28)] cursor-pointer transition-all"
                  >
                    Create &amp; Dispatch Trip
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };


  Object.assign(window.PR.UI, {
    TripsDashboard,
  });
})();
