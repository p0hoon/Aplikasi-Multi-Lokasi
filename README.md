# Aplikasi Web Navigasi Multi-Tujuan (Multi-Stop Route Planner)

🌐 **Demo Online:** https://p0hoon.github.io/Aplikasi-Multi-Lokasi/

Aplikasi web navigasi interaktif multi-lokasi dan multi-tujuan (serupa fitur *multi-stop* pada layanan ride-hailing seperti Grab/Gojek) yang dibangun untuk tugas mata kuliah **Struktur Data**. Aplikasi ini memvisualisasikan perbandingan penentuan urutan rute antara pendekatan **Sesuai Urutan (Sequential)** dan algoritma **Greedy Nearest Neighbor** pada peta 2D/3D yang berfokus otomatis ke area **Kampus ITS Surabaya** (`-7.282356, 112.794925`).

---

## ✨ Fitur Utama

1. **Manajemen Titik Lokasi Interaktif:**
   - Menentukan **1 Titik Awal (Start)** berpin hijau dan hingga **15 Titik Tujuan (Destinations)** berpin merah bernomor urut melalui klik langsung pada peta atau kotak pencarian alamat (**Nominatim OSM**).
   - Mendukung *drag-and-drop* marker langsung di peta, ubah urutan tujuan (tombol ▲/▼ atau *drag-and-drop* kartu di sidebar), hapus titik individual, serta *Reset Semua*.
2. **Peta Vektor 2D & 3D (MapLibre GL JS + OpenFreeMap):**
   - Mendukung **Toggle Mode 2D (`pitch 0°`)** dan **Mode 3D (`pitch 60°` + bangunan 3D *extrusion*)**.
   - Tombol cepat **Fokus ke Kampus ITS** untuk mengembalikan kamera ke area ITS Surabaya.
3. **Dua Mode Perhitungan Rute:**
   - **Sesuai Urutan (Sequential):** Mengunjungi seluruh titik tepat sesuai urutan input pengguna.
   - **Otomatis (Greedy Nearest Neighbor):** Dari posisi saat ini selalu memilih titik tujuan terdekat yang belum dikunjungi hingga seluruh titik selesai.
4. **Dua Pilihan Basis Jarak untuk Algoritma Greedy:**
   - **Jalan Raya (`OSRM Table API`):** Memakai matriks jarak tempuh jalan raya aktual untuk menentukan tetangga terdekat.
   - **Garis Lurus (`Haversine Formula`):** Memakai jarak koordinat geografis langsung untuk memilih urutan Greedy, lalu menggambar rute jalan rayanya melalui OSRM (atau garis lurus jika offline).
   - Dilengkapi **fallback otomatis ke Haversine** apabila OSRM API sedang offline atau terkena pembatasan (*rate limit*).
5. **Analisis, Perbandingan, & Transparansi Struktur Data:**
   - Garis rute aktif (biru solid) dan rute pembanding (abu-abu putus-putus) di peta, lengkap dengan lencana urutan kunjungan (`#1`, `#2`, ...) pada marker.
   - Rincian jarak (km) dan estimasi waktu tiap segmen, total jarak keseluruhan, serta **kartu perbandingan efisiensi** (selisih km & persentase).
   - Panel lipat (*accordion*) **Log Langkah Greedy** dan **Distance Matrix N × N** untuk memudahkan presentasi dan pembelajaran.
6. **Simulasi Perjalanan & Dwibahasa (ID / EN):**
   - Kontrol **Mulai / Jeda / Ulang**, pengatur kecepatan (`1x`, `2x`, `4x`), *progress bar*, penghitung jarak tempuh, dan opsi **Ikuti kendaraan**.
   - Tombol **Switch Bahasa `ID | EN`** di pojok kanan atas yang mengubah seluruh label antarmuka.

---

## 🛠️ Tech Stack

