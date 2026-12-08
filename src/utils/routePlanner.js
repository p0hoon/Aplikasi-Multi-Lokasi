import { computeSequentialRoute } from '../algorithms/sequentialRouter.js';
import { computeGreedyRoute } from '../algorithms/greedyRouter.js';
import { buildHaversineMatrix, haversineDistance } from './distance.js';
import { getOsrmDistanceMatrix, getOsrmRoute } from './osrmService.js';

/**
 * Mengambil geometri rute jalan raya dari OSRM untuk urutan kunjungan tertentu,
 * serta melakukan fallback otomatis ke garis lurus (Haversine) apabila OSRM gagal.
 *
 * @param {Array<Object>} nodes - Daftar seluruh simpul lokasi.
 * @param {{ routeOrder: number[], segments: Array<Object>, decisionTotal: number }} plan - Rencana urutan rute.
 * @param {Array<string>} warnings - Array penampung kunci peringatan UI.
 * @returns {Promise<{
 *   routeOrder: number[],
 *   segments: Array<Object>,
 *   totalDistance: number,
 *   totalDuration: number | null,
 *   decisionTotal: number,
 *   coordinates: Array<[number, number]>,
 *   geometrySource: 'osrm' | 'straight'
 * }>} Data lengkap rute beserta geometri untuk digambar di peta.
 */
async function resolveDrawnRoute(nodes, plan, warnings) {
  const orderedPoints = plan.routeOrder.map((index) => nodes[index]);

  try {
    const osrmRoute = await getOsrmRoute(orderedPoints);

    const segments = plan.segments.map((seg, idx) => {
      const leg = osrmRoute.legs?.[idx];
      const fallbackDist = haversineDistance(nodes[seg.fromIndex], nodes[seg.toIndex]);
      return {
        ...seg,
        distance: Number.isFinite(leg?.distance) ? leg.distance : fallbackDist,
        duration: Number.isFinite(leg?.duration) ? leg.duration : null,
      };
    });

    const sumDistance = segments.reduce((acc, s) => acc + s.distance, 0);
    const totalDistance = Number.isFinite(osrmRoute.distance) && osrmRoute.distance > 0
      ? osrmRoute.distance
      : sumDistance;

    return {
      ...plan,
      segments,
      totalDistance,
      totalDuration: Number.isFinite(osrmRoute.duration) ? osrmRoute.duration : null,
      coordinates: osrmRoute.coordinates,
      geometrySource: 'osrm',
    };
  } catch {
    if (!warnings.includes('warningOsrmRouteFallback')) {
      warnings.push('warningOsrmRouteFallback');
    }

    const segments = plan.segments.map((seg) => ({
      ...seg,
      distance: haversineDistance(nodes[seg.fromIndex], nodes[seg.toIndex]),
      duration: null,
    }));

    const totalDistance = segments.reduce((acc, s) => acc + s.distance, 0);
    const coordinates = orderedPoints.map((p) => [p.lng, p.lat]);

    return {
      ...plan,
      segments,
      totalDistance,
      totalDuration: null,
      coordinates,
      geometrySource: 'straight',
    };
  }
}

/**
 * Mengorkestrasi perhitungan rute untuk kedua mode (Sequential dan Greedy) sekaligus
 * dengan basis matriks jarak pilihan pengguna ('road' atau 'haversine').
 *
 * Alur eksekusi:
 * 1. Membentuk Distance Matrix N × N (dari OSRM Table API untuk basis 'road' dengan
 *    fallback otomatis Haversine jika offline/limit, atau langsung Haversine untuk basis 'haversine').
 * 2. Menjalankan `computeSequentialRoute` dan `computeGreedyRoute` pada matriks tersebut.
 * 3. Mengambil geometri rute jalan raya via OSRM Route API secara berurutan
 *    (menggunakan kembali hasil jika kedua urutan identik agar hemat kuota API).
 *
 * @param {Array<Object>} nodes - Daftar simpul (indeks 0 = Start, sisanya = Destinations).
 * @param {'road' | 'haversine'} [metric='road'] - Basis jarak untuk matriks keputusan Greedy.
 * @returns {Promise<{
 *   nodes: Array<Object>,
 *   matrix: number[][],
 *   matrixSource: 'osrm' | 'haversine' | 'haversine-fallback',
 *   warnings: string[],
 *   sequential: Object,
 *   greedy: Object
 * }>} Hasil lengkap perhitungan kedua rute untuk ditampilkan dan dibandingkan.
 */
export async function planRoutes(nodes, metric = 'road') {
  if (!Array.isArray(nodes) || nodes.length < 2) {
    throw new Error('Minimal dibutuhkan 1 titik awal dan 1 titik tujuan.');
  }

  const warnings = [];
  let matrix;
  let matrixSource;

  // Langkah 1: Membentuk Distance Matrix N × N sesuai basis jarak
  if (metric === 'road') {
    try {
      const table = await getOsrmDistanceMatrix(nodes);
      matrix = table.distances;
      matrixSource = 'osrm';
    } catch {
      matrix = buildHaversineMatrix(nodes);
      matrixSource = 'haversine-fallback';
      warnings.push('warningOsrmTableFallback');
    }
  } else {
    matrix = buildHaversineMatrix(nodes);
    matrixSource = 'haversine';
  }

  // Langkah 2: Jalankan kedua algoritma routing di atas Distance Matrix yang sama
  const seqPlan = computeSequentialRoute(nodes, matrix);
  const greedyPlan = computeGreedyRoute(nodes, matrix);

  // Langkah 3: Ambil rute polyline OSRM secara sekuensial (hindari rate-limit burst)
  const sequentialResult = await resolveDrawnRoute(nodes, seqPlan, warnings);

  const isSameOrder =
    seqPlan.routeOrder.length === greedyPlan.routeOrder.length &&
    seqPlan.routeOrder.every((val, idx) => val === greedyPlan.routeOrder[idx]);

  let greedyResult;
  if (isSameOrder) {
    greedyResult = {
      ...sequentialResult,
      ...greedyPlan,
      segments: sequentialResult.segments.map((seg, idx) => ({
        ...seg,
        matrixDistance: greedyPlan.segments[idx]?.matrixDistance ?? seg.matrixDistance,
      })),
    };
  } else {
    greedyResult = await resolveDrawnRoute(nodes, greedyPlan, warnings);
  }

  return {
    nodes,
    matrix,
    matrixSource,
    warnings,
    sequential: sequentialResult,
    greedy: greedyResult,
  };
}
