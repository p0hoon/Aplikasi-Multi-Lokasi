import { haversineDistance } from './distance.js';

/**
 * Menghitung sudut arah (bearing) dalam derajat (0° = Utara, 90° = Timur)
 * dari titik koordinat [lng1, lat1] menuju [lng2, lat2].
 *
 * @param {[number, number]} fromCoord - Koordinat awal [lng, lat].
 * @param {[number, number]} toCoord - Koordinat tujuan [lng, lat].
 * @returns {number} Sudut arah dalam derajat [0, 360).
 */
export function computeBearing(fromCoord, toCoord) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const toDeg = (rad) => (rad * 180) / Math.PI;

  const lat1 = toRad(fromCoord[1]);
  const lat2 = toRad(toCoord[1]);
  const dLng = toRad(toCoord[0] - fromCoord[0]);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

  const angle = toDeg(Math.atan2(y, x));
  return (angle + 360) % 360;
}

/**
 * Membangun indeks jarak kumulatif sepanjang daftar koordinat polyline [lng, lat]
 * untuk kebutuhan interpolasi animasi kendaraan yang halus.
 *
 * @param {Array<[number, number]>} coords - Daftar koordinat jalur [lng, lat].
 * @returns {{
 *   coords: Array<[number, number]>,
 *   cumDistances: number[],
 *   totalLength: number
 * }} Struktur indeks jarak kumulatif jalur.
 */
export function buildPathIndex(coords) {
  if (!Array.isArray(coords) || coords.length === 0) {
    return { coords: [], cumDistances: [], totalLength: 0 };
  }

  const cumDistances = new Array(coords.length).fill(0);
  let total = 0;

  for (let i = 1; i < coords.length; i += 1) {
    const prev = { lat: coords[i - 1][1], lng: coords[i - 1][0] };
    const curr = { lat: coords[i][1], lng: coords[i][0] };
    total += haversineDistance(prev, curr);
    cumDistances[i] = total;
  }

  return {
    coords,
    cumDistances,
    totalLength: total,
  };
}

/**
 * Menginterpolasi posisi [lng, lat] dan sudut arah (bearing) pada jarak tempuh tertentu
 * sepanjang jalur menggunakan pencarian biner O(log M).
 *
 * @param {{ coords: Array<[number, number]>, cumDistances: number[], totalLength: number }} pathIndex - Indeks jalur.
 * @param {number} distanceMeters - Jarak tempuh dari titik awal jalur (meter).
 * @returns {{ lng: number, lat: number, bearing: number } | null} Posisi dan arah kendaraan.
 */
export function pointAtDistance(pathIndex, distanceMeters) {
  const { coords, cumDistances, totalLength } = pathIndex || {};
  if (!coords || coords.length === 0) {
    return null;
  }

  if (coords.length === 1 || totalLength <= 0) {
    return { lng: coords[0][0], lat: coords[0][1], bearing: 0 };
  }

  const target = Math.max(0, Math.min(totalLength, distanceMeters));

  // Binary search untuk menemukan segmen [low, low + 1] yang memuat jarak target
  let low = 0;
  let high = cumDistances.length - 2;
  while (low < high) {
    const mid = Math.floor((low + high + 1) / 2);
    if (cumDistances[mid] <= target) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }

  const segStartDist = cumDistances[low];
  const segEndDist = cumDistances[low + 1];
  const segLen = segEndDist - segStartDist;
  const p1 = coords[low];
  const p2 = coords[low + 1];

  const t = segLen > 0 ? (target - segStartDist) / segLen : 0;
  const lng = p1[0] + (p2[0] - p1[0]) * t;
  const lat = p1[1] + (p2[1] - p1[1]) * t;

  let bearing = 0;
  if (segLen > 0) {
    bearing = computeBearing(p1, p2);
  } else {
    // Cari segmen terdekat yang memiliki panjang > 0 agar arah kendaraan tetap konsisten
    for (let k = low + 1; k < coords.length - 1; k += 1) {
      if (cumDistances[k + 1] > cumDistances[k]) {
        bearing = computeBearing(coords[k], coords[k + 1]);
        break;
      }
    }
  }

  return { lng, lat, bearing };
}
