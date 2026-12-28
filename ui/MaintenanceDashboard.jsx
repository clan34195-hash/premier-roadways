// =========================================================================
// [PR] PREMIER ROADWAYS — 10,000 KM Service Lifecycle & Bottom Inspector Drawer
// =========================================================================
(() => {
  window.PR = window.PR || {};
  window.PR.UI = window.PR.UI || {};
  const { useState, useEffect } = React;
  const { toTelHref, toWaHref } = window.PR.Utils;
  const { Icon, CaptainBadge, DraggableSection } = window.PR.UI;

  // MODULE 5B: MAINTENANCE (10,000 KM LCV Service Lifecycle)
  // =========================================================================
  const MaintenanceDashboard = ({
    fleet,
    onMarkServiced,
    highlightedVehicleNo,
    dragMode = false,
    sectionOrder = ['maint-kpis', 'maint-table', 'maint-inspector'],
    onMoveSection,
    onMoveSectionByOffset,
  }) => {
    const [inspectedVehicleNo, setInspectedVehicleNo] = useState(null);

    useEffect(() => {
      if (highlightedVehicleNo) {
        setInspectedVehicleNo(highlightedVehicleNo);
      }
    }, [highlightedVehicleNo]);

    const healthyCount = fleet.filter((v) => v.serviceStatus === 'Healthy').length;
    const attentionCount = fleet.length - healthyCount;
    const inspectedVehicle = fleet.find((v) => v.vehicleNo === inspectedVehicleNo) || null;

    const getRemainingTone = (km) => {
      if (km > 2000) return { text: 'text-[#22c55e]', glow: 'shadow-[0_0_12px_rgba(34,197,94,0.3)]', badge: 'bg-[#22c55e]/15 border-[#22c55e]/40 text-[#22c55e]' };
      if (km >= 1000) return { text: 'text-[#f59e0b]', glow: 'shadow-[0_0_12px_rgba(245,158,11,0.3)]', badge: 'bg-[#f59e0b]/15 border-[#f59e0b]/40 text-[#f59e0b]' };
      return { text: 'text-[#ef4444]', glow: 'shadow-[0_0_12px_rgba(239,68,68,0.35)]', badge: 'bg-[#ef4444]/15 border-[#ef4444]/40 text-[#ef4444]' };
    };

    const maintSections = {
      'maint-kpis': {
        label: 'Maintenance Summary KPIs',
        node: (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 tabular-nums">
            <div className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 transition-all duration-300">
              <span className="text-xs uppercase tracking-wider text-slate-400">Healthy Units</span>
              <p className="text-2xl font-extrabold font-mono text-[#22c55e] mt-1">{healthyCount} / 11</p>
              <p className="text-xs text-slate-400 mt-1">Cleared for highway dispatch</p>
            </div>
            <div className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 transition-all duration-300">
              <span className="text-xs uppercase tracking-wider text-slate-400">Scheduled / Attention</span>
              <p className="text-2xl font-extrabold font-mono text-[#f59e0b] mt-1">{attentionCount} UNITS</p>
              <p className="text-xs text-slate-400 mt-1">Preventive checkups &amp; sensor review</p>
            </div>
            <div className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 transition-all duration-300">
              <span className="text-xs uppercase tracking-wider text-slate-400">Fleet Compliance</span>
              <p className="text-2xl font-extrabold font-mono text-[#eaf5a0] mt-1">100%</p>
              <p className="text-xs text-slate-400 mt-1 font-mono">STANDARD LCV INTERVAL: 10,000 KM</p>
            </div>
          </div>
        ),
      },
      'maint-table': {
        label: 'Scheduled Service & Diagnostics Table',
        node: (
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-[#242429] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wide">Scheduled Service &amp; Diagnostics</h3>
                <p className="text-[11px] text-slate-400">Click any vehicle row to open the 10,000 km Service Inspector</p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-[#0e0e11] border border-[#242429] text-[#eaf5a0]">
                STANDARD LCV INTERVAL: 10,000 KM
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0e0e11] text-[11px] uppercase tracking-wider text-slate-400 border-b border-[#242429]">
                    <th className="py-3 px-4">Vehicle No.</th>
                    <th className="py-3 px-4">Driver</th>
                    <th className="py-3 px-4">Model / Type</th>
                    <th className="py-3 px-4">Jio Tag</th>
                    <th className="py-3 px-4">Last Service (Date &amp; Odo)</th>
                    <th className="py-3 px-4">Current Odo</th>
                    <th className="py-3 px-4">Next Service Due</th>
                    <th className="py-3 px-4">Remaining km</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#242429] text-xs tabular-nums">
                  {fleet.map((v) => {
                    const isHealthy = v.serviceStatus === 'Healthy';
                    const isSelected = inspectedVehicleNo === v.vehicleNo;
                    const tone = getRemainingTone(v.remainingKm);
                    return (
                      <tr
                        key={v.vehicleNo}
                        onClick={() => setInspectedVehicleNo(isSelected ? null : v.vehicleNo)}
                        className={`cursor-pointer transition-all duration-200 ${isSelected
                          ? 'bg-[#eaf5a0]/10 outline outline-1 outline-[#eaf5a0]/70'
                          : 'hover:bg-white/[0.02]'
                          }`}
                      >
                        <td className="py-3.5 px-4 font-mono font-bold text-white whitespace-nowrap">{v.vehicleNo}</td>
                        <td className="py-3.5 px-4 font-medium text-slate-200 whitespace-nowrap">
                          {v.driver}
                          <CaptainBadge driverName={v.driver} />
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">
                          {v.model} ({v.type})
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[#eaf5a0] whitespace-nowrap">{v.jioTag}</td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="text-slate-200 block">{v.lastServiceDate}</span>
                          <span className="font-mono text-[11px] text-slate-400">{v.lastServiceOdo.toLocaleString()} km</span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-white whitespace-nowrap">
                          {v.currentOdo.toLocaleString()} km
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">
                          {v.nextDueOdo.toLocaleString()} km
                        </td>
                        <td className={`py-3.5 px-4 font-mono font-bold whitespace-nowrap ${tone.text}`}>
                          {v.remainingKm.toLocaleString()} km
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${isHealthy
                              ? 'bg-[#22c55e]/15 text-[#22c55e] border border-[#22c55e]/30'
                              : v.serviceStatus === 'Sensor Alert'
                                ? 'bg-[#ef4444]/15 text-[#ef4444] border border-[#ef4444]/30'
                                : 'bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/30'
                              }`}
                          >
                            {v.serviceStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ),
      },
    };

    if (inspectedVehicle) {
      const drivenSince = Math.max(0, inspectedVehicle.currentOdo - inspectedVehicle.lastServiceOdo);
      const pctDriven = Math.min(100, Math.round((drivenSince / 10000) * 100));
      const tone = getRemainingTone(inspectedVehicle.remainingKm);
      maintSections['maint-inspector'] = {
        label: '10,000 KM Service Inspector Drawer',
        node: (
          <div className="glass-card rounded-2xl p-5 border border-[#eaf5a0]/50 shadow-[0_0_30px_rgba(234,245,160,0.12)] animate-drawer-slide-up relative">
            <button
              type="button"
              onClick={() => setInspectedVehicleNo(null)}
              className="absolute top-3.5 right-3.5 w-7 h-7 rounded-lg bg-[#0a0a0c] hover:bg-[#242429] border border-[#242429] text-slate-300 hover:text-white flex items-center justify-center text-base font-bold transition-colors cursor-pointer"
              aria-label="Close Service Inspector"
            >
              ×
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center pr-6">
              {/* Left: 8FT Commercial Cargo Vehicle Illustration + Identity */}
              <div className="lg:col-span-3 flex items-center gap-4">
                <div className="w-20 h-14 rounded-xl bg-[#0e0e11] border border-[#eaf5a0]/30 flex items-center justify-center flex-shrink-0 p-2">
                  <svg viewBox="0 0 64 40" className="w-full h-full text-[#eaf5a0]" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="8" width="35" height="20" rx="2.5" fill="rgba(99,102,241,0.18)" stroke="#818cf8" />
                    <path d="M38 14h12l7 7v7H38V14z" fill="rgba(234,245,160,0.16)" stroke="#eaf5a0" strokeLinejoin="round" />
                    <path d="M42 17h6l4 4h-10v-4z" fill="rgba(255,255,255,0.15)" stroke="none" />
                    <circle cx="15" cy="31" r="4.5" fill="#0a0a0c" stroke="#eaf5a0" />
                    <circle cx="48" cy="31" r="4.5" fill="#0a0a0c" stroke="#eaf5a0" />
                    <text x="20" y="21" textAnchor="middle" fill="#eaf5a0" stroke="none" fontSize="7" fontWeight="bold" fontFamily="monospace">8FT</text>
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-white">{inspectedVehicle.vehicleNo}</span>
                  </div>
                  <p className="font-mono text-xs text-[#eaf5a0]">{inspectedVehicle.jioTag}</p>
                  <p className="text-xs font-semibold text-slate-200 mt-0.5 truncate">
                    {inspectedVehicle.driver}
                    <CaptainBadge driverName={inspectedVehicle.driver} />
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-[10px] font-mono text-slate-400">{inspectedVehicle.phone}</span>
                    <a
                      href={toTelHref(inspectedVehicle.phone)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#22c55e]/15 hover:bg-[#22c55e]/25 border border-[#22c55e]/35 text-[10px] font-mono font-bold text-[#22c55e] transition-colors"
                    >
                      📞 Call Driver
                    </a>
                  </div>
                </div>
              </div>

              {/* Center: 10,000 km Service Lifespan Progress Bar */}
              <div className="lg:col-span-5 bg-[#0e0e11] border border-[#242429] rounded-xl p-4 tabular-nums">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 mb-2">
                  <span>Last Service: <strong className="text-white">{inspectedVehicle.lastServiceOdo.toLocaleString()} km</strong></span>
                  <span>Next Service Due: <strong className="text-[#eaf5a0]">{inspectedVehicle.nextDueOdo.toLocaleString()} km</strong></span>
                </div>

                <div className="w-full h-3 bg-[#242429] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#6366f1] via-[#f59e0b] to-[#eaf5a0] transition-all duration-700 ease-out"
                    style={{ width: `${pctDriven}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 text-xs font-mono">
                  <span className="text-slate-300">
                    <strong className="text-white">{drivenSince.toLocaleString()} km</strong> driven ({pctDriven}%)
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full border font-bold ${tone.badge} ${tone.glow}`}>
                    {inspectedVehicle.remainingKm.toLocaleString()} km remaining
                  </span>
                </div>
              </div>

              {/* Right: Checklist Pill + Reset Action */}
              <div className="lg:col-span-4 flex flex-col gap-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {['Engine Oil & Filter', 'Brake Pads', 'JioTag Diagnostics'].map((item) => (
                    <span
                      key={item}
                      className="px-2 py-0.5 rounded-md bg-[#0e0e11] border border-[#242429] text-[10px] font-mono text-slate-300"
                    >
                      ✓ {item}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onMarkServiced(inspectedVehicle.vehicleNo)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#eaf5a0] hover:bg-white text-[#0a0a0c] text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer"
                >
                  Mark Serviced (Reset +10,000 km)
                </button>
              </div>
            </div>
          </div>
        ),
      };
    }

    const orderedMaintIds = sectionOrder.filter((id) => maintSections[id]);

    return (
      <div className="space-y-5">
        {orderedMaintIds.map((secId, idx) => (
          <DraggableSection
            key={secId}
            tabKey="Maintenance"
            sectionId={secId}
            label={maintSections[secId].label}
            dragMode={dragMode}
            isFirst={idx === 0}
            isLast={idx === orderedMaintIds.length - 1}
            onMoveSection={onMoveSection}
            onMoveSectionByOffset={onMoveSectionByOffset}
          >
            {maintSections[secId].node}
          </DraggableSection>
        ))}
      </div>
    );
  };


  Object.assign(window.PR.UI, {
    MaintenanceDashboard,
  });
})();
