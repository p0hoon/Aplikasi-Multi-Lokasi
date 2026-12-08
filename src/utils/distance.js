/**
 * Radius rata-rata Bumi dalam satuan meter.
 * Seluruh perhitungan internal jarak menggunakan satuan meter agar konsisten
 * dengan output OSRM API, lalu dikonversi ke kilometer saat ditampilkan di UI.
 */
export const EARTH_RADIUS_M = 6371000;

/**
 * Mengonversi nilai sudut dari derajat ke radian.
 *
 * @param {number} degrees - Sudut dalam satuan derajat.
 * @returns {number} Sudut dalam satuan radian.
 */
function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Menghitung jarak garis lurus (great-circle distance) antara dua koordinat
 * di permukaan bola Bumi menggunakan Rumus Haversine.
 *
 * Rumus Haversine:
 *   a = sin²(Δlat / 2) + cos(lat₁) · cos(lat₂) · sin²(Δlng / 2)
 *   c = 2 · atan2(√a, √(1 − a))
 *   d = R · c
 *
 * Digunakan sebagai opsi basis jarak garis lurus pada algoritma Greedy
 * sekaligus mekanisme fallback otomatis apabila OSRM API sedang offline/limit.
 *
 * Kompleksitas waktu: O(1).
 *
 * @param {{ lat: number, lng: number }} pointA - Koordinat titik pertama.
 * @param {{ lat: number, lng: number }} pointB - Koordinat titik kedua.
 * @returns {number} Jarak antar kedua titik dalam satuan meter.
 */
export function haversineDistance(pointA, pointB) {
  if (!pointA || !pointB) return 0;

  const dLat = toRadians(pointB.lat - pointA.lat);
  const dLng = toRadians(pointB.lng - pointA.lng);
  const lat1 = toRadians(pointA.lat);
  const lat2 = toRadians(pointB.lat);

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);

  const a =
    sinHalfLat * sinHalfLat +
    Math.cos(lat1) * Math.cos(lat2) * sinHalfLng * sinHalfLng;

  // Pembatasan nilai [0, 1] mencegah galat pembulatan floating-point pada titik antipodal
  const clampedA = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA));

  return EARTH_RADIUS_M * c;
}

/**
 * Membentuk Adjacency Matrix / Distance Matrix berukuran N × N (Array 2 dimensi)
 * dari daftar simpul lokasi menggunakan jarak Haversine.
 *
 * Nilai matrix[i][j] merepresentasikan jarak (meter) dari simpul indeks i ke j.
 * Matriks bersifat simetris (matrix[i][j] === matrix[j][i]) dan berdiagonal nol
 * (matrix[i][i] === 0).
 *
 * Kompleksitas waktu: O(N²), karena menghitung pasangan simpul i dan j untuk
 * seluruh segitiga atas matriks lalu menyalinnya ke sisi simetris.
 * Kompleksitas ruang: O(N²).
 *
 * @param {Array<{ lat: number, lng: number }>} nodes - Array simpul lokasi (indeks 0 = Start).
 * @returns {number[][]} Matriks jarak 2D berukuran N × N dalam satuan meter.
 */
export function buildHaversineMatrix(nodes) {
  const n = Array.isArray(nodes) ? nodes.length : 0;
  const matrix = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const dist = haversineDistance(nodes[i], nodes[j]);
      matrix[i][j] = dist;
      matrix[j][i] = dist;
    }
  }

  return matrix;
}

/**
 * Memformat jarak dari satuan meter ke kilometer dengan jumlah desimal tertentu.
 *
 * @param {number} meters - Jarak dalam satuan meter.
 * @param {number} [digits=2] - Jumlah angka di belakang koma.
 * @returns {string} String angka kilometer (misal "2.45"), atau "-" jika tidak valid.
 */
export function formatKm(meters, digits = 2) {
  if (!Number.isFinite(meters) || meters < 0) {
    return '-';
  }
  return (meters / 1000).toFixed(digits);
}

/**
 * Memformat durasi waktu tempuh dari detik menjadi teks yang mudah dibaca.
 *
 * @param {number | null | undefined} seconds - Durasi dalam satuan detik.
 * @param {'id' | 'en'} [lang='id'] - Bahasa label satuan waktu.
 * @returns {string} Durasi terformat (misal "12 mnt" atau "1 j 15 mnt"), atau "-" jika null.
 */
export function formatDuration(seconds, lang = 'id') {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '-';
  }

  const unitHour = lang === 'en' ? 'h' : 'j';
  const unitMin = lang === 'en' ? 'min' : 'mnt';
  const unitSec = lang === 'en' ? 'sec' : 'dtk';

  const rounded = Math.round(seconds);
  if (rounded < 60) {
    return `${rounded} ${unitSec}`;
  }

  const totalMinutes = Math.round(rounded / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes} ${unitMin}`;
  }
  if (minutes === 0) {
    return `${hours} ${unitHour}`;
  }
  return `${hours} ${unitHour} ${minutes} ${unitMin}`;
}