| Kategori | Teknologi / Layanan | Versi / Keterangan |
| :--- | :--- | :--- |
| **Frontend Framework** | React | `^19.3.1` (JavaScript murni, tanpa TypeScript) |
| **Build Tool** | Vite | `^8.4.2` |
| **Styling** | Tailwind CSS (`@tailwindcss/vite`) | `^4.3.5` (v4) |
| **Peta Interaktif** | MapLibre GL JS | `^6.21.0` + tile vektor **OpenFreeMap** (`liberty`) |
| **Ikon UI** | Lucide React | `^1.89.0` |
| **Routing & Matriks Jalan** | OSRM Public API | `route/v1/driving` & `table/v1/driving` |
| **Geocoding Alamat** | Nominatim OSM API | `search` & `reverse` (format `jsonv2`) |

---

## 📁 Struktur Folder

```text
Proyek2 Strukdat/
├── index.html                        # Entry HTML aplikasi
├── package.json                      # Konfigurasi dependensi dan skrip npm
├── vite.config.js                    # Konfigurasi Vite + React + Tailwind v4
├── README.md                         # Dokumentasi proyek
├── scripts/
│   └── test-algorithms.mjs           # Pengujian unit otomatis algoritma & utilitas
└── src/
    ├── main.jsx                      # Titik masuk React & CSS global
    ├── index.css                     # Tailwind CSS + styling marker kustom & animasi
    ├── App.jsx                       # Manajemen state global & tata letak utama
    ├── algorithms/
    │   ├── node.js                   # Konstruktor struktur data simpul (LocationNode)
    │   ├── sequentialRouter.js       # Logika Mode 1: Rute Sesuai Urutan O(N)
    │   └── greedyRouter.js           # Logika Mode 2: Greedy Nearest Neighbor O(N²)
    ├── utils/
    │   ├── distance.js               # Rumus Haversine, Distance Matrix 2D, formatter km/durasi
    │   ├── osrmService.js            # Integrasi OSRM Route, OSRM Table, & Nominatim
    │   ├── routePlanner.js           # Orkestrator kalkulasi kedua mode & fallback otomatis
    │   ├── animation.js              # Indeks jalur kumulatif & interpolasi bearing kendaraan
    │   └── translations.js           # Kamus teks dwibahasa Indonesia (ID) & Inggris (EN)
    └── components/
        ├── MapView.jsx               # Peta MapLibre 2D/3D, marker, polyline, & simulasi kendaraan
        └── Sidebar.jsx               # Kontrol pencarian, manajemen titik, mode, & hasil rute
```

---

## 🧠 Struktur Data yang Digunakan

Seluruh logika graf dan struktur data dipisahkan di folder `src/algorithms/` dan `src/utils/` agar mudah dipelajari:

1. **Node (`src/algorithms/node.js`)**
   Merepresentasikan satu simpul (*vertex*) lokasi pada graf navigasi dengan properti:
   - `id`: pengenal unik simpul (`string`).
   - `type`: peran simpul (`'start'` atau `'destination'`).
   - `name`: nama tempat atau alamat hasil geocoding.
   - `lat`, `lng`: koordinat geografis dalam derajat desimal.

2. **Array / List (`nodes`, `routeOrder`, `segments`)**
   - `nodes`: daftar berurutan `[Start, Tujuan_1, Tujuan_2, ..., Tujuan_k]` dengan panjang $N$. Indeks `0` selalu merepresentasikan titik **Start**.
   - `routeOrder`: array berisi urutan indeks simpul yang dikunjungi, misalnya `[0, 3, 1, 2]` yang berarti rute berjalan `Start -> Tujuan 3 -> Tujuan 1 -> Tujuan 2`.
   - `segments`: daftar ruas perjalanan `{ fromIndex, toIndex, matrixDistance, distance, duration }`.

3. **Set (`visited` pada `src/algorithms/greedyRouter.js`)**
   Struktur data `Set` (`const visited = new Set([0])`) digunakan oleh algoritma Greedy untuk melacak indeks simpul yang telah dikunjungi. Pengecekan `!visited.has(j)` dan penambahan `visited.add(bestIndex)` berjalan dalam waktu rata-rata **$O(1)$**, sehingga sangat efisien dan bersih secara semantik.

