/**
 * @typedef {Object} GreedyCandidate
 * @property {number} index - Indeks simpul tujuan kandidat yang belum dikunjungi.
 * @property {number} distance - Jarak (meter) dari simpul saat ini ke kandidat tersebut.
 */

/**
 * @typedef {Object} GreedyStepLog
 * @property {number} stepNumber - Nomor langkah pengambilan keputusan (dimulai dari 1).
 * @property {number} fromIndex - Indeks simpul posisi saat ini.
 * @property {GreedyCandidate[]} candidates - Seluruh kandidat yang dipertimbangkan pada langkah ini.
 * @property {number} chosenIndex - Indeks simpul terdekat yang dipilih.
 * @property {number} chosenDistance - Jarak menuju simpul terpilih (meter).
 */

/**
 * Menghitung urutan kunjungan optimal secara lokal menggunakan algoritma
 * Greedy Nearest Neighbor (Mode 2: Otomatis).
 *
 * Cara kerja algoritma:
 * 1. Mulai dari simpul Start (indeks 0), masukkan indeks 0 ke dalam `routeOrder`
 *    dan tandai sebagai sudah dikunjungi pada struktur data `Set` (`visited`).
 * 2. Selama jumlah simpul yang dikunjungi (`visited.size`) kurang dari total simpul N:
 *    - Telusuri seluruh simpul `j` yang belum ada di `visited` (`!visited.has(j)`).
 *    - Pilih simpul `j` dengan jarak `matrix[current][j]` terkecil (perbandingan `<` ketat,
 *      sehingga jika jarak sama persis maka indeks terkecil yang dipilih).
 *    - Tambahkan simpul terpilih ke `routeOrder` dan `visited`, catat segmen serta log langkahnya,
 *      lalu pindahkan posisi `current` ke simpul tersebut.
 *
 * Struktur data eksplisit yang digunakan:
 * - Array/List `nodes` dan `routeOrder`: menyimpan daftar simpul dan hasil urutan kunjungan.
 * - `Set` (`visited`): melacak simpul yang sudah dikunjungi dengan pengecekan O(1).
 * - Distance Matrix `matrix`: array 2D berukuran N × N sebagai sumber bobot jarak antar simpul.
 *
 * Kompleksitas waktu: O(N²), karena loop luar berjalan N - 1 kali dan pada setiap iterasi
 * melakukan pemindaian kandidat hingga N simpul (N(N-1)/2 operasi perbandingan).
 *
 * @param {Array<Object>} nodes - Daftar simpul lokasi (indeks 0 wajib berupa titik Start).
 * @param {number[][]} matrix - Matriks jarak 2D berukuran N × N dalam satuan meter.
 * @returns {{
 *   routeOrder: number[],
 *   segments: Array<{ fromIndex: number, toIndex: number, matrixDistance: number }>,
 *   decisionTotal: number,
 *   steps: GreedyStepLog[]
 * }} Hasil urutan Greedy, daftar segmen, total jarak matriks, dan log langkah pembelajaran.
 */
export function computeGreedyRoute(nodes, matrix) {
  const n = Array.isArray(nodes) ? nodes.length : 0;

  if (n === 0) {
    return {
      routeOrder: [],
      segments: [],
      decisionTotal: 0,
      steps: [],
    };
  }

  // Struktur data Set untuk melacak simpul yang telah dikunjungi secara eksplisit (lookup O(1))
  const visited = new Set([0]);
  // Array urutan kunjungan dimulai dari simpul Start (indeks 0)
  const routeOrder = [0];
  const segments = [];
  const steps = [];
  let decisionTotal = 0;
  let current = 0;
  let stepNumber = 1;

  // Ulangi hingga seluruh simpul tujuan masuk ke dalam Set visited
  while (visited.size < n) {
    let bestIndex = -1;
    let minDistance = Infinity;
    const candidates = [];

    for (let j = 0; j < n; j += 1) {
      if (visited.has(j)) {
        continue;
      }

      const rawDistance = matrix?.[current]?.[j];
      const distance = Number.isFinite(rawDistance) ? rawDistance : Infinity;
      candidates.push({ index: j, distance });

      // Perbandingan ketat '<' menjamin tie-breaker selalu memilih indeks terkecil
      if (distance < minDistance) {
        minDistance = distance;
        bestIndex = j;
      }
    }

    // Pengaman apabila matriks tidak lengkap / tidak ada kandidat valid tersisa
    if (bestIndex === -1) {
      for (let j = 0; j < n; j += 1) {
        if (!visited.has(j)) {
          bestIndex = j;
          minDistance = 0;
          break;
        }
      }
    }

    visited.add(bestIndex);
    routeOrder.push(bestIndex);

    const resolvedDistance = Number.isFinite(minDistance) ? minDistance : 0;
    segments.push({
      fromIndex: current,
      toIndex: bestIndex,
      matrixDistance: resolvedDistance,
    });

    steps.push({
      stepNumber,
      fromIndex: current,
      candidates,
      chosenIndex: bestIndex,
      chosenDistance: resolvedDistance,
    });

    decisionTotal += resolvedDistance;
    current = bestIndex;
    stepNumber += 1;
  }

  return {
    routeOrder,
    segments,
    decisionTotal,
    steps,
  };
}
