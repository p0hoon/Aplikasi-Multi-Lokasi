import { haversineDistance } from './distance.js';

const OSRM_BASE_URL = 'https://router.project-osrm.org';
const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';

/**
 * Melakukan HTTP fetch dengan batas waktu (timeout) menggunakan AbortController
 * agar aplikasi tidak menggantung jika API publik sedang lambat atau tidak terjangkau.
 *
 * @param {string} url - URL tujuan permintaan.
 * @param {number} [timeoutMs=10000] - Batas waktu tunggu dalam milidetik.
 * @returns {Promise<Response>} Respons HTTP fetch.
 */
async function fetchWithTimeout(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
    return response;
  } finally {
    clearTimeout(timerId);
  }
}

/**
 * Memformat daftar titik koordinat { lat, lng } menjadi string parameter OSRM `lng,lat;...`.
 * Penting: OSRM dan GeoJSON memakai urutan longitude terlebih dahulu sebelum latitude.
 *
 * @param {Array<{ lat: number, lng: number }>} points - Daftar titik koordinat.
 * @returns {string} String koordinat berformat OSRM.
 */
function formatOsrmCoords(points) {
  return points.map((p) => `${p.lng},${p.lat}`).join(';');
}

/**
 * Mengambil geometri rute jalan raya beserta jarak dan durasi tiap segmen (legs)
 * dari OSRM Route API berdasarkan urutan titik yang diberikan.
 *
 * @param {Array<{ lat: number, lng: number }>} points - Daftar titik berurutan (minimal 2 titik).
 * @returns {Promise<{
 *   coordinates: Array<[number, number]>,
 *   distance: number,
 *   duration: number,
 *   legs: Array<{ distance: number, duration: number }>
 * }>} Data rute jalan raya dari OSRM.
 */
export async function getOsrmRoute(points) {
  if (!Array.isArray(points) || points.length < 2) {
    throw new Error('Minimal 2 titik diperlukan untuk meminta rute OSRM.');
  }

  const coordsParam = formatOsrmCoords(points);
  const url = `${OSRM_BASE_URL}/route/v1/driving/${coordsParam}?overview=full&geometries=geojson&steps=false`;

  const response = await fetchWithTimeout(url, 12000);
  if (!response.ok) {
    throw new Error(`OSRM Route HTTP ${response.status}`);
  }

  const data = await response.json();
  if (data.code !== 'Ok' || !Array.isArray(data.routes) || data.routes.length === 0) {
    throw new Error(`OSRM Route gagal: ${data.code || 'Unknown error'}`);
  }

  const route = data.routes[0];
  const coordinates = route.geometry?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    throw new Error('Geometri rute OSRM kosong.');
  }

  return {
    coordinates,
    distance: Number(route.distance) || 0,
    duration: Number(route.duration) || 0,
    legs: (route.legs || []).map((leg) => ({
      distance: Number(leg.distance) || 0,
      duration: Number(leg.duration) || 0,
    })),
  };
}

/**
 * Mengambil matriks jarak dan durasi jalan raya N × N dari OSRM Table API.
 * Jika terdapat sel yang bernilai null (misalnya titik berada di area tanpa akses jalan),
 * nilai sel tersebut otomatis diisi menggunakan rumus Haversine agar algoritma tetap berjalan.
 *
 * @param {Array<{ lat: number, lng: number }>} points - Daftar seluruh simpul lokasi.
 * @returns {Promise<{
 *   distances: number[][],
 *   durations: Array<Array<number | null>>
 * }>} Matriks jarak (meter) dan durasi (detik) berukuran N × N.
 */