4. **Distance Matrix / Adjacency Matrix (`matrix` 2D Array)**
   Graf berbobot lengkap (*complete weighted graph*) direpresentasikan dalam array 2 dimensi berukuran $N \times N$ berisi jarak antar setiap pasangan titik dalam satuan **meter**:

   | Simpul | `S` (0) | `1` (Dest 1) | `2` (Dest 2) | `3` (Dest 3) |
   | :--- | :---: | :---: | :---: | :---: |
   | **`S` (0)** | `0` | `5000` | `3000` | `1000` |
   | **`1` (Dest 1)** | `5000` | `0` | `1500` | `6000` |
   | **`2` (Dest 2)** | `3000` | `1500` | `0` | `1200` |
   | **`3` (Dest 3)** | `1000` | `6000` | `1200` | `0` |

   - Untuk basis **Haversine**, matriks selalu bersifat **simetris** (`matrix[i][j] === matrix[j][i]`) dengan diagonal bernilai `0`.
   - Untuk basis **Jalan Raya (OSRM)**, matriks dapat bersifat **asimetris** (`matrix[i][j] ≠ matrix[j][i]`) akibat aturan jalan satu arah (*one-way*) atau putar balik (*U-turn*).

---

## ⚙️ Alur Algoritma & Pseudocode

### Diagram Alir Greedy Nearest Neighbor

```mermaid
flowchart TD
    A["Mulai: Terima Array nodes dan Distance Matrix N x N"] --> B["Inisialisasi visited = Set({0}), routeOrder = [0], current = 0"]
    B --> C{"Apakah visited.size < N ?"}
    C -- Tidak --> H["Selesai: Kembalikan routeOrder, segments, steps"]
    C -- Ya --> D["Scan semua indeks j (0..N-1) yang belum ada di visited"]
    D --> E["Pilih j dengan bobot matrix[current][j] terkecil (strict <)"]
    E --> F["Tambahkan j ke visited dan routeOrder"]
    F --> G["Catat segmen (current -> j), perbarui current = j"]
    G --> C
```

### Pseudocode Mode 1: Sequential (`sequentialRouter.js`)

```text
FUNCTION computeSequentialRoute(nodes, matrix):
    n <- length(nodes)
    routeOrder <- [0, 1, 2, ..., n - 1]
    segments <- []
    decisionTotal <- 0

    FOR i FROM 0 TO n - 2:
        fromIndex <- routeOrder[i]
        toIndex <- routeOrder[i + 1]
        dist <- matrix[fromIndex][toIndex]
        APPEND { fromIndex, toIndex, matrixDistance: dist } TO segments
        decisionTotal <- decisionTotal + dist

    RETURN { routeOrder, segments, decisionTotal }
```

### Pseudocode Mode 2: Greedy Nearest Neighbor (`greedyRouter.js`)

```text
FUNCTION computeGreedyRoute(nodes, matrix):
    n <- length(nodes)
    visited <- SET(0)
    routeOrder <- [0]
    current <- 0
    decisionTotal <- 0

    WHILE size(visited) < n:
        bestIndex <- -1
        minDistance <- INFINITY

        FOR j FROM 0 TO n - 1:
            IF j IN visited: CONTINUE
            IF matrix[current][j] < minDistance:
                minDistance <- matrix[current][j]
                bestIndex <- j

        ADD bestIndex TO visited
        APPEND bestIndex TO routeOrder
        RECORD segment (current -> bestIndex, minDistance)
        decisionTotal <- decisionTotal + minDistance
        current <- bestIndex

    RETURN { routeOrder, segments, decisionTotal, steps }
```

---

## 🛣️ Perbandingan Basis Jarak: OSRM vs Haversine

| Aspek | Jalan Raya (`OSRM Table & Route API`) | Garis Lurus (`Rumus Haversine`) |
| :--- | :--- | :--- |
| **Cara Perhitungan** | Menelusuri graf jaringan jalan raya aktual (belokan, simpangan, putar balik). | Menghitung jarak lengkung bola Bumi antar dua koordinat `(lat, lng)` memakai radius Bumi $R = 6.371.000\text{ m}$. |
| **Jalan Satu Arah / Sungai** | Memperhitungkan jalan satu arah, jembatan, dan akses kendaraan bermotor. | Mengabaikan jalan raya dan hambatan fisik (menarik garis lurus melintasi bangunan/sungai). |
| **Simetri Matriks** | Bisa asimetris (`d(A, B) ≠ d(B, A)`). | Selalu simetris (`d(A, B) = d(B, A)`). |
| **Ketergantungan Jaringan** | Membutuhkan koneksi internet ke server publik `router.project-osrm.org`. | Berjalan **100% lokal** di browser tanpa koneksi internet. |
| **Peran di Aplikasi** | Menjadi basis jarak utama untuk skenario navigasi berkendara nyata. | Menjadi opsi pembanding pembelajaran sekaligus **fallback otomatis**. |

