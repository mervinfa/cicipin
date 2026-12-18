# Cicipin: Product Requirements Document (PRD)

Versi: 2.0
Kompetisi: Web Application TECHCOMFEST 2027
Tim: Mervin, Irsyad, Adi
Dokumen turunan: `TDD.md`, `AGENTS.md`, `CHANGELOG.md`, `DEVOPS.md`

---

## 1. Ringkasan Eksekutif dan Visi Produk

Cicipin adalah aplikasi web mobile-first yang mempertemukan pembeli dengan pedagang keliling dan pedagang jajanan kaki lima di sekitarnya. Pedagang keliling menyalakan Live Radar agar posisinya terlihat selama jam berjualan. Pembeli menandai jajanan yang mereka cari lewat Request Jajan, sehingga pedagang melihat area dengan permintaan tinggi. Pembeli menitip pesan ringan sebelum pedagang tiba, dan pedagang menandai stok dalam tiga tingkat.

Visi: pedagang keliling berjualan di tempat yang tepat pada waktu yang tepat, dan pembeli tidak lagi menebak posisi atau ketersediaan dagangan.

Lingkup bidang usaha: hanya makanan dan minuman. Bukan jasa dan bukan barang non-kuliner.

Tujuan SDG 8 (Decent Work and Economic Growth): dukungan pada target 8.2 (produktivitas melalui teknologi), 8.3 (pertumbuhan usaha mikro), dan 8.5 (pendapatan layak).

---

## 2. Pemetaan Masalah, Fitur MVP, dan SDG 8

### 2.1 Matriks

| No | Masalah pedagang keliling | Fitur MVP | Target SDG 8 | Cara fitur membantu |
|----|---------------------------|-----------|--------------|---------------------|
| P1 | Pembeli tidak tahu posisi pedagang yang berpindah | Live Radar, Check-in Lokasi, Crowdsourced Pin | 8.3, 8.5 | Pedagang ditemukan, penjualan naik tanpa menambah biaya promosi |
| P2 | Berkeliling ke area sepi menghabiskan bensin dan waktu | Demand Heatmap dan Request Jajan | 8.2 | Rute dipilih berdasarkan titik minat beli |
| P3 | Dagangan habis atau tersisa banyak tanpa kabar | Status Stok 3 tingkat dan Pre-Order Ringan | 8.2 | Produksi dan stok sesuai permintaan, pembeli tidak kecewa |
| P4 | Tidak ada promosi organik dan bukti kualitas | Forum Komunitas dan Ulasan Terverifikasi | 8.3 | Rekomendasi antar-pembeli menggantikan iklan berbayar |

### 2.2 Metrik Keberhasilan

Target berikut adalah hipotesis untuk pengujian terbatas dan demo. Angka diukur dari data seed dan uji coba dengan pedagang atau pembeli nyata, bukan klaim dampak.

| ID | Metrik | Target | Sumber ukur |
|----|--------|--------|-------------|
| M1 | Waktu dari buka aplikasi sampai pedagang terdekat terlihat | kurang dari 10 detik | E2E dan uji manual |
| M2 | Waktu pedagang mengaktifkan Live Radar | kurang dari 3 ketukan dan 15 detik | Uji manual |
| M3 | Pedagang `MOBILE` tidak tampil setelah kedaluwarsa | 100 persen | Integration test I-EXP-01 |
| M4 | Pencarian "cilok" menampilkan vendor buka sebelum vendor tutup | 100 persen | Unit test U-RNK-01 |
| M5 | Pre-order dari kirim sampai respons pedagang di data uji | kurang dari 2 menit | Uji manual |
| M6 | Ulasan hanya dari pembeli dengan pre-order selesai | 100 persen | Integration test I-REV-01 |
| M7 | Layar utama tanpa layout shift (CLS) pada 375 px | di bawah 0,1 | Lighthouse |

---

## 3. Persona Pengguna

### 3.1 Pak Darto, Pedagang Keliling (`VENDOR`, `MOBILE`)
- Berjualan cilok memakai motor, 5 sampai 8 jam per hari, berpindah 3 sampai 5 titik.
- Ponsel Android kelas menengah, paket data terbatas.
- Masalah: pelanggan tetap bertanya "hari ini mangkal di mana", bensin habis untuk berkeliling area sepi.
- Kebutuhan: satu ketukan untuk menyalakan lokasi, tahu area yang banyak peminat, tandai stok menipis.

