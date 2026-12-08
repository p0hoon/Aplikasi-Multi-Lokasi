# Navigasi Multi-Tujuan

Aplikasi web navigasi multi-lokasi dan multi-tujuan (mirip fitur *multi-stop* Grab/Gojek) untuk tugas mata kuliah Struktur Data. Aplikasi ini dipakai untuk membandingkan penentuan urutan rute **Sesuai Urutan (Sequential)** dan algoritma **Greedy Nearest Neighbor** di peta 2D/3D dengan titik fokus awal di sekitar Kampus ITS Surabaya (`-7.282356, 112.794925`).

Demo online: https://p0hoon.github.io/Aplikasi-Multi-Lokasi/

## Demo / Simulasi

<!-- Ganti file docs/demo.gif dan tautan di bawah dengan rekaman layar aplikasi -->
![Demo aplikasi](docs/demo.gif)

[Link video demo](https://example.com/ganti-dengan-tautan-video-demo)

## Fitur

- Pilih 1 titik awal (pin hijau `S`) dan sampai 15 titik tujuan (pin merah bernomor) lewat klik di peta atau pencarian tempat (Nominatim OSM).
- Geser posisi pin langsung di peta (*drag*), ubah urutan daftar tujuan (tombol naik/turun atau *drag* kartu), hapus per titik, atau reset semua.
- Toggle tampilan peta 2D (`pitch 0°`) dan 3D (`pitch 60°` dengan bangunan 3D) plus tombol kembali ke fokus Kampus ITS.
- Dua mode penentuan rute: **Sesuai Urutan** (mengikuti input) dan **Otomatis / Greedy Nearest Neighbor** (selalu ambil tujuan terdekat yang belum dikunjungi).
- Dua pilihan basis jarak untuk Greedy: jarak jalan raya lewat **OSRM Table API** atau jarak garis lurus **Haversine** (sekalian jadi *fallback* otomatis kalau OSRM lagi offline atau kena limit).
- Menampilkan rute aktif (garis biru) dan pembandingnya (garis abu-abu putus-putus), lencana urutan kunjungan (`#1`, `#2`, ...) di marker, rincian jarak per ruas, kartu perbandingan selisih km/persentase, log langkah Greedy, dan tabel Distance Matrix.
- Simulasi kendaraan menyusuri rute (Play/Pause/Reset, kecepatan `1x`/`2x`/`4x`, dan opsi ikuti kamera).
- Switch bahasa `ID | EN` di pojok kanan atas, serta tampilan *bottom sheet* dan *quick-bar* yang rapi saat dibuka dari HP.

## Tech Stack

- React + Vite (JavaScript murni)
- Tailwind CSS
- MapLibre GL JS + vektor tile OpenFreeMap (`liberty`)
- OSRM Public API (`route` dan `table`)
- Nominatim OSM API (pencarian tempat & *reverse geocoding*)
- Lucide React (ikon)

## Struktur Folder

Logika struktur data dan algoritma dipisah di `src/algorithms/` dan `src/utils/` biar gampang dibaca dan dijelaskan:

```text
Proyek2 Strukdat/
├── index.html
├── package.json
├── vite.config.js
├── scripts/
│   └── test-algorithms.mjs       # Unit test algoritma & fungsi jarak
└── src/
    ├── main.jsx
    ├── index.css                 # Styling Tailwind + CSS marker & animasi
    ├── App.jsx                   # State utama & layout desktop/mobile
    ├── algorithms/
    │   ├── node.js               # Struktur data Node lokasi
    │   ├── sequentialRouter.js   # Mode 1: rute sesuai urutan O(N)
    │   └── greedyRouter.js       # Mode 2: Greedy Nearest Neighbor O(N²)
    ├── utils/
    │   ├── distance.js           # Rumus Haversine, matriks jarak, formatter km/waktu
    │   ├── osrmService.js        # Request ke OSRM & Nominatim
    │   ├── routePlanner.js       # Gabungkan perhitungan rute + fallback otomatis
    │   ├── animation.js          # Interpolasi posisi & arah kendaraan
    │   └── translations.js       # Kamus label ID dan EN
    └── components/
        ├── MapView.jsx           # Peta MapLibre 2D/3D, marker, polyline, simulasi
        └── Sidebar.jsx           # Panel kontrol & hasil (sidebar desktop / bottom sheet HP)
```

## Struktur Data & Algoritma

### Struktur Data yang Dipakai

1. **Node (`src/algorithms/node.js`)**
   Setiap titik di peta disimpan sebagai objek `{ id, type, name, lat, lng }`, dengan `type` bernilai `'start'` atau `'destination'`.
2. **Array / List (`nodes`, `routeOrder`, `segments`)**
   `nodes` berisi `[Start, Tujuan1, Tujuan2, ...]` dengan indeks `0` selalu titik awal. Hasil urutan kunjungan disimpan di `routeOrder`, misalnya `[0, 3, 1, 2]` (artinya `Start -> Tujuan 3 -> Tujuan 1 -> Tujuan 2`).
3. **Set (`visited` di `src/algorithms/greedyRouter.js`)**
   Dipakai oleh Greedy (`new Set([0])`) untuk menandai indeks mana saja yang sudah dilewati. Cek `!visited.has(j)` dan tambah `visited.add(bestIndex)` berjalan dalam `O(1)`.
4. **Distance Matrix (`matrix`, array 2D `N × N`)**
   Menyimpan jarak antar semua pasangan simpul dalam satuan meter. Contoh matriks 4 simpul:

   | Simpul | S (0) | 1 | 2 | 3 |
   | :--- | :---: | :---: | :---: | :---: |
   | **S (0)** | 0 | 5000 | 3000 | 1000 |
   | **1** | 5000 | 0 | 1500 | 6000 |
   | **2** | 3000 | 1500 | 0 | 1200 |
   | **3** | 1000 | 6000 | 1200 | 0 |

   Kalau pakai Haversine, matriks ini selalu simetris (`matrix[i][j] === matrix[j][i]`). Kalau pakai jalan raya OSRM, nilainya bisa beda arah pergi vs pulang karena ada jalan satu arah atau putar balik.

### Alur Sequential vs Greedy Nearest Neighbor

Mode **Sequential** tidak melakukan pencarian apa pun — cukup menyusun `routeOrder = [0, 1, ..., N - 1]` lalu menjumlahkan jarak antar titik berurutan.

Mode **Greedy Nearest Neighbor** mulai dari titik `0` (`current = 0`), lalu di tiap langkah memindai semua simpul yang belum ada di `visited` untuk mencari jarak terdekat berikutnya:

```mermaid
flowchart TD
    A["Mulai dengan nodes dan Distance Matrix N x N"] --> B["Set visited = {0}, routeOrder = [0], current = 0"]
    B --> C{"visited.size < N ?"}
    C -- Tidak --> G["Kembalikan routeOrder, segments, steps"]
    C -- Ya --> D["Cek semua indeks j yang belum ada di visited"]
    D --> E["Ambil j dengan matrix[current][j] terkecil"]
    E --> F["Masukkan j ke visited & routeOrder, lalu current = j"]
    F --> C
```

Pseudocode singkatnya:

```text
FUNCTION computeSequentialRoute(nodes, matrix):
    routeOrder <- [0, 1, ..., length(nodes) - 1]
    FOR i <- 0 TO length(routeOrder) - 2:
        catat segmen (routeOrder[i] -> routeOrder[i + 1]) dan tambah total jarak
    RETURN routeOrder, segments, decisionTotal

FUNCTION computeGreedyRoute(nodes, matrix):
    visited <- SET(0)
    routeOrder <- [0]
    current <- 0
    WHILE size(visited) < length(nodes):
        cari j di luar visited dengan matrix[current][j] terkecil
        tambahkan j ke visited dan routeOrder
        catat segmen (current -> j) dan langkah kandidat
        current <- j
    RETURN routeOrder, segments, decisionTotal, steps
```

### Basis Jarak OSRM vs Haversine & Fallback

- **Jalan Raya (OSRM):** Menghitung jarak asli mengikuti jalan raya, belokan, dan aturan satu arah lewat `router.project-osrm.org`.
- **Garis Lurus (Haversine):** Menghitung jarak lengkung permukaan Bumi langsung antar koordinat (`R = 6.371.000 m`) secara lokal tanpa internet. Jalur yang digambar di peta tetap dimintakan rute jalannya ke OSRM supaya kelihatan bedanya.
- **Fallback Otomatis:** Kalau OSRM Table API error/limit (atau ada sel bernilai `null`), matriks jarak langsung diganti dengan Haversine dan muncul notifikasi peringatan di panel. Kalau OSRM Route API yang gagal, peta menggambar garis lurus antar titik.

### Kompleksitas Waktu (Big-O)

Dengan `N` jumlah seluruh titik (`1` Start + `N - 1` tujuan):

- **Sequential Router:** `O(N)` — hanya satu kali loop sepanjang `N - 1` segmen.
- **Build Haversine Matrix:** `O(N²)` — mengisi pasangan segitiga atas matriks berukuran `N × N`.
- **Greedy Nearest Neighbor:** `O(N²)` — loop luar berjalan `N - 1` kali, masing-masing memindai kandidat tersisa hingga `N` simpul memakai pengecekan `Set.has()` (`O(1)`), total `N(N - 1)/2` perbandingan.

> **Catatan tentang hasil Greedy:**
> Masalah mencari rute terpendek melewati banyak titik merupakan variasi *Travelling Salesman Problem* (TSP) yang bersifat **NP-hard**. Karena Greedy selalu memilih jarak terdekat saat ini tanpa melihat langkah setelahnya, hasilnya tidak selalu paling pendek secara keseluruhan. Misalnya dari Start `S`, tujuan `A` berjarak `1.0 km` ke barat dan `B` `1.1 km` ke timur, sedangkan `C` dan `D` juga berada di timur dekat `B`. Greedy akan ke `A` dulu lalu balik jauh ke timur, sehingga total jaraknya bisa lebih panjang daripada ke gugusan timur lebih dulu (atau bahkan kadang lebih panjang dari urutan input saat pakai Haversine di area yang dipisahkan sungai/danau).

## Cara Menjalankan

Prasyarat: **Node.js ≥ 20**.

```bash
npm install
npm run dev
```

Buka `http://localhost:5173` di browser. Perintah lain yang tersedia:

```bash
npm run test:algo   # jalankan unit test algoritma & utilitas
npm run build       # build produksi ke folder dist/
npm run preview     # cek hasil build produksi secara lokal
```

Catatan untuk Windows: jika PowerShell memblokir perintah `npm` karena *execution policy* pada `npm.ps1`, gunakan `npm.cmd` (mis. `npm.cmd run dev`) atau jalankan lewat Command Prompt (`cmd`). Setiap *push* ke branch `main` juga otomatis menjalankan `test:algo`, build, dan deploy ke GitHub Pages lewat `.github/workflows/deploy.yml`.

## Catatan & Sumber Data

- Peta dasar dan label oleh OpenStreetMap & OpenFreeMap.
- Routing jalan raya oleh OSRM (`router.project-osrm.org`).
- Geocoding alamat oleh Nominatim OSM (pencarian hanya dikirim saat tombol Cari / Enter ditekan, tanpa *autocomplete* per ketukan tombol).
