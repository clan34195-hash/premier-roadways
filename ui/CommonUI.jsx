// =========================================================================
// [PR] PREMIER ROADWAYS — Reusable UI Widgets (Icons, Badges, Gauges & Charts)
// =========================================================================
(() => {
  window.PR = window.PR || {};
  window.PR.UI = window.PR.UI || {};
  const { useState, useMemo, useEffect, useRef } = React;
  const { FLEET_DATA, PERF_LABELS } = window.PR.DataStore;

  const CaptainBadge = ({ driverName }) => {
    if (driverName === 'Shashank K') {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#f59e0b]/20 border border-[#f59e0b]/50 text-[9px] font-mono font-bold text-[#f59e0b] ml-1.5 align-middle">
          ★ SHIFT-A
        </span>
      );
    }
    if (driverName === 'Mohammed Salik') {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-[9px] font-mono font-bold text-cyan-300 ml-1.5 align-middle">
          ★ SHIFT-B
        </span>
      );
    }
    return null;
  };

  // =========================================================================
  // INLINE SVG ICONS
  // =========================================================================
  const Icon = ({ name, className = 'w-4 h-4' }) => {
    const paths = {
      dashboard: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
      ),
      trips: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
      ),
      devices: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
      ),
      drivers: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      ),
      diesel: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
      ),
      maintenance: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      ),
      download: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      ),
      alert: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      ),
      menu: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 12h16M4 18h16" />
      ),
      search: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      ),
      layers: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
      ),
      bell: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      ),
      truck: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0zM13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1" />
      ),
      reset: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      ),
      documents: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      ),
    };
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        {paths[name] || paths.dashboard}
      </svg>
    );
  };

  // =========================================================================
  // VISUAL GAUGE COMPONENTS (Speedometer Arc + Liquid-Wave Fuel + Compass)
  // =========================================================================
  const RadialSpeedGauge = ({ speed }) => {
    const maxSpeed = 100;
    const clamped = Math.min(maxSpeed, Math.max(0, Number(speed) || 0));
    // Arc goes from -125 deg to +125 deg (250 deg sweep)
    const angleDeg = -125 + (clamped / maxSpeed) * 250;
    const levelLabel = clamped >= 65 ? 'High' : clamped > 0 ? 'Cruising' : 'Halted';
    const levelColor = clamped >= 65 ? 'text-[#f59e0b] bg-[#f59e0b]/15 border-[#f59e0b]/30' : clamped > 0 ? 'text-[#22c55e] bg-[#22c55e]/15 border-[#22c55e]/30' : 'text-[#ef4444] bg-[#ef4444]/15 border-[#ef4444]/30';

    return (
      <div className="bg-[#0e0e11]/90 border border-[#242429] rounded-xl p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-medium text-slate-400">Speed</span>
          <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${levelColor}`}>
            {levelLabel}
          </span>
        </div>
        <div className="relative w-full flex flex-col items-center justify-center">
          <svg viewBox="0 0 120 82" className="w-28 h-20 overflow-visible">
            <defs>
              <linearGradient id="speedArcGrad" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#22c55e" />
                <stop offset="55%" stopColor="#eaf5a0" />
                <stop offset="85%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#ef4444" />
              </linearGradient>
            </defs>
            {/* Background Track Arc */}
            <path
              d="M 22 68 A 46 46 0 1 1 98 68"
              fill="none"
              stroke="#242429"
              strokeWidth="7"
              strokeLinecap="round"
            />
            {/* Colored Gauge Arc */}
            <path
              d="M 22 68 A 46 46 0 1 1 98 68"
              fill="none"
              stroke="url(#speedArcGrad)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray="195"
              strokeDashoffset={195 - (clamped / maxSpeed) * 195}
              style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
            />
            {/* Rotating Needle */}
            <g transform="translate(60, 54)">
              <g
                style={{
                  transform: `rotate(${angleDeg}deg)`,
                  transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
                  willChange: 'transform',
                }}
              >
                <polygon points="-2,4 0,-36 2,4" fill="#f8fafc" />
                <circle cx="0" cy="0" r="4.5" fill="#eaf5a0" stroke="#0a0a0c" strokeWidth="1.5" />
              </g>
            </g>
            {/* Scale markers */}
            <text x="16" y="77" fill="#64748b" fontSize="7" fontFamily="JetBrains Mono">0</text>
            <text x="54" y="13" fill="#64748b" fontSize="7" fontFamily="JetBrains Mono">50</text>
            <text x="95" y="77" fill="#64748b" fontSize="7" fontFamily="JetBrains Mono">100</text>
          </svg>
          <div className="-mt-1 text-center tabular-nums">
            <span className="text-sm font-mono font-extrabold text-white">{clamped}</span>
            <span className="text-[10px] font-mono text-slate-400 ml-1">km/h</span>
          </div>
        </div>
      </div>
    );
  };

  const LiquidFuelGauge = ({ fuel, avgMileage }) => {
    const pct = Math.min(100, Math.max(0, Math.round((fuel / 70) * 100)));
    const isLow = fuel < 30;
    const fillTopY = 100 - pct; // SVG viewBox 0..100
    const estRange = Math.round(fuel * (avgMileage || 13.0));

    return (
      <div className="bg-[#0e0e11]/90 border border-[#242429] rounded-xl p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-medium text-slate-400">Fuel level</span>
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${isLow
              ? 'bg-[#f59e0b]/15 text-[#f59e0b] border-[#f59e0b]/35'
              : 'bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/35'
              }`}
          >
            {pct}%
          </span>
        </div>
        <div className="flex items-center justify-center py-0.5">
          <div className="relative w-20 h-20 rounded-full border-2 border-[#2a2a32] bg-[#0a0a0c] overflow-hidden flex flex-col items-center justify-center shadow-inner">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <g
                style={{
                  transform: `translateY(${fillTopY}px)`,
                  transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <path
                  d="M 0 6 Q 25 0 50 6 T 100 6 T 150 6 T 200 6 V 120 H 0 Z"
                  fill={isLow ? 'rgba(245, 158, 11, 0.72)' : 'rgba(234, 245, 160, 0.48)'}
                  className="animate-liquid-wave"
                />
              </g>
            </svg>
            <div className="relative z-10 text-center tabular-nums">
              <div className="text-xs font-mono font-extrabold text-white drop-shadow">{fuel.toFixed(1)} L</div>
              <div className="text-[9px] font-mono text-slate-300 drop-shadow">{estRange} km</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const MapCompassWidget = ({ speed }) => {
    const heading = speed > 0 ? 315 : 0; // Subtle NW corridor orientation matching reference
    return (
      <div
        className="w-16 h-16 rounded-full bg-[#141417]/90 border border-[#2c2c34] backdrop-blur-md shadow-2xl flex items-center justify-center pointer-events-none select-none"
        title="Bengaluru Corridor Heading"
      >
        <svg viewBox="0 0 64 64" className="w-14 h-14">
          <circle cx="32" cy="32" r="28" fill="none" stroke="#242429" strokeWidth="1" />
          <circle cx="32" cy="32" r="22" fill="none" stroke="#2a2a32" strokeDasharray="2 3" strokeWidth="1" />
          <text x="32" y="10" textAnchor="middle" fill="#eaf5a0" fontSize="6.5" fontWeight="bold" fontFamily="JetBrains Mono">NW</text>
          <text x="55" y="34" textAnchor="middle" fill="#64748b" fontSize="5.5" fontFamily="JetBrains Mono">E</text>
          <text x="32" y="59" textAnchor="middle" fill="#64748b" fontSize="5.5" fontFamily="JetBrains Mono">S</text>
          <text x="9" y="34" textAnchor="middle" fill="#64748b" fontSize="5.5" fontFamily="JetBrains Mono">W</text>
          <g transform={`translate(32, 32) rotate(${heading})`}>
            <polygon points="0,-14 3.5,0 0,3 -3.5,0" fill="#ef4444" />
            <polygon points="0,14 3.5,0 0,-3 -3.5,0" fill="#94a3b8" />
            <circle cx="0" cy="0" r="2.2" fill="#f8fafc" />
          </g>
        </svg>
      </div>
    );
  };

  // =========================================================================
  // INTERACTIVE ON-TIME DELIVERY PERFORMANCE SVG AREA CHART (Daily / Weekly)
  // =========================================================================

  const PerformanceAreaChart = ({ selectedVehicle, isSimulating }) => {
    const [viewMode, setViewMode] = useState('weekly'); // 'daily' | 'weekly'
    const [hoveredIdx, setHoveredIdx] = useState(null);

    const fallbackVeh = useMemo(
      () => FLEET_DATA.find((v) => v.vehicleNo === selectedVehicle?.vehicleNo) || FLEET_DATA[0],
      [selectedVehicle?.vehicleNo]
    );

    const rawBaseSeries = useMemo(() => {
      const baseArr =
        viewMode === 'daily'
          ? selectedVehicle?.dailyPerformance || fallbackVeh.dailyPerformance
          : selectedVehicle?.weeklyPerformance || fallbackVeh.weeklyPerformance;
      return Array.isArray(baseArr) && baseArr.length === 7 ? baseArr : [94.0, 95.1, 94.6, 95.8, 96.2, 94.9, 95.5];
    }, [selectedVehicle, fallbackVeh, viewMode]);

    const targetValues = useMemo(() => {
      return rawBaseSeries.map((val, idx) => {
        if (!isSimulating || idx !== rawBaseSeries.length - 1) return Number(val);
        const etaStr = String(selectedVehicle?.eta || '');
        const etaBias = etaStr === 'Delayed' ? -0.9 : etaStr.startsWith('-') ? 0.65 : 0.25;
        const wave = Math.sin((Number(selectedVehicle?.progress) || 0) * 0.28) * 0.55;
        return Math.min(99.5, Math.max(88.0, +(Number(val) + etaBias + wave).toFixed(1)));
      });
    }, [rawBaseSeries, isSimulating, selectedVehicle?.eta, selectedVehicle?.progress]);

    const [animatedVals, setAnimatedVals] = useState(targetValues);
    const animFromRef = useRef(targetValues);
    const rafRef = useRef(null);

    useEffect(() => {
      if (typeof requestAnimationFrame === 'undefined') {
        setAnimatedVals(targetValues);
        animFromRef.current = targetValues;
        return;
      }
      const startVals = Array.isArray(animFromRef.current) && animFromRef.current.length === 7
        ? animFromRef.current
        : targetValues;
      const startTime = performance.now();
      const duration = isSimulating ? 260 : 380;

      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      const step = (now) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const interpolated = targetValues.map((target, idx) => {
          const from = Number(startVals[idx] ?? target);
          return +(from + (target - from) * eased).toFixed(2);
        });
        animFromRef.current = interpolated;
        setAnimatedVals(interpolated);
        if (t < 1) {
          rafRef.current = requestAnimationFrame(step);
        }
      };
      rafRef.current = requestAnimationFrame(step);

      return () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
      };
    }, [targetValues, isSimulating]);

    const labels = PERF_LABELS[viewMode];
    const avgPct = useMemo(() => {
      const sum = targetValues.reduce((acc, v) => acc + v, 0);
      return (sum / targetValues.length).toFixed(1);
    }, [targetValues]);

    const CHART_W = 360;
    const CHART_H = 168;
    const PAD_L = 32;
    const PAD_R = 14;
    const PAD_T = 16;
    const PAD_B = 26;
    const PLOT_W = CHART_W - PAD_L - PAD_R;
    const PLOT_H = CHART_H - PAD_T - PAD_B;
    const Y_MIN = 84;
    const Y_MAX = 100;

    const points = animatedVals.map((val, i) => {
      const x = PAD_L + (i / (labels.length - 1)) * PLOT_W;
      const clamped = Math.min(Y_MAX, Math.max(Y_MIN, val));
      const y = PAD_T + PLOT_H - ((clamped - Y_MIN) / (Y_MAX - Y_MIN)) * PLOT_H;
      const exactVal = Number(targetValues[i] ?? val);
      const totalTrips = selectedVehicle?.tripsCompleted || 120;
      const tripsCount =
        viewMode === 'weekly'
          ? Math.max(8, Math.round(totalTrips / 7 + (exactVal - 94) * 0.9 + ((i % 3) - 1) * 2))
          : Math.max(2, Math.round(totalTrips / 28 + (exactVal - 93) * 0.35 + (i >= 2 && i <= 5 ? 2 : 0)));
      return {
        idx: i,
        x,
        y,
        label: labels[i],
        onTime: exactVal,
        delayed: Math.max(0, +(100 - exactVal).toFixed(1)),
        trips: tripsCount,
      };
    });

    const buildSmoothPaths = (pts) => {
      if (!pts.length) return { linePath: '', areaPath: '' };
      let linePath = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const cx = ((p0.x + p1.x) / 2).toFixed(2);
        linePath += ` C ${cx} ${p0.y.toFixed(2)}, ${cx} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
      }
      const bottomY = (PAD_T + PLOT_H).toFixed(2);
      const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(2)} ${bottomY} L ${pts[0].x.toFixed(2)} ${bottomY} Z`;
      return { linePath, areaPath };
    };

    const { linePath, areaPath } = buildSmoothPaths(points);
    const hoveredPt = hoveredIdx !== null && points[hoveredIdx] ? points[hoveredIdx] : null;
    const yGridTicks = [100, 96, 92, 88, 84];

    return (
      <div className="glass-card rounded-2xl p-5 flex flex-col justify-between h-[360px]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white">On-Time Delivery Performance</h3>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate font-mono">
              {selectedVehicle?.vehicleNo} • {selectedVehicle?.driver}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Daily | Weekly Toggle Pill */}
            <div className="inline-flex items-center bg-[#0e0e11] border border-[#242429] rounded-full p-0.5">
              {['daily', 'weekly'].map((mode) => {
                const isModeActive = viewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setViewMode(mode);
                      setHoveredIdx(null);
                    }}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold capitalize transition-all duration-200 cursor-pointer ${isModeActive
                      ? 'bg-[#fbbf24] text-[#0a0a0c] shadow-[0_0_10px_rgba(251,191,36,0.35)]'
                      : 'text-slate-400 hover:text-white'
                      }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            {/* Dynamic % AVG Badge */}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#6366f1]/15 border border-[#6366f1]/40 text-[11px] font-mono font-bold text-[#a5b4fc] tabular-nums">
              {isSimulating && <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />}
              {avgPct}% AVG
            </span>
          </div>
        </div>

        <div
          className="flex-1 mt-3 flex flex-col justify-end relative select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {/* Interactive Dark Hover Tooltip */}
          {hoveredPt && (
            <div
              className="pointer-events-none absolute top-0 z-20 px-3 py-2 rounded-xl bg-[#0e0e11]/95 border border-[#fbbf24]/45 backdrop-blur-md shadow-[0_12px_28px_rgba(0,0,0,0.85)] text-[10px] font-mono tabular-nums min-w-[152px]"
              style={{
                left: `${(hoveredPt.x / CHART_W) * 100}%`,
                transform:
                  hoveredIdx <= 1
                    ? 'translateX(-12%)'
                    : hoveredIdx >= 5
                      ? 'translateX(-88%)'
                      : 'translateX(-50%)',
              }}
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-1 mb-1">
                <span className="font-bold text-[#fef08a]">{hoveredPt.label}</span>
                <span className="text-slate-400">{selectedVehicle?.vehicleNo}</span>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400">On-Time:</span>
                  <strong className="text-[#22c55e]">{hoveredPt.onTime.toFixed(1)}%</strong>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400">Delayed:</span>
                  <strong className="text-[#fbbf24]">{hoveredPt.delayed.toFixed(1)}%</strong>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400">Trips Completed:</span>
                  <strong className="text-white">{hoveredPt.trips}</strong>
                </div>
              </div>
            </div>
          )}

          <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} className="w-full h-56 overflow-visible">
            <defs>
              <linearGradient id="perfAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.62" />
                <stop offset="70%" stopColor="#2dd4bf" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines (84% - 100%) */}
            {yGridTicks.map((tick) => {
              const gy = PAD_T + PLOT_H - ((tick - Y_MIN) / (Y_MAX - Y_MIN)) * PLOT_H;
              return (
                <g key={tick}>
                  <line x1={PAD_L} y1={gy} x2={CHART_W - PAD_R} y2={gy} stroke="#242429" strokeWidth="1" />
                  <text x="0" y={gy + 3} fill="#64748b" fontSize="8" fontFamily="JetBrains Mono">
                    {tick}%
                  </text>
                </g>
              );
            })}

            {/* Smooth Area & Curve */}
            <path d={areaPath} fill="url(#perfAreaGrad)" />
            <path
              d={linePath}
              fill="none"
              stroke="#818cf8"
              strokeWidth="2.3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Hover vertical guide line */}
            {hoveredPt && (
              <line
                x1={hoveredPt.x}
                y1={PAD_T}
                x2={hoveredPt.x}
                y2={PAD_T + PLOT_H}
                stroke="#fbbf24"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity="0.8"
              />
            )}

            {/* Data Points + Invisible Wide Hover Hit Zones */}
            {points.map((pt) => {
              const isHovered = hoveredIdx === pt.idx;
              const isLiveTail = isSimulating && pt.idx === points.length - 1;
              const hitW = PLOT_W / (points.length - 1);
              return (
                <g key={pt.label}>
                  {(isHovered || isLiveTail) && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 9 : 7}
                      fill={isHovered ? '#fbbf24' : '#22c55e'}
                      fillOpacity="0.24"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 4.5 : isLiveTail ? 3.5 : 2.6}
                    fill={isHovered ? '#fef08a' : isLiveTail ? '#22c55e' : '#a5b4fc'}
                    stroke="#0a0a0c"
                    strokeWidth="1.4"
                    style={{ transition: 'r 0.15s ease, fill 0.15s ease' }}
                  />
                  <text
                    x={pt.x}
                    y={CHART_H - 6}
                    textAnchor="middle"
                    fill={isHovered ? '#fef08a' : '#64748b'}
                    fontSize="8.2"
                    fontWeight={isHovered ? '700' : '400'}
                    fontFamily="JetBrains Mono"
                  >
                    {pt.label}
                  </text>
                  <rect
                    x={pt.x - hitW / 2}
                    y={PAD_T - 4}
                    width={hitW}
                    height={PLOT_H + PAD_B}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(pt.idx)}
                    onClick={() => setHoveredIdx(pt.idx)}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    );
  };


  // =========================================================================
  // DRAG MODE WRAPPER (Handle-Only Reordering — Safe With Maps & File Drops)
  // =========================================================================
  const PR_DRAG_MIME = 'application/x-pr-section-id';
  let activeDragMeta = { tabKey: null, sectionId: null };

  const DraggableSection = ({
    tabKey,
    sectionId,
    label,
    dragMode = false,
    isFirst = false,
    isLast = false,
    onMoveSection,
    onMoveSectionByOffset,
    children,
  }) => {
    const wrapperRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dropPos, setDropPos] = useState(null); // 'before' | 'after' | null

    if (!dragMode) {
      return <>{children}</>;
    }

    const isOurDrag = (e) => {
      if (activeDragMeta.tabKey === tabKey && activeDragMeta.sectionId) return true;
      try {
        return e.dataTransfer && Array.from(e.dataTransfer.types || []).includes(PR_DRAG_MIME);
      } catch (err) {
        return false;
      }
    };

    const handleDragStart = (e) => {
      activeDragMeta = { tabKey, sectionId };
      try {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData(PR_DRAG_MIME, `${tabKey}:${sectionId}`);
        e.dataTransfer.setData('text/plain', `${tabKey}:${sectionId}`);
        if (wrapperRef.current && typeof e.dataTransfer.setDragImage === 'function') {
          e.dataTransfer.setDragImage(wrapperRef.current, 28, 18);
        }
      } catch (err) {
        // Ignore browsers restricting custom drag image/types
      }
      setIsDragging(true);
    };

    const handleDragOver = (e) => {
      if (!isOurDrag(e)) return;
      e.preventDefault();
      e.stopPropagation();
      if (activeDragMeta.sectionId === sectionId) {
        setDropPos(null);
        return;
      }
      try {
        e.dataTransfer.dropEffect = 'move';
      } catch (err) {}
      const rect = e.currentTarget.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      setDropPos(e.clientY < midY ? 'before' : 'after');
    };

    const handleDragLeave = (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) {
        setDropPos(null);
      }
    };

    const handleDrop = (e) => {
      if (!isOurDrag(e)) return;
      e.preventDefault();
      e.stopPropagation();
      const fromId = activeDragMeta.sectionId;
      const position = dropPos || 'after';
      setDropPos(null);
      setIsDragging(false);
      activeDragMeta = { tabKey: null, sectionId: null };
      if (fromId && fromId !== sectionId && onMoveSection) {
        onMoveSection(tabKey, fromId, sectionId, position);
      }
    };

    const handleDragEnd = () => {
      setIsDragging(false);
      setDropPos(null);
      activeDragMeta = { tabKey: null, sectionId: null };
    };

    return (
      <div
        ref={wrapperRef}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`drag-section-wrapper is-drag-mode ${isDragging ? 'is-dragging' : ''}`}
      >
        {dropPos === 'before' && <div className="drag-drop-indicator" />}
        <div
          draggable={true}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          className="drag-handle-bar"
          title={`Drag handle to reorder ${label}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs leading-none tracking-tighter">⋮⋮</span>
            <span className="truncate">{label}</span>
          </div>
          <div
            className="flex items-center gap-1 flex-shrink-0"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={isFirst}
              onClick={() => onMoveSectionByOffset && onMoveSectionByOffset(tabKey, sectionId, -1)}
              className="drag-nudge-btn"
              title="Move section up"
              aria-label={`Move ${label} up`}
            >
              ↑
            </button>
            <button
              type="button"
              disabled={isLast}
              onClick={() => onMoveSectionByOffset && onMoveSectionByOffset(tabKey, sectionId, 1)}
              className="drag-nudge-btn"
              title="Move section down"
              aria-label={`Move ${label} down`}
            >
              ↓
            </button>
          </div>
        </div>
        <div>{children}</div>
        {dropPos === 'after' && <div className="drag-drop-indicator" />}
      </div>
    );
  };

  Object.assign(window.PR.UI, {
    CaptainBadge,
    Icon,
    RadialSpeedGauge,
    LiquidFuelGauge,
    MapCompassWidget,
    PerformanceAreaChart,
    DraggableSection,
  });
})();
