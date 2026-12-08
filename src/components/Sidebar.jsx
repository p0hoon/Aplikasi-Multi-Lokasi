import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  GripVertical,
  Loader2,
  MapPin,
  Navigation,
  Route,
  RotateCcw,
  Search,
  Sparkles,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { formatDuration, formatKm } from '../utils/distance.js';
import { searchPlaces } from '../utils/osrmService.js';

/**
 * Mengembalikan label ringkas untuk node ('S' untuk Start, atau nomor urut 1..N untuk tujuan).
 */
function getShortTag(index) {
  return index === 0 ? 'S' : String(index);
}

/**
 * Komponen panel samping (Sidebar) untuk mengelola titik lokasi, memilih mode algoritma,
 * basis jarak Greedy, serta menampilkan hasil rute, tabel segmen, perbandingan, dan matriks.
 */
export default function Sidebar({
  lang,
  t,
  isOpen,
  onClose,
  start,
  destinations,
  maxDestinations,
  pickMode,
  onChangePickMode,
  onSetStartFromSearch,
  onAddDestFromSearch,
  onRemoveStart,
  onRemoveDest,
  onMoveDest,
  onReorderDest,
  onResetAll,
  mode,
  onChangeMode,
  metric,
  onChangeMetric,
  onCalculate,
  loading,
  error,
  result,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchPerformed, setSearchPerformed] = useState(false);

  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const [showGreedySteps, setShowGreedySteps] = useState(false);
  const [showMatrix, setShowMatrix] = useState(false);

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    setSearching(true);
    setSearchError('');
    setSearchPerformed(true);

    try {
      const items = await searchPlaces(trimmed, lang);
      setSearchResults(items);
    } catch {
      setSearchError(t('searchError'));
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setSearchError('');
    setSearchPerformed(false);
  };

  // Drag-and-drop native HTML5 untuk mengurutkan ulang daftar tujuan
  const handleDragStart = (e, idx) => {
    setDragIndex(idx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== idx) {
      setDragOverIndex(idx);
    }
  };

  const handleDrop = (e, dropIdx) => {
    e.preventDefault();
    const sourceIdx = dragIndex !== null ? dragIndex : Number(e.dataTransfer.getData('text/plain'));
    if (Number.isInteger(sourceIdx) && sourceIdx !== dropIdx) {
      onReorderDest(sourceIdx, dropIdx);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const canCalculate = Boolean(start) && destinations.length > 0 && !loading;
  const activeRoute = result ? result[mode] : null;
  const greedyEdgeSet = new Set(
    result?.greedy?.segments?.map((s) => `${s.fromIndex}-${s.toIndex}`) || []
  );

  // Perhitungan perbandingan penghematan jarak antara Sequential vs Greedy
  let comparisonBlock = null;
  if (result) {
    const seqTotal = result.sequential.totalDistance;
    const greedyTotal = result.greedy.totalDistance;
    const diffMeters = seqTotal - greedyTotal;
    const pct = seqTotal > 0 ? (Math.abs(diffMeters) / seqTotal) * 100 : 0;

    let badgeClass = 'bg-slate-100 text-slate-700 border-slate-200';
    let summaryText = t('greedySame');

    if (Math.abs(diffMeters) >= 1) {
      if (diffMeters > 0) {
        badgeClass = 'bg-emerald-50 text-emerald-800 border-emerald-200';
        summaryText = t('greedySaved', {
          km: formatKm(diffMeters),
          pct: pct.toFixed(1),
        });
      } else {
        badgeClass = 'bg-amber-50 text-amber-800 border-amber-200';
        summaryText = t('greedyLonger', {
          km: formatKm(Math.abs(diffMeters)),
          pct: pct.toFixed(1),
        });
      }
    }

    comparisonBlock = (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          <span>{t('comparisonTitle')}</span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-2">
            <div className="text-slate-500 font-medium">{t('seqTotalLabel')}</div>
            <div className="text-sm font-bold text-slate-800 mt-0.5">
              {formatKm(seqTotal)} km
            </div>
          </div>
          <div className="rounded-lg bg-blue-50/70 border border-blue-200 px-2.5 py-2">
            <div className="text-blue-700 font-medium">{t('greedyTotalLabel')}</div>
            <div className="text-sm font-bold text-blue-900 mt-0.5">
              {formatKm(greedyTotal)} km
            </div>
          </div>
        </div>

        <div className={`rounded-lg border px-3 py-2 text-xs font-semibold ${badgeClass}`}>
          {summaryText}
        </div>
      </div>
    );
  }

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-25 bg-slate-900/25 backdrop-blur-[1px] md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-x-0 bottom-0 z-30 flex flex-col bg-slate-50 border-t border-slate-200 rounded-t-2xl shadow-2xl max-h-[68dvh] pb-[env(safe-area-inset-bottom)] transition-all duration-300 ease-in-out md:static md:inset-auto md:h-full md:max-h-none md:rounded-none md:border-t-0 md:border-r md:pb-0 md:shadow-none ${
          isOpen
            ? 'translate-y-0 opacity-100 md:w-96'
            : 'translate-y-full opacity-0 pointer-events-none md:translate-y-0 md:w-0 md:overflow-hidden md:border-r-0'
        }`}
        aria-hidden={!isOpen}
      >
        {/* Drag handle indikator Bottom Sheet di perangkat mobile */}
        <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mt-2 mb-0.5 shrink-0 md:hidden" />

        {/* Header Sidebar */}
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200 shrink-0 rounded-t-2xl md:rounded-none">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Navigation className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 truncate">{t('appTitle')}</h1>
              <p className="text-[11px] text-slate-500 truncate">{t('appSubtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title={t('collapseSidebar')}
            aria-label={t('collapseSidebar')}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5 md:hidden" />
            <ChevronLeft className="w-5 h-5 hidden md:block" />
          </button>
        </div>

      {/* Konten Scrollable */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
        {/* Pencarian Nominatim (Submit / Enter saja) */}
        <section className="space-y-2">
          <form onSubmit={handleSearchSubmit} className="flex gap-1.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full pl-8 pr-7 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              {(searchQuery || searchPerformed) && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  title={t('clearSearch')}
                  aria-label={t('clearSearch')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={searching || !searchQuery.trim()}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              {searching ? t('searching') : t('searchBtn')}
            </button>
          </form>

          {searchError && (
            <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
              {searchError}
            </div>
          )}

          {searchPerformed && !searching && !searchError && searchResults.length === 0 && (
            <div className="text-xs text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-center">
              {t('searchEmpty')}
            </div>
          )}

          {searchResults.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-56 overflow-y-auto shadow-xs">
              {searchResults.map((place) => (
                <div key={place.id} className="p-2.5 space-y-1.5 hover:bg-slate-50">
                  <div className="text-xs text-slate-700 leading-snug line-clamp-2">
                    {place.name}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSetStartFromSearch(place);
                        handleClearSearch();
                      }}
                      className="flex-1 py-1 px-2 text-[11px] font-semibold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                    >
                      {t('setAsStart')}
                    </button>
                    <button
                      type="button"
                      disabled={destinations.length >= maxDestinations}
                      onClick={() => {
                        onAddDestFromSearch(place);
                        handleClearSearch();
                      }}
                      className="flex-1 py-1 px-2 text-[11px] font-semibold rounded-md bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      {t('addAsDest')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Toggle Mode Klik Peta */}
        <section className="bg-white border border-slate-200 rounded-xl p-3 space-y-2 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              {t('clickMapModeLabel')}
            </span>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
              <button
                type="button"
                onClick={() => onChangePickMode('start')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  pickMode === 'start'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('pickStart')}
              </button>
              <button
                type="button"
                onClick={() => onChangePickMode('destination')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  pickMode === 'destination'
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('pickDest')}
              </button>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            {pickMode === 'start'
              ? t('mapClickHintStart')
              : t('mapClickHintDest', { max: maxDestinations })}
          </p>
        </section>

        {/* Daftar Titik Lokasi */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              <span>{t('locationsSection')}</span>
            </h2>
            {(start || destinations.length > 0) && (
              <button
                type="button"
                onClick={onResetAll}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-md transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t('resetAll')}</span>
              </button>
            )}
          </div>

          {/* Kartu Titik Start */}
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-emerald-700">
              {t('startLabel')}
            </div>
            {start ? (
              <div className="flex items-center gap-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  S
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-800 truncate">
                    {start.name}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    {start.lat.toFixed(5)}, {start.lng.toFixed(5)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRemoveStart}
                  title={t('removePoint')}
                  aria-label={t('removePoint')}
                  className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-white transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onChangePickMode('start');
                  if (typeof window !== 'undefined' && window.innerWidth < 768) {
                    onClose();
                  }
                }}
                className="w-full text-left text-xs text-slate-500 border border-dashed border-emerald-300 bg-emerald-50/30 hover:bg-emerald-50/70 rounded-xl p-2.5 transition-colors cursor-pointer"
              >
                {t('startPlaceholder')}
              </button>
            )}
          </div>

          {/* Daftar Titik Tujuan */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-700">
                {t('destinationsLabel', {
                  count: destinations.length,
                  max: maxDestinations,
                })}
              </span>
            </div>

            {destinations.length === 0 ? (
              <div className="text-xs text-slate-500 border border-dashed border-slate-300 bg-white rounded-xl p-3 text-center">
                {t('destinationsEmpty')}
              </div>
            ) : (
              <div className="space-y-1.5">
                {destinations.map((dest, idx) => (
                  <div
                    key={dest.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDrop={(e) => handleDrop(e, idx)}
                    onDragEnd={handleDragEnd}
                    className={`flex items-center gap-2 bg-white border rounded-xl p-2 transition-all ${
                      dragOverIndex === idx && dragIndex !== idx
                        ? 'border-blue-500 ring-2 ring-blue-200'
                        : 'border-slate-200 hover:border-slate-300'
                    } ${dragIndex === idx ? 'opacity-50' : ''}`}
                  >
                    <span
                      className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0"
                      title={t('dragTip')}
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>

                    <span className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-800 truncate">
                        {dest.name}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {dest.lat.toFixed(5)}, {dest.lng.toFixed(5)}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveDest(idx, -1)}
                        title={t('moveUp')}
                        aria-label={t('moveUp')}
                        className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === destinations.length - 1}
                        onClick={() => onMoveDest(idx, 1)}
                        title={t('moveDown')}
                        aria-label={t('moveDown')}
                        className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveDest(dest.id)}
                        title={t('removePoint')}
                        aria-label={t('removePoint')}
                        className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {destinations.length > 1 && (
                  <p className="text-[10px] text-slate-400 px-1">{t('dragTip')}</p>
                )}
                {destinations.length >= maxDestinations && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    {t('maxDestReached', { max: maxDestinations })}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Pilihan Mode Routing & Basis Jarak */}
        <section className="bg-white border border-slate-200 rounded-xl p-3 space-y-3 shadow-xs">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              {t('routeModeLabel')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeMode('sequential')}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  mode === 'sequential'
                    ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div
                  className={`text-xs font-bold ${
                    mode === 'sequential' ? 'text-blue-800' : 'text-slate-800'
                  }`}
                >
                  {t('modeSequential')}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                  {t('modeSequentialDesc')}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChangeMode('greedy')}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  mode === 'greedy'
                    ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div
                  className={`text-xs font-bold ${
                    mode === 'greedy' ? 'text-blue-800' : 'text-slate-800'
                  }`}
                >
                  {t('modeGreedy')}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                  {t('modeGreedyDesc')}
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-700">
              {t('distanceMetricLabel')}
            </label>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => onChangeMetric('road')}
                disabled={loading}
                className={`py-1.5 px-2 text-[11px] font-semibold rounded-lg transition-all cursor-pointer ${
                  metric === 'road'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('metricRoad')}
              </button>
              <button
                type="button"
                onClick={() => onChangeMetric('haversine')}
                disabled={loading}
                className={`py-1.5 px-2 text-[11px] font-semibold rounded-lg transition-all cursor-pointer ${
                  metric === 'haversine'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('metricHaversine')}
              </button>
            </div>
            <p className="text-[10px] text-slate-500 leading-snug">{t('metricHint')}</p>
          </div>
        </section>

        {/* Tombol Hitung Rute */}
        <div className="space-y-1.5">
          <button
            type="button"
            disabled={!canCalculate}
            onClick={onCalculate}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('calculatingRoute')}</span>
              </>
            ) : (
              <>
                <Route className="w-4 h-4" />
                <span>{t('calculateRoute')}</span>
              </>
            )}
          </button>

          {(!start || destinations.length === 0) && (
            <p className="text-[11px] text-slate-500 text-center">{t('needPointsHint')}</p>
          )}
        </div>

        {/* Pesan Error & Peringatan Fallback */}
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {result?.warnings?.length > 0 && (
          <div className="space-y-1.5">
            {result.warnings.map((warnKey) => (
              <div
                key={warnKey}
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-800"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{t(warnKey)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Hasil Perhitungan Rute */}
        {result && activeRoute && (
          <section className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                {t('resultsTitle')}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800">
                {mode === 'greedy' ? t('activeModeBadgeGreedy') : t('activeModeBadgeSeq')}
              </span>
            </div>

            {/* Badge Sumber Matriks & Geometri */}
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-200/80 text-slate-700">
                {result.matrixSource === 'osrm'
                  ? t('matrixSourceOsrm')
                  : result.matrixSource === 'haversine-fallback'
                  ? t('matrixSourceFallback')
                  : t('matrixSourceHaversine')}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-200/80 text-slate-700">
                {activeRoute.geometrySource === 'osrm'
                  ? t('geometrySourceOsrm')
                  : t('geometrySourceStraight')}
              </span>
            </div>

            {/* Ringkasan Total Jarak & Waktu */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-white border border-slate-200 p-3 shadow-xs">
                <div className="text-[11px] text-slate-500 font-medium">
                  {t('totalDistanceLabel')}
                </div>
                <div className="text-lg font-extrabold text-blue-700 mt-0.5">
                  {formatKm(activeRoute.totalDistance)} <span className="text-xs font-semibold">km</span>
                </div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-3 shadow-xs">
                <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{t('estimatedDurationLabel')}</span>
                </div>
                <div className="text-lg font-extrabold text-slate-800 mt-0.5">
                  {formatDuration(activeRoute.totalDuration, lang)}
                </div>
              </div>
            </div>

            {/* Urutan Kunjungan */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                {t('visitOrderLabel')}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {activeRoute.routeOrder.map((nodeIdx, pos) => {
                  const node = result.nodes[nodeIdx];
                  const isStartNode = nodeIdx === 0;
                  return (
                    <div key={`${node.id}-${pos}`} className="flex items-center gap-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border max-w-[165px] ${
                          isStartNode
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-50 text-slate-800 border-slate-200'
                        }`}
                        title={node.name}
                      >
                        <span
                          className={`w-4 h-4 rounded-full text-[10px] text-white font-bold flex items-center justify-center shrink-0 ${
                            isStartNode ? 'bg-emerald-600' : 'bg-red-600'
                          }`}
                        >
                          {getShortTag(nodeIdx)}
                        </span>
                        <span className="truncate">
                          {isStartNode ? t('shortStart') : node.name}
                        </span>
                      </span>
                      {pos < activeRoute.routeOrder.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tabel Rincian Jarak per Ruas */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                {t('segmentsLabel')}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-50/60 text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="py-1.5 px-2.5 font-semibold">{t('colSegment')}</th>
                      <th className="py-1.5 px-2 font-semibold text-right">{t('colDistance')}</th>
                      <th className="py-1.5 px-2.5 font-semibold text-right">{t('colDuration')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeRoute.segments.map((seg, i) => {
                      const fromNode = result.nodes[seg.fromIndex];
                      const toNode = result.nodes[seg.toIndex];
                      return (
                        <tr key={`${seg.fromIndex}-${seg.toIndex}-${i}`} className="hover:bg-slate-50">
                          <td className="py-2 px-2.5 text-slate-700">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className="font-bold text-slate-900">
                                {getShortTag(seg.fromIndex)}
                              </span>
                              <span className="text-slate-400">→</span>
                              <span className="font-bold text-slate-900">
                                {getShortTag(seg.toIndex)}
                              </span>
                              <span className="text-[10px] text-slate-500 truncate max-w-[130px]" title={`${fromNode.name} → ${toNode.name}`}>
                                ({toNode.name})
                              </span>
                            </div>
                          </td>
                          <td className="py-2 px-2 text-right font-semibold text-slate-800 whitespace-nowrap">
                            {formatKm(seg.distance)} km
                          </td>
                          <td className="py-2 px-2.5 text-right text-slate-500 whitespace-nowrap">
                            {formatDuration(seg.duration, lang)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Kartu Perbandingan Greedy vs Sequential */}
            {comparisonBlock}

            {/* Accordion Log Langkah Greedy */}
            {result.greedy.steps?.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setShowGreedySteps((prev) => !prev)}
                  className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <ChevronRight
                      className={`w-3.5 h-3.5 transition-transform ${
                        showGreedySteps ? 'rotate-90' : ''
                      }`}
                    />
                    <span>{t('greedyStepsTitle')}</span>
                  </span>
                </button>
                {showGreedySteps && (
                  <div className="border-t border-slate-100 p-2.5 space-y-2 bg-slate-50/50">
                    {result.greedy.steps.map((step) => (
                      <div
                        key={step.stepNumber}
                        className="rounded-lg border border-slate-200 bg-white p-2 space-y-1.5 text-[11px]"
                      >
                        <div className="font-semibold text-slate-700">
                          {t('stepFromLabel', {
                            step: step.stepNumber,
                            from: `${getShortTag(step.fromIndex)} (${
                              result.nodes[step.fromIndex]?.name || ''
                            })`,
                          })}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {step.candidates.map((cand) => {
                            const isChosen = cand.index === step.chosenIndex;
                            return (
                              <span
                                key={cand.index}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] ${
                                  isChosen
                                    ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}
                              >
                                <span>
                                  → {getShortTag(cand.index)}: {formatKm(cand.distance)} km
                                </span>
                                {isChosen && (
                                  <span className="underline ml-0.5">{t('chosenBadge')}</span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Accordion Distance Matrix */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <button
                type="button"
                onClick={() => setShowMatrix((prev) => !prev)}
                className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Table2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>{t('matrixTitle')}</span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    showMatrix ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {showMatrix && (
                <div className="border-t border-slate-100 p-2.5 space-y-2">
                  <div className="overflow-x-auto">
                    <table className="w-full text-[10px] border-collapse text-center">
                      <thead>
                        <tr>
                          <th className="p-1 border border-slate-200 bg-slate-100 text-slate-500">
                            #
                          </th>
                          {result.nodes.map((node, colIdx) => (
                            <th
                              key={node.id}
                              title={node.name}
                              className="p-1 border border-slate-200 bg-slate-100 font-bold text-slate-700"
                            >
                              {getShortTag(colIdx)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.matrix.map((row, rIdx) => (
                          <tr key={result.nodes[rIdx].id}>
                            <th
                              title={result.nodes[rIdx].name}
                              className="p-1 border border-slate-200 bg-slate-100 font-bold text-slate-700"
                            >
                              {getShortTag(rIdx)}
                            </th>
                            {row.map((val, cIdx) => {
                              const isGreedyEdge = greedyEdgeSet.has(`${rIdx}-${cIdx}`);
                              return (
                                <td
                                  key={`${rIdx}-${cIdx}`}
                                  className={`p-1 border border-slate-200 font-mono ${
                                    rIdx === cIdx
                                      ? 'bg-slate-50 text-slate-300'
                                      : isGreedyEdge
                                      ? 'bg-blue-100 text-blue-800 font-bold'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {rIdx === cIdx ? '0' : formatKm(val, 2)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-[10px] text-slate-500">{t('matrixLegend')}</p>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
      </aside>
    </>
  );
}