### Mekanisme Fallback Otomatis

1. Jika pengguna memilih basis **Jalan Raya (OSRM)** tetapi API `table/v1/driving` gagal (offline, timeout, atau *rate limit*), aplikasi otomatis menghitung matriks keputusan menggunakan `buildHaversineMatrix(nodes)` dan menampilkan peringatan fallback pada panel hasil.
2. Jika suatu sel pada matriks OSRM bernilai `null`, sel tersebut otomatis diisi dengan jarak Haversine agar algoritma Greedy tidak terhenti.
3. Jika API `route/v1/driving` gagal saat menggambar *polyline*, aplikasi otomatis menggambar garis lurus antar titik dengan jarak segmen Haversine.

---

## 📊 Analisis Kompleksitas Waktu & Ruang (Big-O)

Misalkan $N$ adalah total jumlah simpul lokasi ($1\text{ Start} + (N-1)\text{ Destinations}$):

| Operasi / Algoritma | Kompleksitas Waktu | Kompleksitas Ruang | Penjelasan |
| :--- | :---: | :---: | :--- |
| **Sequential Router** | **$O(N)$** | $O(N)$ | Melakukan satu kali iterasi linear sebanyak $N - 1$ segmen untuk menyusun urutan `[0..N-1]` dan menjumlahkan bobot matriks. |
| **Build Haversine Matrix** | **$O(N^2)$** | $O(N^2)$ | Menghitung pasangan unik $\frac{N(N-1)}{2}$ pada segitiga atas matriks jarak dan menyalinnya ke sisi simetris. |
| **Greedy Nearest Neighbor** | **$O(N^2)$** | $O(N)$ *(di luar matriks)* | Loop luar berjalan $N - 1$ kali. Pada iterasi ke-$k$, algoritma memindai hingga $N$ simpul dengan pengecekan `Set.has()` ($O(1)$), menghasilkan $\sum_{k=1}^{N-1} k = \frac{N(N-1)}{2} \in O(N^2)$ perbandingan. |

> **Catatan Keterbatasan Algoritma Greedy (NP-Hard):**
> Pencarian rute kunjungan terpendek (*Travelling Salesman Problem / Hamiltonian Path*) tergolong permasalahan **NP-hard**. Algoritma **Greedy Nearest Neighbor** hanya membuat keputusan optimal secara **lokal** pada setiap langkah, sehingga **tidak selalu menjamin rute terpendek secara global**.
>
> **Contoh kasus:** Jika dari titik awal `S`, tujuan `A` berjarak `1.0 km` ke arah barat dan `B` berjarak `1.1 km` ke arah timur, Greedy akan pergi ke `A` terlebih dahulu lalu terpaksa berbalik jauh menuju `B` dan tujuan lain di timur (`C`, `D`), yang total akhirnya bisa lebih panjang dibandingkan langsung menuju gugusan timur terlebih dahulu atau dibandingkan rute *Sequential*. Ketika basis **Haversine** dipakai untuk mengukur jarak jalan raya, jarak garis lurus yang dekat (misal terpisah sungai/danau) juga dapat membuat Greedy memilih belokan jalan raya yang lebih memutar.

---

## 🚀 Panduan Instalasi & Menjalankan Aplikasi

### Prasyarat
- **Node.js** versi **≥ 20** (teruji menggunakan Node.js v26.14.0 LTS dan npm 11.21.3).

### Langkah Menjalankan

```bash
# 1. Pasang seluruh dependensi proyek
npm install

# 2. Jalankan server pengembangan lokal (Vite)
npm run dev
```

