/**
 * Kamus teks dwibahasa (Bahasa Indonesia & Bahasa Inggris) untuk seluruh komponen UI.
 */
export const translations = {
  id: {
    appTitle: 'Navigasi Multi-Tujuan',
    appSubtitle: 'Perbandingan Rute Sequential vs Greedy',
    collapseSidebar: 'Tutup sidebar',
    openSidebar: 'Buka panel navigasi',
    openSidebarShort: 'Panel',
    resetFocusITS: 'Fokus ke Kampus ITS',
    toggle2D: '2D',
    toggle3D: '3D',
    mode2DTooltip: 'Mode 2D (Pitch 0°)',
    mode3DTooltip: 'Mode 3D (Pitch 60° + Bangunan 3D)',
    langSwitchTooltip: 'Ganti bahasa antara Indonesia dan Inggris',

    searchPlaceholder: 'Cari tempat (mis. Tunjungan Plaza, ITS)...',
    searchBtn: 'Cari',
    searching: 'Mencari...',
    searchEmpty: 'Tidak ada lokasi ditemukan.',
    searchError: 'Pencarian gagal. Periksa koneksi internet Anda.',
    clearSearch: 'Bersihkan hasil pencarian',
    setAsStart: 'Jadikan Start',
    addAsDest: 'Tambah Tujuan',

    clickMapModeLabel: 'Mode Klik Peta:',
    pickStart: 'Titik Awal',
    pickDest: 'Titik Tujuan',
    mapClickHintStart: 'Klik pada peta untuk menentukan Titik Awal (Start).',
    mapClickHintDest: 'Klik pada peta untuk menambahkan Titik Tujuan (maks. {max}).',

    locationsSection: 'Manajemen Titik Lokasi',
    startLabel: 'Titik Awal (Start)',
    startPlaceholder: 'Belum dipilih. Klik peta atau cari nama tempat.',
    defaultStartName: 'Titik Awal',
    defaultDestName: 'Tujuan {n}',
    destinationsLabel: 'Titik Tujuan ({count}/{max})',
    destinationsEmpty: 'Belum ada titik tujuan. Tambahkan melalui klik peta atau pencarian.',
    maxDestReached: 'Maksimal {max} titik tujuan telah tercapai.',
    moveUp: 'Naikkan urutan',
    moveDown: 'Turunkan urutan',
    removePoint: 'Hapus titik',
    resetAll: 'Reset Semua',
    dragTip: 'Seret kartu tujuan atau gunakan tombol ▲/▼ untuk mengubah urutan input.',

    routeModeLabel: 'Mode Perhitungan Rute',
    modeSequential: 'Sesuai Urutan',
    modeSequentialDesc: 'O(N) — Mengikuti urutan input',
    modeGreedy: 'Otomatis (Greedy)',
    modeGreedyDesc: 'O(N²) — Nearest Neighbor',

    distanceMetricLabel: 'Basis Jarak Algoritma Greedy',
    metricRoad: 'Jalan Raya (OSRM)',
    metricHaversine: 'Garis Lurus (Haversine)',
    metricHint: 'Menentukan matriks bobot yang dipakai Greedy saat memilih titik terdekat berikutnya.',

    calculateRoute: 'Hitung Rute',
    calculatingRoute: 'Menghitung Rute...',
    needPointsHint: 'Pilih minimal 1 Titik Awal dan 1 Titik Tujuan terlebih dahulu.',

    warningOsrmTableFallback:
      'OSRM Table API tidak terjangkau/limit. Matriks jarak dihitung menggunakan Haversine sebagai fallback otomatis.',
    warningOsrmRouteFallback:
      'OSRM Route API gagal memuat geometri jalan raya. Menampilkan jalur garis lurus (Haversine).',
    routeErrorGeneric: 'Terjadi kesalahan saat menghitung rute. Silakan coba lagi.',

    matrixSourceOsrm: 'Matriks: Jalan Raya (OSRM)',
    matrixSourceHaversine: 'Matriks: Garis Lurus (Haversine)',
    matrixSourceFallback: 'Matriks: Haversine (Fallback)',
    geometrySourceOsrm: 'Jalur: Jalan Raya',
    geometrySourceStraight: 'Jalur: Garis Lurus',

    resultsTitle: 'Hasil & Rincian Rute',
    activeModeBadgeSeq: 'Mode: Sesuai Urutan',
    activeModeBadgeGreedy: 'Mode: Greedy Nearest Neighbor',
    visitOrderLabel: 'Urutan Kunjungan',
    shortStart: 'Start',
    totalDistanceLabel: 'Total Jarak',
    estimatedDurationLabel: 'Estimasi Waktu',
    segmentsLabel: 'Rincian Jarak per Ruas',
    colSegment: 'Ruas',
    colDistance: 'Jarak',
    colDuration: 'Waktu',

    comparisonTitle: 'Perbandingan Efisiensi Rute',
    seqTotalLabel: 'Sesuai Urutan',
    greedyTotalLabel: 'Greedy (Otomatis)',
    greedySaved: 'Greedy lebih hemat {km} km ({pct}%)',
    greedySame: 'Total jarak kedua mode sama persis (0.00 km / 0.0%)',
    greedyLonger: 'Greedy lebih panjang {km} km ({pct}%)',

    greedyStepsTitle: 'Log Langkah Greedy (Nearest Neighbor)',
    stepFromLabel: 'Langkah {step}: posisi saat ini {from}',
    chosenBadge: 'Terpilih',
    matrixTitle: 'Distance Matrix (km)',
    matrixLegend: 'Sel berwarna biru adalah ruas yang dipilih oleh algoritma Greedy.',

    simTitle: 'Simulasi Perjalanan',
    simPlay: 'Mulai',
    simPause: 'Jeda',
    simReset: 'Ulang',
    simSpeed: 'Kecepatan',
    simFollowCamera: 'Ikuti kendaraan',
    simDistanceLabel: '{done} / {total} km',
    simFinished: 'Tiba',

    legendStart: 'Start',
    legendDest: 'Tujuan',
    legendActiveRoute: 'Rute Aktif',
    legendAltRoute: 'Pembanding',
  },

  en: {
    appTitle: 'Multi-Stop Navigation',
    appSubtitle: 'Sequential vs Greedy Route Comparison',
    collapseSidebar: 'Collapse sidebar',
    openSidebar: 'Open navigation panel',
    openSidebarShort: 'Panel',
    resetFocusITS: 'Focus on ITS Campus',
    toggle2D: '2D',
    toggle3D: '3D',
    mode2DTooltip: '2D Mode (Pitch 0°)',
    mode3DTooltip: '3D Mode (Pitch 60° + 3D Buildings)',
    langSwitchTooltip: 'Switch language between Indonesian and English',

    searchPlaceholder: 'Search place (e.g. Tunjungan Plaza, ITS)...',
    searchBtn: 'Search',
    searching: 'Searching...',
    searchEmpty: 'No locations found.',
    searchError: 'Search failed. Please check your internet connection.',
    clearSearch: 'Clear search results',
    setAsStart: 'Set as Start',
    addAsDest: 'Add Destination',

    clickMapModeLabel: 'Map Click Mode:',
    pickStart: 'Start Point',
    pickDest: 'Destination',
    mapClickHintStart: 'Click on the map to set the Start point.',
    mapClickHintDest: 'Click on the map to add a Destination (max {max}).',

    locationsSection: 'Location Management',
    startLabel: 'Start Point',
    startPlaceholder: 'Not selected. Click the map or search for a place.',
    defaultStartName: 'Start Point',
    defaultDestName: 'Destination {n}',
    destinationsLabel: 'Destinations ({count}/{max})',
    destinationsEmpty: 'No destinations yet. Add via map click or search.',
    maxDestReached: 'Maximum of {max} destinations reached.',
    moveUp: 'Move up',
    moveDown: 'Move down',
    removePoint: 'Remove point',
    resetAll: 'Reset All',
    dragTip: 'Drag destination cards or use ▲/▼ buttons to change input order.',

    routeModeLabel: 'Routing Mode',
    modeSequential: 'Sequential',
    modeSequentialDesc: 'O(N) — Follows input order',
    modeGreedy: 'Auto (Greedy)',
    modeGreedyDesc: 'O(N²) — Nearest Neighbor',

    distanceMetricLabel: 'Greedy Distance Basis',
    metricRoad: 'Road Network (OSRM)',
    metricHaversine: 'Straight Line (Haversine)',
    metricHint: 'Determines the weight matrix used by Greedy when picking the next nearest stop.',

    calculateRoute: 'Calculate Route',
    calculatingRoute: 'Calculating Route...',
    needPointsHint: 'Please select at least 1 Start point and 1 Destination first.',

    warningOsrmTableFallback:
      'OSRM Table API is unreachable or rate-limited. Distance matrix fell back to Haversine automatically.',
    warningOsrmRouteFallback:
      'OSRM Route API failed to load road geometry. Displaying straight-line (Haversine) path.',
    routeErrorGeneric: 'An error occurred while calculating the route. Please try again.',

    matrixSourceOsrm: 'Matrix: Road Network (OSRM)',
    matrixSourceHaversine: 'Matrix: Straight Line (Haversine)',
    matrixSourceFallback: 'Matrix: Haversine (Fallback)',
    geometrySourceOsrm: 'Path: Road Network',
    geometrySourceStraight: 'Path: Straight Line',

    resultsTitle: 'Route Results & Details',
    activeModeBadgeSeq: 'Mode: Sequential',
    activeModeBadgeGreedy: 'Mode: Greedy Nearest Neighbor',
    visitOrderLabel: 'Visit Order',
    shortStart: 'Start',
    totalDistanceLabel: 'Total Distance',
    estimatedDurationLabel: 'Est. Duration',
    segmentsLabel: 'Segment Distance Breakdown',
    colSegment: 'Segment',
    colDistance: 'Distance',
    colDuration: 'Time',

    comparisonTitle: 'Route Efficiency Comparison',
    seqTotalLabel: 'Sequential',
    greedyTotalLabel: 'Greedy (Auto)',
    greedySaved: 'Greedy saved {km} km ({pct}%)',
    greedySame: 'Both modes have the exact same distance (0.00 km / 0.0%)',
    greedyLonger: 'Greedy is {km} km ({pct}%) longer',

    greedyStepsTitle: 'Greedy Algorithm Steps (Nearest Neighbor)',
    stepFromLabel: 'Step {step}: current position {from}',
    chosenBadge: 'Chosen',
    matrixTitle: 'Distance Matrix (km)',
    matrixLegend: 'Blue cells indicate edges selected by the Greedy algorithm.',

    simTitle: 'Trip Simulation',
    simPlay: 'Play',
    simPause: 'Pause',
    simReset: 'Reset',
    simSpeed: 'Speed',
    simFollowCamera: 'Follow vehicle',
    simDistanceLabel: '{done} / {total} km',
    simFinished: 'Arrived',

    legendStart: 'Start',
    legendDest: 'Dest',
    legendActiveRoute: 'Active Route',
    legendAltRoute: 'Comparison',
  },
};

/**
 * Membuat fungsi penerjemah `t(key, vars)` untuk bahasa tertentu dengan interpolasi `{var}`.
 * Mengembalikan `key` apabila kunci terjemahan tidak ditemukan.
 *
 * @param {'id' | 'en'} [lang='id'] - Kode bahasa aktif.
 * @returns {(key: string, vars?: Record<string, string | number>) => string} Fungsi penerjemah.
 */
export function createT(lang = 'id') {
  const dict = translations[lang] || translations.id;

  return function t(key, vars) {
    let text = dict[key] ?? translations.id[key] ?? key;
    if (vars && typeof vars === 'object') {
      for (const [varKey, varVal] of Object.entries(vars)) {
        text = text.replaceAll(`{${varKey}}`, String(varVal));
      }
    }
    return text;
  };
}
