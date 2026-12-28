// =========================================================================
// [PR] PREMIER ROADWAYS — Diesel Intelligence, Rate Math & Refill Terminal
// =========================================================================
(() => {
  window.PR = window.PR || {};
  window.PR.UI = window.PR.UI || {};
  const { useState, useMemo } = React;
  const { BLR_DIESEL_RATE } = window.PR.DataStore;
  const { Icon, CaptainBadge, DraggableSection } = window.PR.UI;

  const DieselDashboard = ({
    fleet,
    onLogRefill,
    refillLogs,
    highlightedVehicleNo,
    dragMode = false,
    sectionOrder = ['diesel-kpis', 'diesel-matrix', 'diesel-logs'],
    onMoveSection,
    onMoveSectionByOffset,
  }) => {
    const [refillTarget, setRefillTarget] = useState(null);
    const [litersInput, setLitersInput] = useState('20');
    const [rateInput, setRateInput] = useState('89.00');
    const [pumpNoteInput, setPumpNoteInput] = useState('IOCL Hoskote Highway');
    const [fuelFilter, setFuelFilter] = useState('all'); // 'all' | 'low' | 'optimal'
    const [searchQuery, setSearchQuery] = useState('');

    const totalFuelNum = useMemo(() => fleet.reduce((sum, v) => sum + v.fuel, 0), [fleet]);
    const totalFuel = totalFuelNum.toFixed(1);
    const fleetCapacityPct = Math.round((totalFuelNum / (fleet.length * 70)) * 100);
    const estimatedFuelValue = Math.round(totalFuelNum * BLR_DIESEL_RATE);
    const avgMileageNum = useMemo(
      () => fleet.reduce((sum, v) => sum + (v.avgMileage || 13.0), 0) / fleet.length,
      [fleet]
    );
    const avgCostPerKm = (BLR_DIESEL_RATE / avgMileageNum).toFixed(2);
    const lowFuelCount = useMemo(() => fleet.filter((v) => v.fuel < 30).length, [fleet]);

    const filteredFleet = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      return fleet.filter((v) => {
        const isLow = v.fuel < 30;
        if (fuelFilter === 'low' && !isLow) return false;
        if (fuelFilter === 'optimal' && isLow) return false;
        if (!q) return true;
        return (
          v.vehicleNo.toLowerCase().includes(q) ||
          v.driver.toLowerCase().includes(q) ||
          v.storeId.toLowerCase().includes(q)
        );
      });
    }, [fleet, fuelFilter, searchQuery]);

    const openRefillModal = (vehicle) => {
      setRefillTarget(vehicle);
      const suggested = Math.max(5, Math.min(70 - vehicle.fuel, 20));
      setLitersInput(suggested.toFixed(1));
      setRateInput('89.00');
      setPumpNoteInput('IOCL Hoskote Highway');
    };

    const parsedLiters = Math.max(0, parseFloat(litersInput) || 0);
    const parsedRate = Math.max(0, parseFloat(rateInput) || BLR_DIESEL_RATE);
    const totalBillAmount = Math.round(parsedLiters * parsedRate);

    const handleConfirmRefill = (e) => {
      e.preventDefault();
      if (!refillTarget || parsedLiters <= 0) return;
      onLogRefill(refillTarget.vehicleNo, parsedLiters, false, parsedRate, pumpNoteInput.trim() || 'Highway Fuel Station');
      setRefillTarget(null);
    };

    const handleFullTank = () => {
      if (!refillTarget) return;
      const needed = Math.max(1, +(70 - refillTarget.fuel).toFixed(1));
      onLogRefill(refillTarget.vehicleNo, needed, true, parsedRate, pumpNoteInput.trim() || 'Full Tank Top-Up');
      setRefillTarget(null);
    };

    const handleDownloadFuelCsv = () => {
      const headers = ['Timestamp', 'Vehicle No.', 'Driver', 'Liters Added (L)', 'Rate (INR/L)', 'Total Cost (INR)', 'Pump / Receipt Note'];
      const rows = refillLogs.map((l) => [
        `"${l.timestamp}"`,
        l.vehicleNo,
        `"${l.driver}"`,
        l.liters,
        l.rate,
        l.cost,
        `"${l.note}"`,
      ]);
      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'premier_roadways_fuel_log.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    };

    const dieselSections = {
      'diesel-kpis': {
        label: 'Fuel Intelligence KPIs',
        node: (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 tabular-nums">
            <div className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 hover:border-[#eaf5a0]/40 transition-all duration-300 ease-out">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs uppercase tracking-wider text-slate-400">Total Fleet Reserve</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#eaf5a0]/15 text-[#eaf5a0] border border-[#eaf5a0]/30">
                  {fleetCapacityPct}% CAP
                </span>
              </div>
              <p className="text-2xl font-extrabold font-mono text-[#eaf5a0]">{totalFuel} L</p>
              <p className="text-xs text-slate-400 mt-1 font-mono">11 × 70L Fleet Capacity ({fleetCapacityPct}%)</p>
            </div>

            <div className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 hover:border-[#22c55e]/40 transition-all duration-300 ease-out">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs uppercase tracking-wider text-slate-400">Estimated Fuel Value</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#22c55e]/15 text-[#22c55e] border border-[#22c55e]/30">
                  BLR DIESEL: ₹89.0/L
                </span>
              </div>
              <p className="text-2xl font-extrabold font-mono text-white">₹{estimatedFuelValue.toLocaleString('en-IN')}</p>
              <p className="text-xs text-slate-400 mt-1 font-mono">Live Bengaluru Diesel Valuation</p>
            </div>

            <div className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 hover:border-[#6366f1]/40 transition-all duration-300 ease-out">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs uppercase tracking-wider text-slate-400">Fleet Avg Efficiency</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#6366f1]/15 text-[#818cf8] border border-[#6366f1]/30">
                  LCV 8FT
                </span>
              </div>
              <p className="text-2xl font-extrabold font-mono text-white">{avgMileageNum.toFixed(1)} km/L</p>
              <p className="text-xs text-slate-400 mt-1 font-mono">Avg Running Cost: ₹{avgCostPerKm} / km</p>
            </div>

            <div className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 hover:border-[#f59e0b]/40 transition-all duration-300 ease-out">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs uppercase tracking-wider text-slate-400">Refuel Priority</span>
                <button
                  type="button"
                  onClick={() => setFuelFilter((prev) => (prev === 'low' ? 'all' : 'low'))}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border transition-all cursor-pointer ${fuelFilter === 'low'
                    ? 'bg-[#f59e0b] text-[#0a0a0c] border-[#f59e0b]'
                    : 'bg-[#f59e0b]/15 text-[#f59e0b] border-[#f59e0b]/35 hover:bg-[#f59e0b]/25'
                    }`}
                >
                  {fuelFilter === 'low' ? 'Showing Low' : 'Filter Low'}
                </button>
              </div>
              <p className="text-2xl font-extrabold font-mono text-[#f59e0b]">{lowFuelCount} UNITS</p>
              <p className="text-xs text-slate-400 mt-1 font-mono">Units below 30.0 L threshold</p>
            </div>
          </div>
        ),
      },
      'diesel-matrix': {
        label: 'Visual Tank & Cost Matrix',
        node: (
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-[#242429] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wide">Visual Tank &amp; Cost Matrix</h3>
                <p className="text-[11px] text-slate-400">Live fuel telemetry, efficiency ratings, siphon watch &amp; ₹/km cost</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: 'All Units' },
                  { id: 'low', label: 'Low Fuel < 30L' },
                  { id: 'optimal', label: 'Optimal' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFuelFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-semibold border transition-all duration-200 cursor-pointer ${fuelFilter === f.id
                      ? 'bg-[#eaf5a0] text-[#0a0a0c] border-[#eaf5a0]'
                      : 'bg-[#0a0a0c] text-slate-400 border-[#242429] hover:text-white'
                      }`}
                  >
                    {f.label}
                  </button>
                ))}
                <div className="relative">
                  <Icon name="search" className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search truck or driver..."
                    className="bg-[#0a0a0c] border border-[#242429] rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#eaf5a0]"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0e0e11] text-[11px] uppercase tracking-wider text-slate-400 border-b border-[#242429]">
                    <th className="py-3 px-4">Vehicle &amp; Driver</th>
                    <th className="py-3 px-4">Fuel Level (L / 70L)</th>
                    <th className="py-3 px-4 w-44">Animated Tank Gauge</th>
                    <th className="py-3 px-4">Mileage (km/L)</th>
                    <th className="py-3 px-4">Cost / km (₹)</th>
                    <th className="py-3 px-4">Est. Range (km)</th>
                    <th className="py-3 px-4">Status &amp; Watch</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#242429] text-xs tabular-nums">
                  {filteredFleet.map((v) => {
                    const pct = Math.min(100, Math.round((v.fuel / 70) * 100));
                    const isLow = v.fuel < 30;
                    const isAnomaly = v.fuel < 15;
                    const mileage = v.avgMileage || 13.0;
                    const costPerKm = (BLR_DIESEL_RATE / mileage).toFixed(2);
                    const estRangeKm = Math.round(v.fuel * mileage);
                    const effRating = mileage >= 13.8 ? 'High' : mileage >= 13.0 ? 'Normal' : 'Check';
                    const isHighlighted = highlightedVehicleNo === v.vehicleNo;
                    return (
                      <tr
                        key={v.vehicleNo}
                        className={`transition-all duration-300 ease-out ${isHighlighted ? 'bg-[#f59e0b]/15 outline outline-1 outline-[#f59e0b]/70' : 'hover:bg-white/[0.02]'
                          }`}
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-white">{v.vehicleNo}</div>
                          <div className="text-[11px] text-slate-300 mt-0.5">
                            {v.driver}
                            <CaptainBadge driverName={v.driver} />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-[#eaf5a0] whitespace-nowrap">
                          {v.fuel.toFixed(1)} <span className="text-slate-500 font-normal">/ 70L</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2.5 bg-[#242429] rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-700 ease-out ${isLow ? 'bg-gradient-to-r from-[#f59e0b] to-[#ef4444]' : 'bg-gradient-to-r from-[#22c55e] to-[#eaf5a0]'
                                  }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] text-slate-300 w-9 text-right">{pct}%</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="font-mono text-slate-200 font-semibold">{mileage.toFixed(1)} km/L</span>
                          <span
                            className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${effRating === 'High'
                              ? 'bg-[#22c55e]/15 text-[#22c55e]'
                              : effRating === 'Normal'
                                ? 'bg-[#eaf5a0]/15 text-[#eaf5a0]'
                                : 'bg-[#f59e0b]/15 text-[#f59e0b]'
                              }`}
                          >
                            {effRating}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-white whitespace-nowrap">
                          ₹{costPerKm}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-200 whitespace-nowrap">
                          {estRangeKm.toLocaleString()} km
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${isLow
                                ? 'bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/30'
                                : 'bg-[#22c55e]/15 text-[#22c55e] border border-[#22c55e]/30'
                                }`}
                            >
                              {isLow ? 'Refuel Soon' : 'Optimal'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${isAnomaly
                                ? 'bg-[#ef4444]/20 text-[#ef4444] border border-[#ef4444]/40'
                                : 'bg-[#22c55e]/10 text-[#22c55e]'
                                }`}
                              title="Siphon / Anomaly Watch"
                            >
                              {isAnomaly ? 'Alert' : 'Normal'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openRefillModal(v)}
                            className="px-3 py-1.5 rounded-lg bg-[#eaf5a0] hover:bg-white text-[#0a0a0c] text-[11px] font-mono font-bold transition-all duration-200 cursor-pointer"
                          >
                            + Log Refill
                          </button>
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
      'diesel-logs': {
        label: 'Recent Refill & Expense Log',
        node: (
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-[#242429] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wide">Recent Refill &amp; Expense Log</h3>
                <p className="text-[11px] text-slate-400">Persisted fuel receipts &amp; diesel spend ledger</p>
              </div>
              <button
                type="button"
                onClick={handleDownloadFuelCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0e0e11] hover:bg-[#242429] border border-[#242429] text-[11px] font-mono font-bold text-[#eaf5a0] transition-all cursor-pointer"
              >
                <Icon name="download" className="w-3.5 h-3.5" />
                Download Fuel CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0e0e11] text-[11px] uppercase tracking-wider text-slate-400 border-b border-[#242429]">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Vehicle No.</th>
                    <th className="py-3 px-4">Driver</th>
                    <th className="py-3 px-4">Liters Added</th>
                    <th className="py-3 px-4">Cost (₹)</th>
                    <th className="py-3 px-4">Pump / Receipt Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#242429] text-xs tabular-nums">
                  {refillLogs.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-5 px-4 text-center font-mono text-slate-400">
                        No refills logged yet. Click &ldquo;+ Log Refill&rdquo; on any vehicle above to record a receipt.
                      </td>
                    </tr>
                  ) : (
                    refillLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">{log.timestamp}</td>
                        <td className="py-3 px-4 font-mono font-bold text-white whitespace-nowrap">{log.vehicleNo}</td>
                        <td className="py-3 px-4 text-slate-200 whitespace-nowrap">{log.driver}</td>
                        <td className="py-3 px-4 font-mono font-bold text-[#eaf5a0] whitespace-nowrap">+{log.liters} L</td>
                        <td className="py-3 px-4 font-mono font-bold text-[#22c55e] whitespace-nowrap">
                          ₹{Number(log.cost).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-slate-300">{log.note}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ),
      },
    };

    const orderedDieselIds = sectionOrder.filter((id) => dieselSections[id]);

    return (
      <div className="space-y-5">
        {orderedDieselIds.map((secId, idx) => (
          <DraggableSection
            key={secId}
            tabKey="Diesel Dashboard"
            sectionId={secId}
            label={dieselSections[secId].label}
            dragMode={dragMode}
            isFirst={idx === 0}
            isLast={idx === orderedDieselIds.length - 1}
            onMoveSection={onMoveSection}
            onMoveSectionByOffset={onMoveSectionByOffset}
          >
            {dieselSections[secId].node}
          </DraggableSection>
        ))}

        {/* Upgraded "+ Log Refill" Modal */}
        {refillTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-backdrop-fade">
            <div className="glass-card rounded-2xl p-6 w-full max-w-md border border-[#eaf5a0]/40 shadow-2xl relative animate-modal-pop">
              <button
                type="button"
                onClick={() => setRefillTarget(null)}
                className="absolute top-4 right-4 w-7 h-7 rounded-lg bg-[#0a0a0c] hover:bg-[#242429] border border-[#242429] text-slate-300 hover:text-white flex items-center justify-center font-bold cursor-pointer"
              >
                ×
              </button>
              <h3 className="text-base font-bold text-white">Log Diesel Refill</h3>
              <p className="text-xs font-mono text-[#eaf5a0] mt-0.5">
                {refillTarget.vehicleNo} • {refillTarget.driver} (Current: {refillTarget.fuel.toFixed(1)} L / 70.0 L)
              </p>

              <form onSubmit={handleConfirmRefill} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Quick Fill Presets
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setLitersInput('20')}
                      className="py-1.5 rounded-lg bg-[#0a0a0c] hover:bg-[#242429] border border-[#242429] text-xs font-mono font-bold text-slate-200 cursor-pointer"
                    >
                      +20 L
                    </button>
                    <button
                      type="button"
                      onClick={() => setLitersInput('40')}
                      className="py-1.5 rounded-lg bg-[#0a0a0c] hover:bg-[#242429] border border-[#242429] text-xs font-mono font-bold text-slate-200 cursor-pointer"
                    >
                      +40 L
                    </button>
                    <button
                      type="button"
                      onClick={handleFullTank}
                      className="py-1.5 rounded-lg bg-[#f59e0b]/20 hover:bg-[#f59e0b]/30 border border-[#f59e0b]/50 text-xs font-mono font-bold text-[#f59e0b] cursor-pointer"
                    >
                      Full Tank 70L
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                      Liters Filled (L)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="70"
                      value={litersInput}
                      onChange={(e) => setLitersInput(e.target.value)}
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#eaf5a0]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                      Diesel Rate (₹/L)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="50"
                      max="150"
                      value={rateInput}
                      onChange={(e) => setRateInput(e.target.value)}
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#eaf5a0]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    Pump / Receipt Note
                  </label>
                  <input
                    type="text"
                    value={pumpNoteInput}
                    onChange={(e) => setPumpNoteInput(e.target.value)}
                    placeholder="e.g., IOCL Hoskote Highway"
                    className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#eaf5a0]"
                  />
                </div>

                <div className="rounded-xl p-3 bg-[#0a0a0c] border border-[#242429] flex items-center justify-between tabular-nums">
                  <span className="text-xs font-mono text-slate-400">Total Bill Amount</span>
                  <span className="text-lg font-extrabold font-mono text-[#22c55e]">
                    ₹{totalBillAmount.toLocaleString('en-IN')}
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-[#eaf5a0] hover:bg-white text-[#0a0a0c] text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  Confirm &amp; Save Refill Receipt
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };


  Object.assign(window.PR.UI, {
    DieselDashboard,
  });
})();
