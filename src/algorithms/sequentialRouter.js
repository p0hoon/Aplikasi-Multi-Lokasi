/**
 * @typedef {Object} RouteSegmentDecision
 * @property {number} fromIndex - Indeks simpul asal pada array `nodes`.
 * @property {number} toIndex - Indeks simpul tujuan pada array `nodes`.
 * @property {number} matrixDistance - Jarak segmen (meter) berdasarkan Distance Matrix.
 */

/**
 * Menghitung rute kunjungan secara sekuensial (Mode 1: Sesuai Urutan Input).
 *
 * Algoritma ini mengunjungi simpul Start (indeks 0) lalu seluruh simpul tujuan
 * tepat sesuai urutan yang dimasukkan pengguna: [0, 1, 2, ..., N - 1].
 * Tidak ada proses pencarian atau pengurutan ulang pada daftar simpul.
 *
 * Struktur data yang digunakan:
 * - Array/List `nodes`: daftar simpul dengan indeks 0 sebagai Start.
 * - Array/List `routeOrder`: urutan indeks kunjungan linear `[0, 1, ..., N - 1]`.
 * - Distance Matrix `matrix`: array 2D berukuran N × N untuk membaca jarak antar segmen.
 *
 * Kompleksitas waktu: O(N), karena cukup melakukan satu kali iterasi linear
 * sebanyak N - 1 segmen dari indeks awal hingga akhir.
 *
 * @param {Array<Object>} nodes - Daftar simpul lokasi (indeks 0 wajib berupa titik Start).
 * @param {number[][]} matrix - Matriks jarak 2D berukuran N × N dalam satuan meter.
 * @returns {{
 *   routeOrder: number[],
 *   segments: RouteSegmentDecision[],
 *   decisionTotal: number
 * }} Hasil urutan kunjungan sekuensial, rincian segmen, dan total jarak matriks.
 */
export function computeSequentialRoute(nodes, matrix) {
  const n = Array.isArray(nodes) ? nodes.length : 0;

  if (n === 0) {
    return {
      routeOrder: [],
      segments: [],
      decisionTotal: 0,
    };
  }

  if (n === 1) {
    return {
      routeOrder: [0],
      segments: [],
      decisionTotal: 0,
    };
  }

  // Array urutan kunjungan tetap mengikuti indeks input pengguna: 0 -> 1 -> ... -> N-1
  const routeOrder = [];
  for (let i = 0; i < n; i += 1) {
    routeOrder.push(i);
  }

  const segments = [];
  let decisionTotal = 0;

  // Iterasi linear O(N) untuk mencatat setiap segmen perjalanan dan menjumlahkan jaraknya
  for (let i = 0; i < routeOrder.length - 1; i += 1) {
    const fromIndex = routeOrder[i];
    const toIndex = routeOrder[i + 1];
    const rawDistance = matrix?.[fromIndex]?.[toIndex];
    const matrixDistance = Number.isFinite(rawDistance) ? rawDistance : 0;

    segments.push({
      fromIndex,
      toIndex,
      matrixDistance,
    });
    decisionTotal += matrixDistance;
  }

  return {
    routeOrder,
    segments,
    decisionTotal,
  };
}
