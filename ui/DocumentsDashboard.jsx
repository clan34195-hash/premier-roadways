// =========================================================================
// [PR] PREMIER ROADWAYS — Vehicle Documents & Permit Vault (DL, RC, Permit, Insurance)
// =========================================================================
(() => {
  window.PR = window.PR || {};
  window.PR.UI = window.PR.UI || {};
  const { useState, useMemo, useRef } = React;
  const { DOC_CATEGORIES, DEFAULT_INSURERS } = window.PR.DataStore;
  const { formatFileSize, getDocExpiryInfo, getVehicleDocReadiness } = window.PR.Utils;
  const { Icon, CaptainBadge, DraggableSection } = window.PR.UI;

  const DocumentsDashboard = ({
    fleet,
    selectedVehicle,
    onSelectVehicle,
    vehicleDocs,
    onSaveDocument,
    onDeleteDocument,
    globalSearch,
    dragMode = false,
    sectionOrder = ['docs-header', 'docs-selector', 'docs-workspace'],
    onMoveSection,
    onMoveSectionByOffset,
  }) => {
    const [docType, setDocType] = useState('Driving License');
    const [docNumber, setDocNumber] = useState('');
    const [insurer, setInsurer] = useState('');
    const [expiryDate, setExpiryDate] = useState('2028-06-30');
    const [notes, setNotes] = useState('');
    const [attachedFile, setAttachedFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [previewDoc, setPreviewDoc] = useState(null);
    const fileInputRef = useRef(null);

    const currentDocs = vehicleDocs[selectedVehicle.vehicleNo] || [];
    const currentReadiness = getVehicleDocReadiness(currentDocs);

    const filteredFleet = useMemo(() => {
      const q = (globalSearch || '').trim().toLowerCase();
      if (!q) return fleet;
      return fleet.filter(
        (v) =>
          v.vehicleNo.toLowerCase().includes(q) ||
          v.driver.toLowerCase().includes(q) ||
          v.storeId.toLowerCase().includes(q)
      );
    }, [fleet, globalSearch]);

    const complianceSummary = useMemo(() => {
      let compliant = 0;
      let expiring = 0;
      let actionNeeded = 0;
      fleet.forEach((v) => {
        const r = getVehicleDocReadiness(vehicleDocs[v.vehicleNo] || []);
        if (r.status === 'Compliant') compliant++;
        else if (r.status === 'Expiring Soon') expiring++;
        else actionNeeded++;
      });
      return { compliant, expiring, actionNeeded };
    }, [fleet, vehicleDocs]);

    const handleProcessFile = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const rawUrl = typeof reader.result === 'string' ? reader.result : null;
        setAttachedFile({
          fileName: file.name,
          fileType: file.type || 'application/octet-stream',
          fileSize: formatFileSize(file.size),
          fileDataUrl: file.size <= 1.8 * 1024 * 1024 ? rawUrl : null,
          tooLargeForStorage: file.size > 1.8 * 1024 * 1024,
        });
      };
      reader.readAsDataURL(file);
    };

    const handleDrop = (e) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleProcessFile(file);
    };

    const handleQuickAttachSample = () => {
      const labelShort =
        docType === 'Driving License'
          ? 'DL'
          : docType === 'Vehicle RC'
            ? 'RC'
            : docType === 'Vehicle Insurance'
              ? 'INS'
              : 'PERMIT';
      const svgCert = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="440" viewBox="0 0 760 440">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#141417"/></linearGradient>
        </defs>
        <rect width="760" height="440" rx="18" fill="url(#bg)" stroke="#fbbf24" stroke-width="3"/>
        <rect x="20" y="20" width="720" height="400" rx="12" fill="none" stroke="#334155" stroke-dasharray="6 4"/>
        <text x="48" y="68" fill="#fbbf24" font-family="monospace" font-size="18" font-weight="bold">[PR] PREMIER ROADWAYS • DIGITAL COMPLIANCE SCAN</text>
        <text x="48" y="108" fill="#ffffff" font-family="sans-serif" font-size="26" font-weight="bold">${docType.toUpperCase()} (${labelShort})</text>
        <line x1="48" y1="128" x2="712" y2="128" stroke="#334155"/>
        <text x="48" y="175" fill="#94a3b8" font-family="monospace" font-size="15">VEHICLE NO:</text>
        <text x="230" y="175" fill="#fef08a" font-family="monospace" font-size="18" font-weight="bold">${selectedVehicle.vehicleNo}</text>
        <text x="48" y="218" fill="#94a3b8" font-family="monospace" font-size="15">DRIVER:</text>
        <text x="230" y="218" fill="#ffffff" font-family="sans-serif" font-size="17" font-weight="bold">${selectedVehicle.driver}</text>
        <text x="48" y="261" fill="#94a3b8" font-family="monospace" font-size="15">DOC NUMBER:</text>
        <text x="230" y="261" fill="#22c55e" font-family="monospace" font-size="17" font-weight="bold">${(docNumber || selectedVehicle.vehicleNo + '-' + labelShort).replace(/\u003c|\u003e|\u0026/g, '')}</text>
        <text x="48" y="304" fill="#94a3b8" font-family="monospace" font-size="15">VALID UNTIL:</text>
        <text x="230" y="304" fill="#fbbf24" font-family="monospace" font-size="17" font-weight="bold">${expiryDate || '2028-06-30'}</text>
        <text x="48" y="347" fill="#94a3b8" font-family="monospace" font-size="15">CORRIDOR:</text>
        <text x="230" y="347" fill="#cbd5e1" font-family="monospace" font-size="15">${selectedVehicle.storeId} • ${selectedVehicle.origin} -> ${selectedVehicle.destination}</text>
        <rect x="550" y="295" width="145" height="48" rx="8" fill="#22c55e" fill-opacity="0.18" stroke="#22c55e"/>
        <text x="622" y="325" text-anchor="middle" fill="#22c55e" font-family="monospace" font-size="15" font-weight="bold">VERIFIED COPY</text>
      </svg>`;
      const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgCert)}`;
      setAttachedFile({
        fileName: `${labelShort}_${selectedVehicle.vehicleNo}_SCAN.svg`,
        fileType: 'image/svg+xml',
        fileSize: '3.2 KB',
        fileDataUrl: dataUrl,
        tooLargeForStorage: false,
      });
    };

    const handleSubmit = (e) => {
      e.preventDefault();
      const prefix =
        docType === 'Driving License'
          ? 'DL'
          : docType === 'Vehicle RC'
            ? 'RC'
            : docType === 'Vehicle Insurance'
              ? 'INS'
              : 'PRM';
      const cleanDocNo = docNumber.trim() || `${selectedVehicle.vehicleNo}-${prefix}`;
      const cleanInsurer = docType === 'Vehicle Insurance' ? (insurer.trim() || 'ICICI Lombard Commercial') : undefined;
      const newDoc = {
        id: `doc-${Date.now()}`,
        docType,
        docNumber: cleanDocNo,
        ...(cleanInsurer ? { insurer: cleanInsurer } : {}),
        expiryDate: expiryDate || '2028-06-30',
        notes:
          notes.trim() ||
          (cleanInsurer
            ? `Comprehensive Policy (${cleanInsurer}) for ${selectedVehicle.vehicleNo} (${selectedVehicle.driver})`
            : `Verified for ${selectedVehicle.vehicleNo} (${selectedVehicle.driver})`),
        fileName: attachedFile ? attachedFile.fileName : `${prefix}_${selectedVehicle.vehicleNo}.digital`,
        fileType: attachedFile ? attachedFile.fileType : 'certificate/digital',
        fileSize: attachedFile ? attachedFile.fileSize : 'Digital Record',
        fileDataUrl: attachedFile ? attachedFile.fileDataUrl : null,
        updatedAt: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      };
      onSaveDocument(selectedVehicle.vehicleNo, newDoc);
      setDocNumber('');
      setInsurer('');
      setNotes('');
      setAttachedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleDownloadDoc = (doc) => {
      if (doc.fileDataUrl) {
        const link = document.createElement('a');
        link.href = doc.fileDataUrl;
        link.setAttribute('download', doc.fileName || `${doc.docNumber}.file`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }
      const summaryText = [
        '[PR] PREMIER ROADWAYS — COMPLIANCE DOCUMENT RECORD',
        '====================================================',
        `Document Type : ${doc.docType}`,
        `Document No.  : ${doc.docNumber}`,
        ...(doc.insurer ? [`Insurer       : ${doc.insurer}`] : []),
        `Vehicle No.   : ${selectedVehicle.vehicleNo} (${selectedVehicle.type})`,
        `Driver        : ${selectedVehicle.driver} (${selectedVehicle.role || 'Primary'})`,
        `Store ID      : ${selectedVehicle.storeId}`,
        `Expiry Date   : ${doc.expiryDate}`,
        `Updated On    : ${doc.updatedAt}`,
        `Notes         : ${doc.notes}`,
      ].join('\n');
      const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${doc.docType.replace(/\s+/g, '_')}_${selectedVehicle.vehicleNo}.txt`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    };

    const statusBadgeClass = (tone) => {
      if (tone === 'rose') return 'bg-[#ef4444]/15 text-[#ef4444] border-[#ef4444]/40';
      if (tone === 'amber') return 'bg-[#f59e0b]/15 text-[#fbbf24] border-[#f59e0b]/40';
      return 'bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/40';
    };

    const docSections = {
      'docs-header': {
        label: 'Documents Compliance Header',
        node: (
          <div className="glass-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                Vehicle Documents &amp; Permit Vault
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 font-mono">
                [PR] PREMIER ROADWAYS • Driving License, Vehicle RC, Permit &amp; Insurance Registry (11 Units)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tabular-nums">
              <span className="px-3 py-1 rounded-full bg-[#22c55e]/15 border border-[#22c55e]/35 text-[#22c55e] font-bold">
                Compliant: {complianceSummary.compliant}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#f59e0b]/15 border border-[#f59e0b]/35 text-[#fbbf24] font-bold">
                Expiring Soon: {complianceSummary.expiring}
              </span>
              {complianceSummary.actionNeeded > 0 && (
                <span className="px-3 py-1 rounded-full bg-[#ef4444]/15 border border-[#ef4444]/35 text-[#ef4444] font-bold">
                  Action Needed: {complianceSummary.actionNeeded}
                </span>
              )}
            </div>
          </div>
        ),
      },
      'docs-selector': {
        label: '11-Vehicle Compliance Selector',
        node: (
          <div className="glass-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Select Fleet Vehicle ({filteredFleet.length} / 11 Units)
              </span>
              <span className="text-[11px] font-mono text-[#fef08a]">
                Active: {selectedVehicle.vehicleNo} • {currentReadiness.status} ({currentReadiness.count}/{currentReadiness.total})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 max-h-[250px] overflow-y-auto pr-1">
              {filteredFleet.map((v) => {
                const isSelected = v.vehicleNo === selectedVehicle.vehicleNo;
                const r = getVehicleDocReadiness(vehicleDocs[v.vehicleNo] || []);
                return (
                  <button
                    key={v.vehicleNo}
                    type="button"
                    onClick={() => onSelectVehicle(v)}
                    className={`text-left p-3 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-between gap-2 ${isSelected
                      ? 'bg-[#fbbf24]/15 border-[#fbbf24]/70 shadow-[0_0_16px_rgba(251,191,36,0.16)]'
                      : 'bg-[#0e0e11] border-[#242429] hover:border-slate-600'
                      }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-extrabold text-white">{v.vehicleNo}</span>
                        <span className="text-[10px] font-mono text-slate-400">· {v.storeId}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 truncate mt-0.5">
                        {v.driver}
                        <CaptainBadge driverName={v.driver} />
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full border text-[9px] font-mono font-bold flex-shrink-0 ${statusBadgeClass(r.tone)}`}>
                      {r.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ),
      },
      'docs-workspace': {
        label: 'Upload & View Documents Workspace',
        node: (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Column: Upload Documents */}
            <div className="lg:col-span-5 glass-card rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-[#242429] pb-3">
                <div>
                  <h3 className="text-sm font-bold text-white">Upload Documents</h3>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                    Target: <span className="text-[#fef08a] font-bold">{selectedVehicle.vehicleNo}</span> ({selectedVehicle.driver})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleQuickAttachSample}
                  className="px-2.5 py-1 rounded-lg bg-[#0e0e11] hover:bg-[#242429] border border-[#242429] text-[10px] font-mono text-[#fbbf24] cursor-pointer"
                  title="Generate & attach digital certificate scan preview"
                >
                  + Sample Scan
                </button>
              </div>

              {/* Drag & Drop / File Picker Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                className={`rounded-xl border-2 border-dashed p-5 text-center transition-all cursor-pointer ${isDragging
                  ? 'border-[#fbbf24] bg-[#fbbf24]/10'
                  : 'border-[#2c2c34] bg-[#0e0e11] hover:border-[#fbbf24]/60'
                  }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf,.txt,.doc,.docx"
                  onChange={(e) => handleProcessFile(e.target.files && e.target.files[0])}
                  className="hidden"
                />
                {attachedFile ? (
                  <div className="space-y-2">
                    {attachedFile.fileDataUrl && attachedFile.fileType.startsWith('image/') && (
                      <img
                        src={attachedFile.fileDataUrl}
                        alt="Attached preview"
                        className="max-h-24 mx-auto rounded-lg border border-[#242429] object-contain"
                      />
                    )}
                    <p className="text-xs font-mono font-bold text-[#22c55e] truncate">{attachedFile.fileName}</p>
                    <p className="text-[10px] font-mono text-slate-400">
                      {attachedFile.fileSize} • Click or drop to replace
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="w-9 h-9 mx-auto rounded-full bg-[#141417] border border-[#242429] flex items-center justify-center text-[#fbbf24]">
                      <Icon name="documents" className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-white">
                      Drop DL, RC, Permit, or Insurance scan here, or <span className="text-[#fbbf24] underline">browse</span>
                    </p>
                    <p className="text-[10px] font-mono text-slate-500">
                      Supports PNG, JPG, SVG, PDF up to 1.8 MB (persisted in localStorage)
                    </p>
                  </div>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                    Document Type
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-xs font-mono font-semibold text-white focus:outline-none focus:border-[#fbbf24]"
                  >
                    {DOC_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                      {docType === 'Vehicle Insurance' ? 'Policy Number' : 'Document Number'}
                    </label>
                    <input
                      type="text"
                      value={docNumber}
                      onChange={(e) => setDocNumber(e.target.value)}
                      placeholder={
                        docType === 'Driving License'
                          ? 'KA03-2019-004120'
                          : docType === 'Vehicle RC'
                            ? selectedVehicle.vehicleNo
                            : docType === 'Vehicle Insurance'
                              ? 'POL-PR-2026-810'
                              : 'KA-LCV-PRM-2026'
                      }
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-[#fbbf24]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                      Expiry Date
                    </label>
                    <input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      required
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#fbbf24]"
                    />
                  </div>
                </div>

                {docType === 'Vehicle Insurance' && (
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                      Insurer / Provider
                    </label>
                    <input
                      type="text"
                      value={insurer}
                      onChange={(e) => setInsurer(e.target.value)}
                      placeholder="e.g., ICICI Lombard Commercial, HDFC ERGO, Tata AIG"
                      className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#fbbf24]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                    Notes / Endorsements
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Commercial LCV verified by Karnataka RTO, valid across Bengaluru hubs..."
                    className="w-full bg-[#0a0a0c] border border-[#242429] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#fbbf24]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-[#fbbf24] hover:bg-[#fef08a] text-[#0a0a0c] text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Upload &amp; Save Document
                </button>
              </form>
            </div>

            {/* Right Column: View Documents (4 Core Categories) */}
            <div className="lg:col-span-7 glass-card rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242429] pb-3">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    View Documents — {selectedVehicle.vehicleNo}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                    Assigned Driver: {selectedVehicle.driver}
                    <CaptainBadge driverName={selectedVehicle.driver} />
                    <span className="ml-1.5">• Store {selectedVehicle.storeId}</span>
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full border text-[11px] font-mono font-bold ${statusBadgeClass(currentReadiness.tone)}`}>
                  {currentReadiness.status} ({currentReadiness.count}/{currentReadiness.total} Core)
                </span>
              </div>

              <div className="space-y-4">
                {DOC_CATEGORIES.map((category) => {
                  const categoryDocs = currentDocs.filter((d) => d.docType === category);
                  const categorySubtitle =
                    category === 'Driving License'
                      ? `Linked Driver: ${selectedVehicle.driver}`
                      : category === 'Vehicle RC'
                        ? `Registration: ${selectedVehicle.vehicleNo} • 8FT (${selectedVehicle.model})`
                        : category === 'Vehicle Insurance'
                          ? `Commercial Motor Policy • ${selectedVehicle.vehicleNo} (${selectedVehicle.type})`
                          : `Commercial LCV Permit • ${selectedVehicle.origin} → ${selectedVehicle.destination}`;

                  return (
                    <div key={category} className="rounded-xl bg-[#0e0e11] border border-[#242429] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[#fef08a]">
                            {category}
                          </h4>
                          <p className="text-[11px] font-mono text-slate-400">{categorySubtitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDocType(category)}
                          className="px-2.5 py-1 rounded-lg bg-[#141417] hover:bg-[#242429] border border-[#242429] text-[10px] font-mono text-slate-200 cursor-pointer"
                        >
                          + Update {category.split(' ').pop()}
                        </button>
                      </div>

                      {categoryDocs.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-[#242429] p-3 text-center text-xs font-mono text-slate-500">
                          No {category} uploaded for {selectedVehicle.vehicleNo}. Use the left panel to upload.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {categoryDocs.map((doc) => {
                            const expInfo = getDocExpiryInfo(doc.expiryDate);
                            return (
                              <div
                                key={doc.id}
                                onClick={() => setPreviewDoc(doc)}
                                className="rounded-xl bg-[#141417] border border-[#242429] hover:border-[#fbbf24]/50 p-3.5 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="flex items-start gap-3 min-w-0">
                                  {doc.fileDataUrl && doc.fileType && doc.fileType.startsWith('image/') ? (
                                    <img
                                      src={doc.fileDataUrl}
                                      alt={doc.docType}
                                      className="w-12 h-12 rounded-lg object-cover border border-[#242429] flex-shrink-0"
                                    />
                                  ) : (
                                    <div className="w-12 h-12 rounded-lg bg-[#0a0a0c] border border-[#242429] flex items-center justify-center text-[#fbbf24] flex-shrink-0">
                                      <Icon name="documents" className="w-5 h-5" />
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-mono text-xs font-bold text-white">{doc.docNumber}</span>
                                      <span className={`px-2 py-0.5 rounded-full border text-[9px] font-mono font-bold ${statusBadgeClass(expInfo.tone)}`}>
                                        {expInfo.status}
                                      </span>
                                      {doc.insurer && (
                                        <span className="px-2 py-0.5 rounded-full bg-[#242429] border border-white/10 text-[9px] font-mono text-slate-200">
                                          {doc.insurer}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                                      Expires: <strong className="text-slate-200">{doc.expiryDate}</strong> • {expInfo.label}
                                    </p>
                                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{doc.notes}</p>
                                    <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                                      File: {doc.fileName} ({doc.fileSize}) • Updated {doc.updatedAt}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewDoc(doc)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#fbbf24]/15 hover:bg-[#fbbf24]/25 border border-[#fbbf24]/40 text-[10px] font-mono font-bold text-[#fef08a] cursor-pointer"
                                  >
                                    View
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadDoc(doc)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#0a0a0c] hover:bg-[#242429] border border-[#242429] text-[10px] font-mono font-semibold text-slate-200 cursor-pointer"
                                  >
                                    Download
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteDocument(selectedVehicle.vehicleNo, doc.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#ef4444]/10 hover:bg-[#ef4444]/25 border border-[#ef4444]/35 text-[10px] font-mono font-semibold text-[#ef4444] cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ),
      },
    };

    const orderedDocIds = sectionOrder.filter((id) => docSections[id]);

    return (
      <div className="space-y-5">
        {orderedDocIds.map((secId, idx) => (
          <DraggableSection
            key={secId}
            tabKey="Documents"
            sectionId={secId}
            label={docSections[secId].label}
            dragMode={dragMode}
            isFirst={idx === 0}
            isLast={idx === orderedDocIds.length - 1}
            onMoveSection={onMoveSection}
            onMoveSectionByOffset={onMoveSectionByOffset}
          >
            {docSections[secId].node}
          </DraggableSection>
        ))}

        {/* Document Preview Modal */}
        {previewDoc && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-backdrop-fade"
            onClick={() => setPreviewDoc(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="glass-card rounded-2xl p-6 w-full max-w-2xl border border-[#fbbf24]/40 shadow-[0_25px_70px_rgba(0,0,0,0.9)] relative max-h-[92vh] overflow-y-auto animate-modal-pop space-y-4"
            >
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-[#0a0a0c] hover:bg-[#ef4444]/20 border border-[#242429] text-slate-300 hover:text-white flex items-center justify-center font-bold cursor-pointer"
                aria-label="Close Document Preview"
              >
                ×
              </button>

              <div className="flex items-center gap-3 pr-8">
                <img src="./logo.png" alt="Premier Roadways" className="w-9 h-9 rounded-lg object-cover border border-amber-400/30 shadow-md" />
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    {previewDoc.docType} — {previewDoc.docNumber}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400">
                    {selectedVehicle.vehicleNo} • {selectedVehicle.driver}
                    <CaptainBadge driverName={selectedVehicle.driver} />
                    <span className="ml-1.5">• Store {selectedVehicle.storeId}</span>
                  </p>
                </div>
              </div>

              {/* Preview Body: Uploaded Image / PDF / Structured Certificate Card */}
              {previewDoc.fileDataUrl && previewDoc.fileType && previewDoc.fileType.startsWith('image/') ? (
                <div className="bg-[#0a0a0c] border border-[#242429] rounded-xl p-3 flex items-center justify-center">
                  <img
                    src={previewDoc.fileDataUrl}
                    alt={previewDoc.fileName}
                    className="max-h-[55vh] w-auto object-contain rounded-lg"
                  />
                </div>
              ) : previewDoc.fileDataUrl && previewDoc.fileType === 'application/pdf' ? (
                <iframe
                  src={previewDoc.fileDataUrl}
                  title={previewDoc.fileName}
                  className="w-full h-[55vh] rounded-xl border border-[#242429] bg-white"
                />
              ) : (
                <div className="rounded-xl bg-[#0e0e11] border border-[#fbbf24]/35 p-5 space-y-3 font-mono text-xs">
                  <div className="flex items-center justify-between border-b border-[#242429] pb-2">
                    <span className="text-[#fbbf24] font-bold uppercase tracking-wider">
                      Official Compliance Certificate Summary
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusBadgeClass(getDocExpiryInfo(previewDoc.expiryDate).tone)}`}>
                      {getDocExpiryInfo(previewDoc.expiryDate).status}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
                    <div>
                      <span className="text-[10px] text-slate-500 block">DOCUMENT TYPE</span>
                      <strong className="text-white">{previewDoc.docType}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">CERTIFICATE / NUMBER</span>
                      <strong className="text-[#fef08a]">{previewDoc.docNumber}</strong>
                    </div>
                    {previewDoc.insurer && (
                      <div>
                        <span className="text-[10px] text-slate-500 block">INSURER / PROVIDER</span>
                        <strong className="text-white">{previewDoc.insurer}</strong>
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] text-slate-500 block">VEHICLE / MODEL</span>
                      <strong className="text-white">{selectedVehicle.vehicleNo} ({selectedVehicle.model} 8FT)</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">ASSIGNED DRIVER</span>
                      <strong className="text-white">{selectedVehicle.driver}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">EXPIRY DATE</span>
                      <strong className="text-[#22c55e]">{previewDoc.expiryDate}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">ATTACHED FILE</span>
                      <strong className="text-slate-300">{previewDoc.fileName} ({previewDoc.fileSize})</strong>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-[#242429]">
                    <span className="text-[10px] text-slate-500 block">ENDORSEMENTS / NOTES</span>
                    <p className="text-slate-200 mt-0.5 font-sans">{previewDoc.notes}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleDownloadDoc(previewDoc)}
                  className="px-4 py-2 rounded-xl bg-[#fbbf24] hover:bg-[#fef08a] text-[#0a0a0c] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteDocument(selectedVehicle.vehicleNo, previewDoc.id);
                    setPreviewDoc(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#ef4444]/15 hover:bg-[#ef4444]/25 border border-[#ef4444]/40 text-[#ef4444] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="px-4 py-2 rounded-xl bg-[#141417] hover:bg-[#242429] border border-[#242429] text-slate-200 text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };


  Object.assign(window.PR.UI, {
    DocumentsDashboard,
  });
})();
