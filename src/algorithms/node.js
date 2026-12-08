/**
 * @typedef {Object} LocationNode
 * @property {string} id - Pengenal unik simpul (node) dalam daftar titik lokasi.
 * @property {'start' | 'destination'} type - Peran simpul: 'start' untuk titik awal, 'destination' untuk titik tujuan.
 * @property {string} name - Nama atau label alamat titik lokasi yang ditampilkan di UI.
 * @property {number} lat - Koordinat garis lintang (latitude) dalam derajat desimal.
 * @property {number} lng - Koordinat garis bujur (longitude) dalam derajat desimal.
 */

/**
 * Membuat objek simpul (Node) terstruktur untuk merepresentasikan lokasi pada graf navigasi.
 *
 * Struktur data Node menyimpan identitas, peran (titik awal atau tujuan), label nama,
 * serta koordinat geografis (latitude dan longitude) yang digunakan oleh algoritma
 * routing dan kalkulasi matriks jarak.
 *
 * @param {Object} params - Parameter inisialisasi simpul lokasi.
 * @param {string} [params.id] - ID unik simpul; jika kosong akan dibuat otomatis.
 * @param {'start' | 'destination'} [params.type='destination'] - Jenis simpul lokasi.
 * @param {string} [params.name=''] - Nama lokasi atau alamat.
 * @param {number} params.lat - Koordinat latitude.
 * @param {number} params.lng - Koordinat longitude.
 * @returns {LocationNode} Objek Node yang telah dinormalisasi.
 */
export function createNode({ id, type = 'destination', name = '', lat, lng }) {
  const numericLat = Number(lat);
  const numericLng = Number(lng);

  if (!Number.isFinite(numericLat) || !Number.isFinite(numericLng)) {
    throw new Error('Koordinat latitude dan longitude harus berupa angka yang valid.');
  }

  return {
    id: id || `node-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: type === 'start' ? 'start' : 'destination',
    name: String(name || `${numericLat.toFixed(5)}, ${numericLng.toFixed(5)}`),
    lat: numericLat,
    lng: numericLng,
  };
}