Setelah server berjalan, buka browser dan akses **`http://localhost:5173`**.

### Perintah Lainnya

```bash
# Menjalankan unit test algoritma (Haversine, Matrix, Sequential, Greedy, Animasi)
npm run test:algo

# Membangun aplikasi untuk produksi (folder dist/)
npm run build

# Mempratinjau hasil build produksi secara lokal
npm run preview
```

---

## 🎬 Video Simulasi Interaktif / GIF Demo

<!--
PETUNJUK MENYEMATKAN DEMO:
1. Rekam layar interaksi aplikasi (pilih titik di Kampus ITS, toggle 2D/3D, bandingkan Sequential vs Greedy, dan jalankan simulasi kendaraan).
2. Konversi rekaman menjadi GIF dan simpan sebagai `docs/demo.gif`, atau unggah video ke YouTube / Google Drive.
3. Ganti tautan placeholder di bawah ini dengan tautan/file demo Anda yang sebenarnya.
-->

![Demo Aplikasi Navigasi Multi-Tujuan](docs/demo.gif)

- 📹 **Tautan Video Demo Lengkap:** [Tonton Video Simulasi Interaktif di Sini](https://example.com/ganti-dengan-tautan-video-demo)

---

## 🌍 Deploy ke GitHub Pages

Aplikasi ini sudah dilengkapi workflow GitHub Actions di `.github/workflows/deploy.yml` untuk membangun dan mempublikasikan situs secara otomatis ke **GitHub Pages** (`https://p0hoon.github.io/Aplikasi-Multi-Lokasi/`) pada setiap *push* ke branch `main`.

1. **Pengaturan Awal (sekali saja):** Buka repository di GitHub → **Settings** → **Pages** → pada bagian *Build and deployment*, ubah **Source** menjadi **GitHub Actions**.
2. **Pantau Proses Deploy:** Buka tab **Actions** pada repository untuk melihat status *workflow* **Deploy to GitHub Pages** hingga berstatus hijau (sukses).
3. **Akses Aplikasi:** Setelah proses deploy selesai, buka https://p0hoon.github.io/Aplikasi-Multi-Lokasi/ langsung melalui browser.

---

## 🔧 Troubleshooting

1. **PowerShell memblokir perintah `npm` (`File npm.ps1 cannot be loaded because running scripts is disabled on this system`):**
   - Jalankan perintah menggunakan `npm.cmd` (misalnya `npm.cmd install`, `npm.cmd run dev`, `npm.cmd run test:algo`) atau jalankan melalui **Command Prompt (`cmd`)**.
2. **Server Demo Publik OSRM Terkena Rate-Limit / Tidak Merespons:**
   - Server demo publik `router.project-osrm.org` memiliki batas permintaan. Aplikasi hanya memanggil API saat tombol **Hitung Rute** ditekan atau saat **Basis Jarak** diganti (ketika hasil sudah ada), dan akan otomatis beralih ke kalkulasi lokal **Haversine** jika server gagal merespons.
3. **Konfigurasi Worker MapLibre GL v6 di Vite 8:**
   - MapLibre GL JS v6 memuat berkas `maplibre-gl-worker.mjs` relatif terhadap `import.meta.url`. Di dalam `src/components/MapView.jsx`, URL worker diatur secara eksplisit menggunakan `import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'` dan `maplibregl.setWorkerUrl(maplibreWorkerUrl)` agar rendering peta vektor berjalan mulus baik pada mode `vite dev` maupun `vite build`.

---

## 📄 Kredit & Kebijakan Penggunaan API

- **Data Peta:** © Kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright), gaya peta & vektor tile oleh [OpenFreeMap](https://openfreemap.org/).
- **Mesin Routing:** [OSRM (Open Source Routing Machine)](https://project-osrm.org/).
- **Geocoding (Nominatim Usage Policy):** Pencarian lokasi hanya dikirim secara eksplisit ketika pengguna menekan **Enter** atau mengklik tombol **Cari** (tanpa *autocomplete* per ketukan tombol) untuk mematuhi kebijakan penggunaan server publik Nominatim OSM.