### 3.2 Bu Sari, Pedagang Mangkal (`VENDOR`, `STATIONARY`)
- Warung kecil dan tenda tetap, buka jam tertentu.
- Masalah: pembeli baru tidak tahu warung buka atau tutup, sulit bersaing dengan usaha yang lebih terlihat.
- Kebutuhan: profil dan menu yang rapi, status buka, terima titip pesan, ulasan yang kredibel.

### 3.3 Nadia, Pembeli (`CUSTOMER`)
- Mahasiswa, mencari jajanan malam di sekitar kos.
- Masalah: pedagang favorit tidak ditemukan, sering kehabisan.
- Kebutuhan: peta pedagang yang aktif, pencarian menu spesifik, titip pesan, notifikasi pedagang favorit buka.

---

## 4. Spesifikasi Fungsional MVP

Prioritas: P0 wajib ada saat demo, P1 dikerjakan bila waktu cukup. Pemilik: M (Mervin), I (Irsyad), A (Adi).

### 4.1 Fondasi dan Profil (Pemilik M)

| ID | Prioritas | Kebutuhan |
|----|-----------|-----------|
| FR-01 | P0 | Registrasi dan login dengan role `CUSTOMER` atau `VENDOR` |
| FR-02 | P0 | Registrasi vendor memuat nama usaha, kategori (`JAJANAN_RINGAN`, `MAKANAN_BERAT`, `MINUMAN`, `KUE_ROTI`, `LAINNYA`), dan mobilitas (`MOBILE`, `STATIONARY`) |
| FR-03 | P0 | Vendor `STATIONARY` menyimpan koordinat tetap saat registrasi |
| FR-04 | P1 | Vendor mengunggah foto profil (JPEG, PNG, WebP, maksimum 4 MB) |

### 4.2 Live Radar, Check-in Lokasi, dan Crowdsourced Pin

Live Radar (Pemilik M):

| ID | Prioritas | Kebutuhan |
|----|-----------|-----------|
| FR-10 | P0 | Vendor `MOBILE` menekan "Buka dan Bagikan Lokasi", memilih durasi 1, 2, atau 4 jam, lalu mengirim koordinat GPS |
| FR-11 | P0 | Titik vendor hilang otomatis saat `shareExpiresAt` terlewati |
| FR-12 | P0 | Vendor `STATIONARY` mengubah status buka dan tutup tanpa mengirim lokasi |
| FR-13 | P0 | Vendor melihat sisa waktu dan tombol "Matikan" selama radar aktif |
| FR-14 | P1 | Posisi diperbarui otomatis selama halaman terbuka bila vendor berpindah lebih dari 25 meter |
| FR-15 | P0 | Peta menampilkan vendor dalam radius dengan filter kategori dan "hanya yang buka" |

Check-in Lokasi (Pemilik M): `Check-in` adalah aksi sekali ketuk untuk memperbarui posisi saat radar aktif ("Saya pindah ke sini"). Aksi memakai endpoint pembaruan lokasi dan menambahkan catatan lokasi singkat (maksimum 100 karakter).

Crowdsourced Pin (Pemilik A):

| ID | Prioritas | Kebutuhan |
|----|-----------|-----------|
| FR-16 | P0 | Pembeli melaporkan "Lihat pedagang di sini": memilih vendor terdaftar atau mengetik label bebas, dan menandai titik di peta |
| FR-17 | P0 | Pin berlaku 45 menit, ditampilkan sebagai "Laporan warga" dengan penanda belum terverifikasi |
| FR-18 | P0 | Pembeli lain memilih "Masih ada" atau "Sudah pergi". Tiga suara "Sudah pergi" menyembunyikan pin |
| FR-19 | P0 | Pin tidak ditampilkan bila vendor yang sama sedang memakai Live Radar |
| FR-20 | P0 | Satu pembeli maksimum 5 laporan per jam |

### 4.3 Demand Heatmap dan Request Jajan (Pemilik A)

| ID | Prioritas | Kebutuhan |
|----|-----------|-----------|
| FR-21 | P0 | Pembeli mengirim Request Jajan: kata kunci jajanan (misal "batagor") dan lokasi |
| FR-22 | P0 | Lokasi dibulatkan ke sel grid sekitar 250 meter saat disimpan. Koordinat presisi tidak disimpan |
| FR-23 | P0 | Request berlaku 3 jam, satu pembeli maksimum 3 request aktif |
| FR-24 | P0 | Vendor melihat heatmap: sel grid dengan jumlah request, dapat difilter kata kunci |
| FR-25 | P0 | Sel hanya tampil bila memuat request dari minimal `DEMAND_MIN_USERS` pengguna berbeda (default 2) |
| FR-26 | P1 | Daftar "Top 5 jajanan dicari" di sekitar vendor |

