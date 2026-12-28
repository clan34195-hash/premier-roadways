// =========================================================================
// [PR] PREMIER ROADWAYS — Operations Dashboard View
// =========================================================================
(() => {
  window.PR = window.PR || {};
  window.PR.UI = window.PR.UI || {};
  const { useState, useMemo } = React;
  const { toTelHref, toWaHref, getEtaBadgeClass, getVehicleDistanceMetrics } = window.PR.Utils;
  const { Icon, CaptainBadge, RadialSpeedGauge, LiquidFuelGauge, FleetLeafletMap, PerformanceAreaChart, DraggableSection } = window.PR.UI;

  // MODULE 1: MAIN DASHBOARD (Operations Dashboard)
  // =========================================================================
  const MainDashboard = ({
    fleet,
    selectedVehicle,
    onSelectVehicle,
    routeMetricsByVehicle,
    onRouteMetricsUpdate,
    onReportIssue,
    isSimulating,
    globalSearch,
    nagawaraActive,
    nagawaraTrigger,
    nagawaraProgress,
    onTriggerNagawara,
    cinematicFocus,
    onToggleCinematic,
    appTheme = 'dark',
    dragMode = false,
    sectionOrder = ['ops-header', 'ops-map', 'ops-bottom'],
    onMoveSection,
    onMoveSectionByOffset,
    layoutVersion = 0,
  }) => {
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'delayed' | 'alerts'
    const [showRoutes, setShowRoutes] = useState(true);
    const [showAlerts, setShowAlerts] = useState(true);
    const [mapExpanded, setMapExpanded] = useState(false);

    const counts = useMemo(() => {
      const active = fleet.filter((v) => v.speed > 0 && v.connectionStatus === 'Connected').length;
      const delayed = fleet.filter((v) => v.eta === 'Delayed' || v.speed === 0).length;
      const alerts = fleet.filter((v) => v.connectionStatus !== 'Connected' || v.fuel < 30 || v.remainingKm < 1000).length;
      return { all: fleet.length, active, delayed, alerts };
    }, [fleet]);

    const filteredFleet = useMemo(() => {
      const q = (globalSearch || '').trim().toLowerCase();
      return fleet.filter((v) => {
        if (statusFilter === 'active' && (v.speed === 0 || v.connectionStatus !== 'Connected')) return false;
        if (statusFilter === 'delayed' && v.eta !== 'Delayed' && v.speed !== 0) return false;
        if (statusFilter === 'alerts' && v.connectionStatus === 'Connected' && v.fuel >= 30 && v.remainingKm >= 1000) return false;
        if (!q) return true;
        return (
          v.vehicleNo.toLowerCase().includes(q) ||
          v.driver.toLowerCase().includes(q) ||
          v.storeId.toLowerCase().includes(q) ||
          v.jioTag.toLowerCase().includes(q) ||
          v.destination.toLowerCase().includes(q)
        );
      });
    }, [fleet, statusFilter, globalSearch]);

    const sectionMeta = {
      'ops-header': {
        label: 'Operations Header & Filters',
        node: (
          <div
            onClick={() => cinematicFocus && onToggleCinematic && onToggleCinematic()}
            className={cinematicFocus ? 'cursor-pointer' : ''}
            title={cinematicFocus ? 'Click to exit Cinematic Focus' : undefined}
          >
            <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 cinematic-target ${cinematicFocus ? 'cinematic-blurred' : ''}`}>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Operations Dashboard</h2>
                <p className="text-xs text-slate-400 mt-0.5 font-mono">
                  [PR] PREMIER ROADWAYS • Real-time Bengaluru 8FT Corridor Telemetry
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Quick Nagawara Corridor Target & Cinematic Focus Controls */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onTriggerNagawara}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold border transition-all duration-200 cursor-pointer ${nagawaraActive
                      ? 'bg-[#fbbf24] border-[#fef08a] text-[#0a0a0c] shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                      : 'bg-[#141417] hover:bg-[#1e1e24] border-[#f59e0b]/40 text-[#fbbf24] hover:border-[#fbbf24]'
                      }`}
                    title="Fly to Nagawara Junction ORR High-Res Corridor (Zoom 15)"
                  >
                    <span>📍 Nagawara</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleCinematic}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#141417] hover:bg-[#242429] border border-[#242429] text-xs font-mono font-semibold text-slate-200 transition-all duration-200 cursor-pointer"
                    title="Toggle Cinematic Focus Mode (Blur Surroundings)"
                  >
                    <span>🎬 Focus Mode</span>
                  </button>
                </div>

                {/* Filter Pills */}
                <div className="inline-flex flex-wrap items-center gap-1 bg-[#141417] border border-[#242429] rounded-full p-1">
                  {[
                    { id: 'all', label: 'All', count: counts.all },
                    { id: 'active', label: 'Active', count: counts.active },
                    { id: 'delayed', label: 'Idle/Delayed', count: counts.delayed },
                    { id: 'alerts', label: 'Alerts', count: counts.alerts },
                  ].map((f) => {
                    const isActive = statusFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setStatusFilter(f.id)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${isActive ? 'bg-[#242429] text-white' : 'text-slate-400 hover:text-white'
                          }`}
                      >
                        <span>{f.label}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${isActive ? 'bg-white text-[#0a0a0c]' : 'bg-[#0a0a0c] text-slate-400'
                            }`}
                        >
                          {f.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Show Routes & Show Alerts Switch Toggles */}
                <div className="flex items-center gap-3 bg-[#141417] border border-[#242429] rounded-full px-3.5 py-1.5">
                  <button
                    type="button"
                    onClick={() => setShowRoutes((prev) => !prev)}
                    className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer"
                  >
                    <span>Show routes</span>
                    <span
                      className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${showRoutes ? 'bg-[#22c55e] justify-end' : 'bg-[#242429] justify-start'
                        }`}
                    >
                      <span className="w-3 h-3 rounded-full bg-white shadow" />
                    </span>
                  </button>
                  <div className="w-px h-3.5 bg-[#242429]" />
                  <button
                    type="button"
                    onClick={() => setShowAlerts((prev) => !prev)}
                    className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer"
                  >
                    <span>Show alerts</span>
                    <span
                      className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${showAlerts ? 'bg-[#22c55e] justify-end' : 'bg-[#242429] justify-start'
                        }`}
                    >
                      <span className="w-3 h-3 rounded-full bg-white shadow" />
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ),
      },
      'ops-map': {
        label: 'Live Fleet Map & Telemetry Overlay',
        node: (
          <div className="space-y-4">
            {/* Hero Map Canvas with Floating Telemetry Card & Compass (Razor-sharp in Cinematic Focus) */}
            <div
              className={`glass-card rounded-2xl p-3 flex flex-col h-[535px] relative z-30 transition-shadow duration-300 ${cinematicFocus ? 'ring-1 ring-[#2dd4bf]/45 shadow-[0_0_50px_rgba(0,0,0,0.9)]' : ''
                }`}
            >
              <FleetLeafletMap
                vehicle={selectedVehicle}
                fleet={fleet}
                mapHeightClass="h-full"
                isExpandedExternal={mapExpanded}
                onExpandedChange={setMapExpanded}
                routeMetricsByVehicle={routeMetricsByVehicle}
                onRouteMetricsUpdate={onRouteMetricsUpdate}
                showRoutes={showRoutes}
                showAlerts={showAlerts}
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

            {/* Mobile Telemetry Quick View (shown < md where floating overlay hides) */}
            <div
              onClick={() => cinematicFocus && onToggleCinematic && onToggleCinematic()}
              className={`md:hidden ${cinematicFocus ? 'cursor-pointer' : ''}`}
              title={cinematicFocus ? 'Click to exit Cinematic Focus' : undefined}
            >
              <div className={`grid grid-cols-2 gap-3 cinematic-target ${cinematicFocus ? 'cinematic-blurred' : ''}`}>
                <RadialSpeedGauge speed={selectedVehicle.speed} />
                <LiquidFuelGauge fuel={selectedVehicle.fuel} avgMileage={selectedVehicle.avgMileage} />
              </div>
            </div>
          </div>
        ),
      },
      'ops-bottom': {
        label: 'Fleet Directory & Delivery Performance',
        node: (
          <div
            onClick={() => cinematicFocus && onToggleCinematic && onToggleCinematic()}
            className={cinematicFocus ? 'cursor-pointer' : ''}
            title={cinematicFocus ? 'Click to exit Cinematic Focus' : undefined}
          >
            <div className={`grid grid-cols-1 lg:grid-cols-12 gap-5 cinematic-target ${cinematicFocus ? 'cinematic-blurred' : ''}`}>
              {/* Fleet Directory Panel */}
              <div className="lg:col-span-7 glass-card rounded-2xl p-5 flex flex-col h-[360px]">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">Active Fleet Directory (All 11 Units)</h3>
                    <p className="text-[11px] text-slate-400">Click any vehicle to lock map &amp; telemetry gauges</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#0a0a0c] border border-[#242429] text-xs font-mono text-[#eaf5a0] tabular-nums">
                    {filteredFleet.length} / 11 UNITS
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
                  {filteredFleet.map((item) => {
                    const isSelected = item.vehicleNo === selectedVehicle.vehicleNo;
                    return (
                      <button
                        key={item.vehicleNo}
                        type="button"
                        onClick={() => onSelectVehicle(item)}
                        className={`text-left p-3 rounded-xl border transition-all duration-200 ease-out active:scale-[0.98] flex items-center justify-between cursor-pointer ${isSelected
                          ? 'bg-[#eaf5a0]/12 border-[#eaf5a0]/70 shadow-[0_0_18px_rgba(234,245,160,0.12)]'
                          : 'bg-[#0e0e11] border-[#242429] hover:border-slate-600 hover:-translate-y-0.5'
                          }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full flex-shrink-0 ${item.connectionStatus === 'Connected'
                                ? 'bg-[#22c55e] shadow-[0_0_8px_#22c55e]'
                                : 'bg-[#ef4444] shadow-[0_0_8px_#ef4444]'
                                }`}
                            />
                            <span className="font-mono text-xs font-bold text-white truncate">{item.vehicleNo}</span>
                            <span className="text-[10px] font-mono text-slate-400">{item.jioTag}</span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-1 truncate pl-4">
                            {item.driver}
                            <CaptainBadge driverName={item.driver} />
                          </p>
                          <p className="text-[10px] font-mono text-slate-500 truncate pl-4">
                            {item.origin} → {item.destination}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1 flex-shrink-0 ml-2 tabular-nums">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#141417] border border-[#242429] text-[#eaf5a0]">
                            {item.storeId}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#22c55e]">
                            {isSimulating && <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />}
                            {Number(item.progress).toFixed(isSimulating ? 1 : 0)}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Performance Area Chart */}
              <div className="lg:col-span-5">
                <PerformanceAreaChart selectedVehicle={selectedVehicle} isSimulating={isSimulating} />
              </div>
            </div>
          </div>
        ),
      },
    };

    const orderedIds = sectionOrder.filter((id) => sectionMeta[id]);

    return (
      <div className="space-y-5">
        {orderedIds.map((secId, idx) => (
          <DraggableSection
            key={secId}
            tabKey="Dashboard"
            sectionId={secId}
            label={sectionMeta[secId].label}
            dragMode={dragMode}
            isFirst={idx === 0}
            isLast={idx === orderedIds.length - 1}
            onMoveSection={onMoveSection}
            onMoveSectionByOffset={onMoveSectionByOffset}
          >
            {sectionMeta[secId].node}
          </DraggableSection>
        ))}
      </div>
    );
  };

  Object.assign(window.PR.UI, {
    MainDashboard,
  });
})();