export async function getOsrmDistanceMatrix(points) {
  if (!Array.isArray(points) || points.length < 2) {
    throw new Error('Minimal 2 titik diperlukan untuk matriks jarak OSRM.');
  }

  const coordsParam = formatOsrmCoords(points);
  const url = `${OSRM_BASE_URL}/table/v1/driving/${coordsParam}?annotations=distance,duration`;

  const response = await fetchWithTimeout(url, 12000);
  if (!response.ok) {
    throw new Error(`OSRM Table HTTP ${response.status}`);
  }

  const data = await response.json();
  if (data.code !== 'Ok' || !Array.isArray(data.distances)) {
    throw new Error(`OSRM Table gagal: ${data.code || 'Unknown error'}`);
  }

  const n = points.length;
  const distances = Array.from({ length: n }, () => new Array(n).fill(0));
  const durations = Array.from({ length: n }, () => new Array(n).fill(null));

  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (i === j) {
        distances[i][j] = 0;
        durations[i][j] = 0;
        continue;
      }

      const rawDist = data.distances?.[i]?.[j];
      // Isi sel null dengan jarak Haversine agar tidak memutus kalkulasi Greedy
      distances[i][j] =
        typeof rawDist === 'number' && Number.isFinite(rawDist)
          ? rawDist
          : haversineDistance(points[i], points[j]);

      const rawDur = data.durations?.[i]?.[j];
      durations[i][j] =
        typeof rawDur === 'number' && Number.isFinite(rawDur) ? rawDur : null;
    }
  }

  return { distances, durations };
}

/**
 * Mencari alamat atau nama tempat menggunakan Nominatim OpenStreetMap API.
 * Diprioritaskan di wilayah Surabaya / ITS menggunakan viewbox (bounded=0),
 * serta dipanggil secara eksplisit saat tombol Cari / Enter ditekan (mematuhi Usage Policy).
 *
 * @param {string} query - Kata kunci nama tempat atau alamat.
 * @param {'id' | 'en'} [lang='id'] - Bahasa hasil pencarian.
 * @returns {Promise<Array<{ id: string, name: string, lat: number, lng: number }>>} Daftar hasil lokasi.
 */
export async function searchPlaces(query, lang = 'id') {
  const trimmed = String(query || '').trim();
  if (!trimmed) {
    return [];
  }

  const params = new URLSearchParams({
    format: 'jsonv2',
    q: trimmed,
    limit: '6',
    'accept-language': lang,
    countrycodes: 'id',
    // Viewbox sekitar Surabaya & Kampus ITS (west, north, east, south)
    viewbox: '112.60,-7.15,112.90,-7.40',
    bounded: '0',
  });

  const url = `${NOMINATIM_BASE_URL}/search?${params.toString()}`;
  const response = await fetchWithTimeout(url, 10000);

  if (!response.ok) {
    throw new Error(`Nominatim search HTTP ${response.status}`);
  }

  const items = await response.json();
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item) => ({
      id: String(item.place_id ?? `${item.lat}-${item.lon}`),
      name: item.display_name || trimmed,
      lat: Number.parseFloat(item.lat),
      lng: Number.parseFloat(item.lon),
    }))
    .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));
}

/**
 * Mengubah koordinat peta (lat, lng) menjadi nama jalan/tempat singkat
 * melalui Nominatim Reverse Geocoding API.
 * Mengembalikan null apabila gagal atau terkena rate-limit agar interaksi peta tetap lancar.
 *
 * @param {number} lat - Koordinat latitude.
 * @param {number} lng - Koordinat longitude.
 * @param {'id' | 'en'} [lang='id'] - Bahasa label alamat.
 * @returns {Promise<string | null>} Nama lokasi singkat atau null jika gagal.
 */
export async function reverseGeocode(lat, lng, lang = 'id') {
  try {
    const params = new URLSearchParams({
      format: 'jsonv2',
      lat: String(lat),
      lon: String(lng),
      'accept-language': lang,
      zoom: '17',
    });

    const url = `${NOMINATIM_BASE_URL}/reverse?${params.toString()}`;
    const response = await fetchWithTimeout(url, 6000);
    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    if (!data) {
      return null;
    }

    const addr = data.address || {};
    const primary =
      data.name ||
      addr.amenity ||
      addr.building ||
      addr.road ||
      addr.pedestrian ||
      addr.neighbourhood ||
      addr.suburb;

    const secondary = addr.suburb || addr.village || addr.city_district;

    if (primary && secondary && primary !== secondary) {
      return `${primary}, ${secondary}`;
    }
    if (primary) {
      return primary;
    }
    if (typeof data.display_name === 'string' && data.display_name.trim()) {
      return data.display_name.split(',').slice(0, 2).join(',').trim();
    }
    return null;
  } catch {
    return null;
  }
}
