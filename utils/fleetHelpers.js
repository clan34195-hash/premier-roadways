// =========================================================================
// [PR] PREMIER ROADWAYS — Pure Utilities, Distance & Format Helpers
// =========================================================================
(() => {
  window.PR = window.PR || {};
  const { BENGALURU_HUBS, DOC_CATEGORIES } = window.PR.DataStore;

  const toTelHref = (phone) => `tel:${String(phone || '').replace(/[^+\d]/g, '')}`;
  const toWaHref = (phone, text) =>
    `https://wa.me/${String(phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

  const getEtaBadgeClass = (eta) => {
    if (eta === 'Delayed') return 'bg-[#ef4444]/15 text-[#ef4444] border-[#ef4444]/35';
    if (eta.startsWith('-')) return 'bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/35';
    if (eta === 'On Time') return 'bg-[#eaf5a0]/15 text-[#eaf5a0] border-[#eaf5a0]/35';
    return 'bg-[#f59e0b]/15 text-[#f59e0b] border-[#f59e0b]/35';
  };

  const getVehicleDistanceMetrics = (vehicle, routeMetricsByVehicle) => {
    const liveTotal = routeMetricsByVehicle && routeMetricsByVehicle[vehicle.vehicleNo]?.totalKm;
    const totalKm = +(Number(liveTotal ?? vehicle.totalDistanceKm)).toFixed(1);
    const coveredKm = +(totalKm * (vehicle.progress / 100)).toFixed(1);
    const remainingKm = +(totalKm - coveredKm).toFixed(1);
    return {
      totalKm: totalKm.toFixed(1),
      coveredKm: coveredKm.toFixed(1),
      remainingKm: remainingKm.toFixed(1),
      totalKmNum: totalKm,
      coveredKmNum: coveredKm,
      remainingKmNum: remainingKm,
    };
  };

  const findMatchingHub = (hubLabel) => {
    if (!hubLabel) return null;
    const needle = hubLabel.toLowerCase().replace(/\s+/g, ' ').trim();
    return (
      BENGALURU_HUBS.find((h) => h.label.toLowerCase() === needle) ||
      BENGALURU_HUBS.find(
        (h) =>
          h.label.toLowerCase().split(',')[0].trim() === needle.split(',')[0].trim() ||
          needle.includes(h.label.toLowerCase().split(',')[0].trim())
      ) ||
      null
    );
  };

  const estimateRoadKm = (fromLatLng, toLatLng) => {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const [lat1, lon1] = fromLatLng;
    const [lat2, lon2] = toLatLng;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const straightKm = R * c;
    return Math.max(1.5, Number((straightKm * 1.24).toFixed(1)));
  };


  const formatFileSize = (bytes) => {
    if (!bytes || typeof bytes !== 'number') return 'Digital Record';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getDocExpiryInfo = (expiryDate) => {
    if (!expiryDate) {
      return { status: 'Missing', tone: 'rose', label: 'No Expiry Set', daysLeft: -1 };
    }
    const nowMs = Date.now();
    const expMs = new Date(`${expiryDate}T23:59:59`).getTime();
    if (Number.isNaN(expMs)) {
      return { status: 'Verified', tone: 'emerald', label: 'Active', daysLeft: 180 };
    }
    const daysLeft = Math.ceil((expMs - nowMs) / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) {
      return { status: 'Expired', tone: 'rose', label: `Expired (${Math.abs(daysLeft)}d ago)`, daysLeft };
    }
    if (daysLeft <= 45) {
      return { status: 'Expiring Soon', tone: 'amber', label: `Expiring in ${daysLeft}d`, daysLeft };
    }
    return { status: 'Verified', tone: 'emerald', label: `Valid (${daysLeft}d left)`, daysLeft };
  };

  const getVehicleDocReadiness = (docsList = []) => {
    const presentCount = DOC_CATEGORIES.filter((c) => docsList.some((d) => d.docType === c)).length;
    if (presentCount < DOC_CATEGORIES.length || docsList.some((d) => getDocExpiryInfo(d.expiryDate).status === 'Expired')) {
      return { status: 'Action Needed', tone: 'rose', count: presentCount, total: DOC_CATEGORIES.length };
    }
    if (docsList.some((d) => getDocExpiryInfo(d.expiryDate).status === 'Expiring Soon')) {
      return { status: 'Expiring Soon', tone: 'amber', count: presentCount, total: DOC_CATEGORIES.length };
    }
    return { status: 'Compliant', tone: 'emerald', count: presentCount, total: DOC_CATEGORIES.length };
  };

  const mergeLayoutOrder = (savedOrder, defaults) => {
    const merged = {};
    Object.keys(defaults).forEach((tabKey) => {
      const defList = defaults[tabKey];
      const savedList = savedOrder && Array.isArray(savedOrder[tabKey]) ? savedOrder[tabKey] : null;
      if (!savedList) {
        merged[tabKey] = [...defList];
        return;
      }
      const valid = [];
      savedList.forEach((id) => {
        if (defList.includes(id) && !valid.includes(id)) valid.push(id);
      });
      defList.forEach((id) => {
        if (!valid.includes(id)) valid.push(id);
      });
      merged[tabKey] = valid;
    });
    return merged;
  };

  window.PR.Utils = {
    toTelHref,
    toWaHref,
    getEtaBadgeClass,
    getVehicleDistanceMetrics,
    findMatchingHub,
    estimateRoadKm,
    formatFileSize,
    getDocExpiryInfo,
    getVehicleDocReadiness,
    mergeLayoutOrder,
  };
})();