### 4.4 Pre-Order, Titip Pesan Ringan, dan Status Stok (Pemilik I)

Status stok:

| Nilai | Label UI | Warna |
|-------|----------|-------|
| `TERSEDIA` | Tersedia | Mint Cream `#D6FFE5` |
| `MENIPIS` | Menipis | Pastel Lemon `#FFFFAF` |
| `HABIS` | Habis | Putih dengan teks dan border `danger` |

| ID | Prioritas | Kebutuhan |
|----|-----------|-----------|
| FR-30 | P0 | Vendor mengelola menu: nama, harga (`Int` Rupiah), deskripsi, foto, tag, dan status stok 3 tingkat |
| FR-31 | P0 | Pergantian stok dilakukan dalam satu ketukan dari daftar menu |
| FR-32 | P0 | Pembeli membuat pre-order: pilih menu (bukan `HABIS`), jumlah, catatan. Tanpa pembayaran online. Pembayaran di tempat |
| FR-33 | P0 | Status pre-order: `PENDING`, `ACCEPTED`, `DECLINED`, `READY`, `COMPLETED`, `CANCELLED`, `EXPIRED` |
| FR-34 | P0 | `PENDING` kedaluwarsa 30 menit setelah dibuat bila pedagang tidak merespons |
| FR-35 | P0 | Total dihitung server dari harga saat pesan (snapshot) |
| FR-36 | P0 | Vendor dan pembeli menerima notifikasi untuk setiap perubahan status |
| FR-37 | P0 | Maksimum 2 pre-order `PENDING` per pembeli per vendor |

### 4.5 Pencarian dan Detail UMKM (Pemilik I)

| ID | Prioritas | Kebutuhan |
|----|-----------|-----------|
| FR-40 | P0 | Pencarian mencocokkan nama usaha, `MenuItem.name`, dan `MenuItem.tags` |
| FR-41 | P0 | Peringkat: status buka diutamakan, lalu jarak Haversine, lalu kecocokan kata kunci, lalu stok |
| FR-42 | P0 | Berlaku untuk vendor `MOBILE` aktif dan `STATIONARY` |
| FR-43 | P0 | Halaman detail memuat profil, status, menu dengan stok, jadwal, ulasan, tombol favorit, tombol pre-order, dan tombol arahkan ke peta |

### 4.6 Forum Komunitas dan Ulasan Terverifikasi (Pemilik A)

| ID | Prioritas | Kebutuhan |
|----|-----------|-----------|
| FR-50 | P0 | Pengguna membuat postingan singkat (maksimum 500 karakter) dengan foto opsional dan dapat menautkan vendor |
| FR-51 | P0 | Feed diurutkan jarak terdekat dalam 72 jam terakhir |
| FR-52 | P0 | Like dan balasan singkat (maksimum 200 karakter) |
| FR-53 | P0 | Ulasan (rating 1 sampai 5, teks maksimum 300 karakter) hanya dari pembeli dengan pre-order `COMPLETED` pada vendor tersebut, satu ulasan per pre-order |
| FR-54 | P0 | Ulasan memakai label teks "Pembeli terverifikasi" |
| FR-55 | P0 | Pembeli mengikuti vendor favorit dan menerima notifikasi bila vendor membuka status atau radar |

---

## 5. Panduan Sistem Desain Art Craft / FigCraft

Gaya: tampilan taktil seperti potongan kertas dan stiker. Border tipis kontras tinggi, sudut membulat tegas, bayangan hard-offset tanpa blur, kartu terasa seperti potongan kerajinan.

### 5.1 Palet Wajib

| Token | Hex | Pemakaian | Dilarang |
|-------|-----|-----------|----------|
| `cyan` Electric Cyan | `#9EF7FF` | Aksen interaktif, cincin radar dan sorotan peta, chip aktif | Teks |
| `lemon` Pastel Lemon | `#FFFFAF` | Latar kartu sorotan, highlight informasi, status Menipis | Tombol utama |
| `tangerine` Warm Tangerine | `#FFAE4C` | Tombol aksi utama (CTA), pin pedagang keliling, aksen hangat | Latar blok teks panjang |
| `mint` Mint Cream | `#D6FFE5` | Status Tersedia dan Buka, indikator positif, latar sekunder | Penanda status negatif |
| `pink` Bubblegum Pink | `#FF9FD2` | Aksen komunitas, favorit, pin Request Jajan dan heatmap | Tombol utama |
| `ink` | `#0F172A` | Teks utama, border, bayangan hard-offset | - |
| `white` | `#FFFFFF` | Permukaan kartu | - |
| `base` | `#F8FAFC` | Latar dasar halaman | - |
| `muted` | `#64748B` | Teks sekunder | Teks di atas warna pastel |
| `danger` | `#B91C1C` | Teks dan border untuk Habis, Tutup, galat | Latar luas |

