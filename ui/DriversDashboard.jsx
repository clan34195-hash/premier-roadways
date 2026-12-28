// =========================================================================
// [PR] PREMIER ROADWAYS — Driver Management Board & Dual Shift Captains View
// =========================================================================
(() => {
  window.PR = window.PR || {};
  window.PR.UI = window.PR.UI || {};
  const { useState, useMemo } = React;
  const { EXTRA_DRIVERS, SHIFT_CAPTAINS } = window.PR.DataStore;
  const { toTelHref, toWaHref } = window.PR.Utils;
  const { Icon, CaptainBadge, DraggableSection } = window.PR.UI;

  // MODULE 4: DRIVERS (Driver Management — Board & List Views, All 21 Drivers)
  // =========================================================================
  const DriversDashboard = ({
    fleet,
    onInspectVehicle,
    dragMode = false,
    sectionOrder = ['drivers-header', 'drivers-captains', 'drivers-controls', 'drivers-board'],
    onMoveSection,
    onMoveSectionByOffset,
  }) => {
    const [viewMode, setViewMode] = useState('board'); // 'board' | 'list'
    const [driverFilter, setDriverFilter] = useState('all'); // 'all' | 'primary' | 'relief'
    const [searchQuery, setSearchQuery] = useState('');

    const allDrivers = useMemo(() => {
      const primaryList = fleet.map((v) => ({
        id: v.id,
        driver: v.driver,
        initials: v.driverInitials || v.driver.slice(0, 2).toUpperCase(),
        phone: v.phone,
        vehicleNo: v.vehicleNo,
        storeId: v.storeId,
        jioTag: v.jioTag,
        badge: v.driverStatus || (v.speed > 0 ? 'ACTIVE' : 'STANDBY'),
        tripsCompleted: v.tripsCompleted,
        hoursToday: v.speed > 0 ? '6.5h' : '3.2h',
        category: 'primary',
        vehicleRef: v,
      }));
      const extraList = EXTRA_DRIVERS.map((d) => ({
        id: d.id,
        driver: d.driver,
        initials: d.initials,
        phone: d.phone,
        vehicleNo: d.vehicleNo,
        storeId: d.storeId,
        jioTag: d.jioTag,
        badge: d.role,
        tripsCompleted: d.tripsCompleted,
        hoursToday: d.role === 'SHIFT-B' ? '8.0h' : '4.5h',
        category: 'relief',
        vehicleRef: fleet.find((v) => v.vehicleNo === d.vehicleNo) || fleet[0],
      }));
      return [...primaryList, ...extraList];
    }, [fleet]);

    const filteredDrivers = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      return allDrivers.filter((d) => {
        if (driverFilter === 'primary' && d.category !== 'primary') return false;
        if (driverFilter === 'relief' && d.category !== 'relief') return false;
        if (!q) return true;
        return (
          d.driver.toLowerCase().includes(q) ||
          d.vehicleNo.toLowerCase().includes(q) ||
          d.storeId.toLowerCase().includes(q) ||
          d.jioTag.toLowerCase().includes(q) ||
          d.phone.toLowerCase().includes(q)
        );
      });
    }, [allDrivers, driverFilter, searchQuery]);

    const boardColumns = useMemo(() => {
      const driving = filteredDrivers.filter((d) => d.badge === 'ACTIVE');
      const shiftB = filteredDrivers.filter((d) => d.badge === 'SHIFT-B');
      const resting = filteredDrivers.filter((d) => d.badge === 'STANDBY' || d.badge === 'RELIEF');
      return [
        {
          id: 'driving',
          title: 'Driving / Active',
          subtitle: 'Live highway & metro routes',
          dotClass: 'bg-[#22c55e]',
          items: driving,
        },
        {
          id: 'shiftb',
          title: 'Shift-B / Co-Drivers',
          subtitle: 'Night corridor & rotation pool',
          dotClass: 'bg-[#6366f1]',
          items: shiftB,
        },
        {
          id: 'resting',
          title: 'Standby / Resting',
          subtitle: 'Relief pool & scheduled rest',
          dotClass: 'bg-[#f59e0b]',
          items: resting,
        },
      ];
    }, [filteredDrivers]);

    const getStatusBadgeStyle = (badge) => {
      if (badge === 'ACTIVE') return 'bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/35';
      if (badge === 'STANDBY') return 'bg-[#f59e0b]/15 text-[#f59e0b] border-[#f59e0b]/35';
      if (badge === 'SHIFT-B') return 'bg-[#6366f1]/15 text-[#818cf8] border-[#6366f1]/35';
      return 'bg-[#242429] text-[#eaf5a0] border-[#383842]';
    };

    const renderDriverCard = (d) => (
      <div
        key={`${d.category}-${d.id}-${d.driver}`}
        onClick={() => onInspectVehicle(d.vehicleRef)}
        className="bg-[#0e0e11] border border-[#242429] hover:border-[#eaf5a0]/45 rounded-2xl p-4 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 ease-out cursor-pointer group"
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#242429] border border-white/10 flex items-center justify-center font-bold text-xs text-[#eaf5a0] flex-shrink-0">
              {d.initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className="text-sm font-bold text-white truncate">{d.driver}</h4>
                <CaptainBadge driverName={d.driver} />
              </div>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">{d.phone}</p>
            </div>
          </div>
          <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border flex-shrink-0 ${getStatusBadgeStyle(d.badge)}`}>
            {d.badge}
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono py-2 px-2.5 rounded-xl bg-[#141417] border border-[#242429] mb-3 tabular-nums">
          <span className="text-white font-bold">{d.vehicleNo}</span>
          <span className="text-slate-400">{d.storeId}</span>
          <span className="text-[#eaf5a0]">{d.jioTag}</span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400 tabular-nums">
            <span>◷ {d.hoursToday}</span>
            <span>⇄ {d.tripsCompleted} trips</span>
          </div>
          <div className="flex items-center gap-1.5">
            <a
              href={toTelHref(d.phone)}
              onClick={(e) => e.stopPropagation()}
              className="w-8 h-8 rounded-full bg-[#141417] hover:bg-[#22c55e]/20 border border-[#242429] hover:border-[#22c55e]/50 flex items-center justify-center text-xs text-[#22c55e] transition-colors"
              title={`Call ${d.driver}`}
            >
              📞
            </a>
            <a
              href={toWaHref(
                d.phone,
                `[PR Premier Roadways] Hi ${d.driver}, dispatch update for Vehicle ${d.vehicleNo} (Store ${d.storeId}).`
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="w-8 h-8 rounded-full bg-[#141417] hover:bg-[#eaf5a0]/20 border border-[#242429] hover:border-[#eaf5a0]/50 flex items-center justify-center text-xs text-[#eaf5a0] transition-colors"
              title={`WhatsApp ${d.driver}`}
            >
              💬
            </a>
          </div>
        </div>
      </div>
    );

    const driverSections = {
      'drivers-header': {
        label: 'Driver Management Header',
        node: (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Driver Management</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Performance metrics, shift captains &amp; 21-operator dispatch board
              </p>
            </div>
            <span className="px-3.5 py-1.5 rounded-full text-xs font-mono font-bold bg-[#22c55e]/15 text-[#22c55e] border border-[#22c55e]/35 tabular-nums self-start lg:self-auto">
              21 TOTAL OPERATORS • 11 ON DUTY / 10 RELIEF
            </span>
          </div>
        ),
      },
      'drivers-captains': {
        label: 'Dual Shift Captains Leadership',
        node: (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-300">
                ★ Command Leadership — Dual Shift Captains
              </h3>
              <span className="text-[11px] font-mono text-slate-400">24/7 Shift Coverage</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SHIFT_CAPTAINS.map((cap) => {
                const isShiftA = cap.captainShift === 'SHIFT-A';
                const vehRef = fleet.find((v) => v.vehicleNo === cap.vehicleNo) || fleet[0];
                return (
                  <div
                    key={cap.vehicleNo}
                    onClick={() => onInspectVehicle(vehRef)}
                    className={`glass-card rounded-2xl p-4 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98] ${isShiftA
                      ? 'border-[#f59e0b]/60 shadow-[0_0_24px_rgba(245,158,11,0.12)]'
                      : 'border-cyan-400/60 shadow-[0_0_24px_rgba(34,211,238,0.12)]'
                      }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-sm ${isShiftA
                            ? 'bg-[#f59e0b]/20 text-amber-200 ring-2 ring-[#f59e0b]/70'
                            : 'bg-cyan-500/20 text-cyan-200 ring-2 ring-cyan-400/70'
                            }`}
                        >
                          {cap.initials}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white">{cap.name}</h4>
                          <p className="text-[11px] font-mono text-slate-400">{cap.phone}</p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${isShiftA
                          ? 'bg-[#f59e0b]/20 text-[#f59e0b] border-[#f59e0b]/50'
                          : 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50'
                          }`}
                      >
                        ★ {cap.role}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono pt-2.5 border-t border-[#242429] tabular-nums">
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase">Vehicle</span>
                        <span className="text-white font-bold">{cap.vehicleNo}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase">Store ID</span>
                        <span className="text-[#eaf5a0]">{cap.storeId}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase">Trips</span>
                        <span className="text-white">{cap.tripsCompleted} trips</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase">Shift Hours</span>
                        <span className={isShiftA ? 'text-[#f59e0b] font-semibold' : 'text-cyan-300 font-semibold'}>
                          {cap.shiftHours}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 mt-3 pt-2.5 border-t border-[#242429]">
                      <a
                        href={toTelHref(cap.phone)}
                        onClick={(e) => e.stopPropagation()}
                        className="px-3 py-1.5 rounded-full bg-[#22c55e]/15 hover:bg-[#22c55e]/25 border border-[#22c55e]/35 text-[11px] font-mono font-bold text-[#22c55e] transition-colors"
                      >
                        📞 Call
                      </a>
                      <a
                        href={toWaHref(
                          cap.phone,
                          `[PR Premier Roadways] ${cap.role} ${cap.name} (${cap.vehicleNo} | ${cap.storeId}).`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="px-3 py-1.5 rounded-full bg-[#eaf5a0]/15 hover:bg-[#eaf5a0]/25 border border-[#eaf5a0]/40 text-[11px] font-mono font-bold text-[#eaf5a0] transition-colors"
                      >
                        💬 WhatsApp
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ),
      },
      'drivers-controls': {
        label: 'Board/List Controls & Search',
        node: (
          <div className="glass-card rounded-2xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Board | List Switcher */}
              <div className="inline-flex items-center bg-[#0a0a0c] border border-[#242429] rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('board')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === 'board' ? 'bg-white text-[#0a0a0c]' : 'text-slate-400 hover:text-white'
                    }`}
                >
                  ⫼ Board
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === 'list' ? 'bg-white text-[#0a0a0c]' : 'text-slate-400 hover:text-white'
                    }`}
                >
                  ☰ List
                </button>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'All (21)' },
                  { id: 'primary', label: 'Active Primary (11)' },
                  { id: 'relief', label: 'Shift-B / Relief (10)' },
                ].map((tab) => {
                  const active = driverFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDriverFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold border transition-all cursor-pointer ${active
                        ? 'bg-[#eaf5a0] text-[#0a0a0c] border-[#eaf5a0]'
                        : 'bg-[#0a0a0c] text-slate-400 border-[#242429] hover:text-white'
                        }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative w-full md:w-72">
              <Icon name="search" className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search driver, vehicle, store, tag..."
                className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl pl-8 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#eaf5a0] transition-colors"
              />
            </div>
          </div>
        ),
      },
      'drivers-board': {
        label: '21-Operator Board / List View',
        node:
          viewMode === 'board' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
              {boardColumns.map((col) => (
                <div key={col.id} className="glass-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-[#242429]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${col.dotClass}`} />
                        <h3 className="text-sm font-bold text-white">{col.title}</h3>
                        <span className="px-1.5 py-0.5 rounded-full bg-[#242429] text-[10px] font-mono font-bold text-slate-300 tabular-nums">
                          {col.items.length}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{col.subtitle}</p>
                    </div>
                  </div>
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {col.items.length === 0 ? (
                      <p className="text-xs font-mono text-slate-500 py-6 text-center">No operators in this column.</p>
                    ) : (
                      col.items.map((d) => renderDriverCard(d))
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredDrivers.map((d) => renderDriverCard(d))}
            </div>
          ),
      },
    };

    const orderedDriverIds = sectionOrder.filter((id) => driverSections[id]);

    return (
      <div className="space-y-5">
        {orderedDriverIds.map((secId, idx) => (
          <DraggableSection
            key={secId}
            tabKey="Drivers"
            sectionId={secId}
            label={driverSections[secId].label}
            dragMode={dragMode}
            isFirst={idx === 0}
            isLast={idx === orderedDriverIds.length - 1}
            onMoveSection={onMoveSection}
            onMoveSectionByOffset={onMoveSectionByOffset}
          >
            {driverSections[secId].node}
          </DraggableSection>
        ))}
      </div>
    );
  };


  Object.assign(window.PR.UI, {
    DriversDashboard,
  });
})();
