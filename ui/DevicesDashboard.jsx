// =========================================================================
// [PR] PREMIER ROADWAYS — GPS & Hardware Device Registry View
// =========================================================================
(() => {
  window.PR = window.PR || {};
  window.PR.UI = window.PR.UI || {};
  const { useState, useMemo } = React;
  const { Icon, CaptainBadge } = window.PR.UI;

  // MODULE 3: DEVICES (DevicesDashboard)
  // =========================================================================
  const DevicesDashboard = ({ fleet, highlightedVehicleNo }) => {
    const alertCount = useMemo(
      () => fleet.filter((v) => v.connectionStatus !== 'Connected').length,
      [fleet]
    );

    const handleDownloadCsv = () => {
      const headers = [
        'Model',
        'Vehicle No.',
        'Jio Tag',
        'Store ID',
        'Sim No',
        'Network',
        'Installation Date',
        'Location',
        'GSM',
        'Battery',
        'Connection Status',
        'Device Number (IMEI)',
      ];
      const rows = fleet.map((v) => [
        v.model,
        v.vehicleNo,
        v.jioTag,
        v.storeId,
        v.sim,
        v.network,
        v.installedDate,
        `"${v.location}"`,
        v.gsm,
        v.battery,
        v.connectionStatus,
        `="${v.imei}"`,
      ]);
      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'premier_roadways_devices.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    };

    return (
      <div className="space-y-5">
        <div className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#ef4444]/15 border border-[#ef4444]/35 text-[#ef4444]">
              <Icon name="alert" className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Hardware &amp; GPS Device Registry</h2>
              <p className="text-sm font-mono text-[#ef4444] font-semibold tabular-nums">
                Total Devices On Alert: {alertCount}
              </p>
            </div>
          </div>

          <button
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#eaf5a0] hover:bg-white text-[#0a0a0c] text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer"
          >
            <Icon name="download" className="w-4 h-4" />
            Download CSV Report
          </button>
        </div>

        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0e0e11] text-[11px] uppercase tracking-wider text-slate-400 border-b border-[#242429]">
                  <th className="py-3.5 px-4">Model</th>
                  <th className="py-3.5 px-4">Vehicle No.</th>
                  <th className="py-3.5 px-4">Driver</th>
                  <th className="py-3.5 px-4">Jio Tag</th>
                  <th className="py-3.5 px-4">Store ID</th>
                  <th className="py-3.5 px-4">Sim No / Network</th>
                  <th className="py-3.5 px-4">Installation Date</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">GSM / Battery</th>
                  <th className="py-3.5 px-4">Device Number (IMEI)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242429] text-xs tabular-nums">
                {fleet.map((v) => {
                  const isConnected = v.connectionStatus === 'Connected';
                  const isHighlighted = highlightedVehicleNo === v.vehicleNo;
                  return (
                    <tr
                      key={v.imei}
                      className={`transition-colors ${isHighlighted ? 'bg-[#f59e0b]/15 outline outline-1 outline-[#f59e0b]/70' : 'hover:bg-white/[0.02]'
                        }`}
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-300 whitespace-nowrap">{v.model}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-white whitespace-nowrap">{v.vehicleNo}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-200 whitespace-nowrap">
                        {v.driver}
                        <CaptainBadge driverName={v.driver} />
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#eaf5a0] whitespace-nowrap">{v.jioTag}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-200 whitespace-nowrap">{v.storeId}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">
                        {v.sim} <span className="text-slate-500">({v.network})</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">{v.installedDate}</td>
                      <td className="py-3.5 px-4 text-slate-300 min-w-[220px]">{v.location}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono text-slate-200">
                            {v.gsm} / {v.battery}
                          </span>
                          <span
                            className={`text-[11px] font-bold ${isConnected ? 'text-[#22c55e]' : 'text-[#ef4444]'
                              }`}
                          >
                            ({v.connectionStatus})
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">{v.imei}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };


  Object.assign(window.PR.UI, {
    DevicesDashboard,
  });
})();