`muted` dan `danger` adalah warna fungsional pendukung yang ditambahkan karena palet utama tidak memiliki warna negatif atau teks sekunder dengan kontras cukup. Keduanya perlu disetujui tim (lihat bagian 7).

Aturan kontras: teks di atas semua warna pastel WAJIB `ink`. Teks putih tidak dipakai di atas pastel.

### 5.2 Tipografi

| Elemen | Font | Variabel |
|--------|------|----------|
| Tulisan merek "cicipin" (huruf kecil) | Tokyo Matcha | `--font-logo` |
| Seluruh teks lain: judul, isi, tombol, label, angka | Plus Jakarta Sans | `--font-sans` |

Tokyo Matcha hanya untuk logo "cicipin". Tidak dipakai untuk judul halaman atau teks lain.

### 5.3 Komponen dan Bentuk

| Aturan | Nilai |
|--------|-------|
| Border | 2 px solid `ink` |
| Radius | kartu `rounded-xl`, tombol dan input `rounded-lg`, label `rounded-md` |
| Bayangan | hard-offset `3px 3px 0 0 ink` tanpa blur (token `shadow-craft`) |
| Tekan | elemen bergeser `translate(2px, 2px)` dan bayangan berganti ke `1px 1px 0 0 ink` |
| Tombol utama | latar `tangerine`, teks `ink` |
| Kartu sorotan | latar `lemon` |
| Chip filter aktif | latar `cyan` |
| Aksen komunitas dan favorit | `pink` |
| Ikon | `lucide-react`, 16, 20, atau 24 px, stroke 2 |

### 5.4 Pin Peta

| Entitas | Pin |
|---------|-----|
| Pedagang keliling aktif | `tangerine`, border `ink`, cincin radar `cyan` berdenyut |
| Pedagang mangkal buka | `mint`, border `ink` |
| Pedagang mangkal tutup | `white`, border `danger` |
| Laporan warga | `tangerine` dengan border putus-putus |
| Request Jajan (heatmap) | `pink`, opasitas sesuai jumlah |

### 5.5 Mobile-First, Desktop Maps, dan Animasi

Acuan mobile `375 px` dengan bottom bar dan tracking lokasi otomatis saat membuka peta. Pada mode web/desktop (`md:`/`lg:`), seluruh panel kontrol dan daftar lapak diletakkan di sebelah kiri (gaya peta Google Maps) sementara peta mengisi sisa layar. Komponen UI dibangun dengan pola `shadcn/ui` bergaya Art Craft / FigCraft, didukung animasi `Motion` (`motion/react`) dan `Anime.js` pada properti `transform` dan `opacity`, tanpa layout shift.

---

## 6. Ruang Lingkup Non-MVP (Out of Scope)

Tidak dikerjakan sebelum tenggat:

1. Pembayaran online, dompet, atau escrow. Pre-order dibayar di tempat.
2. Aplikasi native, push notification perangkat, WebSocket. Notifikasi memakai polling.
3. Pelacakan lokasi latar belakang. Posisi diperbarui hanya saat halaman terbuka.
4. Verifikasi dokumen usaha atau perizinan pedagang.
5. Moderasi otomatis konten, laporan penyalahgunaan terperinci, dan panel admin.
6. Chat langsung antar pengguna.
7. Pengiriman atau ojek. Pembeli mengambil pesanan.
8. Analitik lanjutan, rekomendasi berbasis AI, dan multi-bahasa.
9. Estimasi rute atau navigasi dalam aplikasi. Tombol arahkan membuka peta eksternal.
10. Pemulihan password lewat email.

Risiko yang diketahui dan diterima untuk MVP: ulasan terverifikasi bergantung pada kejujuran vendor saat menandai `COMPLETED`; Request Jajan dan laporan warga dapat disalahgunakan, dibatasi lewat rate limit dan ambang `DEMAND_MIN_USERS`.

---

## 7. Keputusan Terbuka

1. Persetujuan tim untuk warna fungsional tambahan `muted #64748B` dan `danger #B91C1C`.
2. Berkas font Tokyo Matcha: pastikan lisensi mengizinkan pemakaian web dan sediakan berkas `.woff2`. Font ini tidak dimuat dari CDN.
3. Cocokkan "fitur nilai tambah" (Gantt 4.1) dengan panduan teknis resmi lomba.
