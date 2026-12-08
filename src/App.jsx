import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Compass, Globe, Loader2, PanelLeftOpen, Route } from 'lucide-react';
import { createNode } from './algorithms/node.js';
import { formatKm } from './utils/distance.js';
import { reverseGeocode } from './utils/osrmService.js';
import { planRoutes } from './utils/routePlanner.js';
import { createT } from './utils/translations.js';
import Sidebar from './components/Sidebar.jsx';
import MapView from './components/MapView.jsx';

export const DEFAULT_CENTER = { lat: -7.282356, lng: 112.794925 };
export const DEFAULT_ZOOM = 15;
export const MAX_DESTINATIONS = 15;

const LANG_STORAGE_KEY = 'navigasi-multi-tujuan-lang';

function getInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'en' ? 'en' : 'id';
  } catch {
    return 'id';
  }
}

export default function App() {
  const [lang, setLang] = useState(getInitialLang);
  const [start, setStart] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [pickMode, setPickMode] = useState('start');
  const [mode, setMode] = useState('sequential');
  const [metric, setMetric] = useState('road');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [is3D, setIs3D] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [focusTrigger, setFocusTrigger] = useState(0);

  const requestIdRef = useRef(0);
  const destCounterRef = useRef(1);

  const t = useMemo(() => createT(lang), [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Abaikan jika localStorage dibatasi
    }
  }, [lang]);

  const invalidateResult = useCallback(() => {
    requestIdRef.current += 1;
    setResult(null);
    setError(null);
    setLoading(false);
  }, []);

  const executePlanRoutes = useCallback(
    async (nodesList, targetMetric) => {
      if (!nodesList || nodesList.length < 2) return;

      const reqId = ++requestIdRef.current;
      setLoading(true);
      setError(null);

      try {
        const planned = await planRoutes(nodesList, targetMetric);
        if (requestIdRef.current !== reqId) return;
        setResult(planned);
      } catch {
        if (requestIdRef.current !== reqId) return;
        setError(t('routeErrorGeneric'));
      } finally {
        if (requestIdRef.current === reqId) {
          setLoading(false);
        }
      }
    },
    [t]
  );

  // Mengisi nama lokasi secara asinkron lewat Nominatim tanpa mengganggu hasil rute
  const resolveAndPatchName = useCallback(
    async (nodeId, lat, lng, isStartNode) => {
      const resolved = await reverseGeocode(lat, lng, lang);
      if (!resolved) return;

      if (isStartNode) {
        setStart((prev) => (prev && prev.id === nodeId ? { ...prev, name: resolved } : prev));
      } else {
        setDestinations((prev) =>
          prev.map((d) => (d.id === nodeId ? { ...d, name: resolved } : d))
        );
      }

      setResult((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, name: resolved } : n)),
        };
      });
    },
    [lang]
  );

  const handleMapClick = useCallback(
    (lat, lng, activePickMode) => {
      if (activePickMode === 'start') {
        const defaultName = `${t('defaultStartName')} (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        const newStart = createNode({
          type: 'start',
          name: defaultName,
          lat,
          lng,
        });
        invalidateResult();
        setStart(newStart);
        setPickMode('destination');
        resolveAndPatchName(newStart.id, lat, lng, true);
        return;
      }

      setDestinations((prev) => {
        if (prev.length >= MAX_DESTINATIONS) {
          return prev;
        }
        const labelNum = destCounterRef.current++;
        const defaultName = `${t('defaultDestName', { n: labelNum })} (${lat.toFixed(
          4
        )}, ${lng.toFixed(4)})`;
        const newDest = createNode({
          type: 'destination',
          name: defaultName,
          lat,
          lng,
        });
        invalidateResult();
        resolveAndPatchName(newDest.id, lat, lng, false);
        return [...prev, newDest];
      });
    },
    [invalidateResult, resolveAndPatchName, t]
  );

  const handleSetStartFromSearch = useCallback(
    (place) => {
      const newStart = createNode({
        type: 'start',
        name: place.name,
        lat: place.lat,
        lng: place.lng,
      });
      invalidateResult();
      setStart(newStart);
      setPickMode('destination');
    },
    [invalidateResult]
  );

  const handleAddDestFromSearch = useCallback(
    (place) => {
      setDestinations((prev) => {
        if (prev.length >= MAX_DESTINATIONS) return prev;
        const newDest = createNode({
          type: 'destination',
          name: place.name,
          lat: place.lat,
          lng: place.lng,
        });
        invalidateResult();
        return [...prev, newDest];
      });
    },
    [invalidateResult]
  );

  const handleRemoveStart = useCallback(() => {
    invalidateResult();
    setStart(null);
    setPickMode('start');
  }, [invalidateResult]);

  const handleRemoveDest = useCallback(
    (id) => {
      invalidateResult();
      setDestinations((prev) => prev.filter((item) => item.id !== id));
    },
    [invalidateResult]
  );

  const handleMoveDest = useCallback(
    (index, direction) => {
      const targetIndex = index + direction;
      setDestinations((prev) => {
        if (targetIndex < 0 || targetIndex >= prev.length) return prev;
        const next = [...prev];
        const [moved] = next.splice(index, 1);
        next.splice(targetIndex, 0, moved);
        return next;
      });
      invalidateResult();
    },
    [invalidateResult]
  );

  const handleReorderDest = useCallback(
    (fromIndex, toIndex) => {
      setDestinations((prev) => {
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= prev.length ||
          toIndex >= prev.length ||
          fromIndex === toIndex
        ) {
          return prev;
        }
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
      });
      invalidateResult();
    },
    [invalidateResult]
  );

  const handleDragStartPoint = useCallback(
    (lat, lng) => {
      invalidateResult();
      setStart((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, lat, lng };
        resolveAndPatchName(prev.id, lat, lng, true);
        return updated;
      });
    },
    [invalidateResult, resolveAndPatchName]
  );

  const handleDragDestination = useCallback(
    (id, lat, lng) => {
      invalidateResult();
      setDestinations((prev) =>
        prev.map((d) => (d.id === id ? { ...d, lat, lng } : d))
      );
      resolveAndPatchName(id, lat, lng, false);
    },
    [invalidateResult, resolveAndPatchName]
  );

  const handleResetAll = useCallback(() => {
    invalidateResult();
    setStart(null);
    setDestinations([]);
    setPickMode('start');
    destCounterRef.current = 1;
  }, [invalidateResult]);

  const handleCalculate = useCallback(() => {
    if (!start || destinations.length === 0) return;
    executePlanRoutes([start, ...destinations], metric);
  }, [start, destinations, metric, executePlanRoutes]);

  const handleChangeMetric = useCallback(
    (newMetric) => {
      if (newMetric === metric) return;
      setMetric(newMetric);
      // Jika hasil sudah tersedia, hitung ulang otomatis dengan basis jarak baru
      if (result && start && destinations.length > 0) {
        executePlanRoutes([start, ...destinations], newMetric);
      }
    },
    [metric, result, start, destinations, executePlanRoutes]
  );

  const pointCount = (start ? 1 : 0) + destinations.length;
  const activeTotalKm = result?.[mode]?.totalDistance;

  return (
    <div className="h-dvh w-screen flex overflow-hidden bg-slate-100 relative">
      <Sidebar
        lang={lang}
        t={t}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        start={start}
        destinations={destinations}
        maxDestinations={MAX_DESTINATIONS}
        pickMode={pickMode}
        onChangePickMode={setPickMode}
        onSetStartFromSearch={handleSetStartFromSearch}
        onAddDestFromSearch={handleAddDestFromSearch}
        onRemoveStart={handleRemoveStart}
        onRemoveDest={handleRemoveDest}
        onMoveDest={handleMoveDest}
        onReorderDest={handleReorderDest}
        onResetAll={handleResetAll}
        mode={mode}
        onChangeMode={setMode}
        metric={metric}
        onChangeMetric={handleChangeMetric}
        onCalculate={handleCalculate}
        loading={loading}
        error={error}
        result={result}
      />

      <main className="relative flex-1 h-full min-w-0">
        <MapView
          t={t}
          defaultCenter={DEFAULT_CENTER}
          defaultZoom={DEFAULT_ZOOM}
          start={start}
          destinations={destinations}
          pickMode={pickMode}
          is3D={is3D}
          result={result}
          mode={mode}
          focusTrigger={focusTrigger}
          onMapClick={handleMapClick}
          onDragStartPoint={handleDragStartPoint}
          onDragDestination={handleDragDestination}
        />

        {/* Kontrol Mengambang Kiri-Atas (Buka Sidebar + Fokus ITS) */}
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2">
          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              title={t('openSidebar')}
              aria-label={t('openSidebar')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-md text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="sm:hidden">{t('openSidebarShort')}</span>
              <span className="hidden sm:inline">{t('openSidebar')}</span>
              {Number.isFinite(activeTotalKm) ? (
                <span className="px-1.5 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[10px] font-bold">
                  {formatKm(activeTotalKm)} km
                </span>
              ) : pointCount > 0 ? (
                <span className="px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-800 text-[10px] font-bold">
                  {pointCount}
                </span>
              ) : null}
            </button>
          )}

          <button
            type="button"
            onClick={() => setFocusTrigger((c) => c + 1)}
            title={t('resetFocusITS')}
            aria-label={t('resetFocusITS')}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-md text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Compass className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="hidden sm:inline">{t('resetFocusITS')}</span>
          </button>
        </div>

        {/* Bilah Cepat Khusus Perangkat Mobile (saat panel tertutup & belum ada rute) */}
        {!sidebarOpen && !result && (
          <div className="md:hidden absolute bottom-3 left-3 right-14 z-20 pb-[env(safe-area-inset-bottom)]">
            <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-lg p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setPickMode('start')}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                      pickMode === 'start'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {t('pickStart')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickMode('destination')}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                      pickMode === 'destination'
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {t('pickDest')}
                  </button>
                </div>

                {start && destinations.length > 0 && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleCalculate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0"
                  >
                    {loading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Route className="w-3.5 h-3.5" />
                    )}
                    <span>{loading ? t('calculatingRoute') : t('calculateRoute')}</span>
                  </button>
                )}
              </div>

              {(!start || destinations.length === 0) && (
                <p className="text-[11px] text-slate-600 leading-snug">
                  {pickMode === 'start'
                    ? t('mapClickHintStart')
                    : t('mapClickHintDest', { max: MAX_DESTINATIONS })}
                </p>
              )}

              {error && (
                <p className="text-[11px] text-red-600 font-medium leading-snug">{error}</p>
              )}
            </div>
          </div>
        )}

        {/* Kontrol Mengambang Kanan-Atas (Switch Bahasa ID/EN & Toggle 2D/3D) */}
        <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-2">
          {/* Switch Bahasa ID | EN */}
          <div
            title={t('langSwitchTooltip')}
            className="inline-flex items-center bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-1 shadow-md"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500 mx-1.5" />
            <button
              type="button"
              onClick={() => setLang('id')}
              className={`px-2 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                lang === 'id'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>

          {/* Toggle 2D / 3D */}
          <div
            title={is3D ? t('mode2DTooltip') : t('mode3DTooltip')}
            className="inline-flex items-center bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-1 shadow-md"
          >
            <Box className="w-3.5 h-3.5 text-slate-500 mx-1.5" />
            <button
              type="button"
              onClick={() => setIs3D(false)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                !is3D
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('toggle2D')}
            </button>
            <button
              type="button"
              onClick={() => setIs3D(true)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                is3D
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('toggle3D')}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
