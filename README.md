# Cicipin

Aplikasi web mobile-first untuk menemukan UMKM kuliner dan pedagang keliling terdekat secara real-time, dilengkapi fitur Pre-Order dengan pembayaran Midtrans (escrow), chat langsung, forum komunitas, dan peta permintaan.

Dikembangkan oleh **Tim TRIPLE S** - **Universitas Dian Nuswantoro (UDINUS)**.

## Tim Pengembang (TRIPLE S)

| Anggota | Penanda | Fokus Tanggung Jawab |
| --- | --- | --- |
| **Mervin Fauzhan Atkly** | `[M]` | Fondasi, database, auth, profil UMKM, Live Radar, peta Leaflet, DevOps dan CI/CD |
| **Mokh Irsyadul Isdhaq** | `[I]` | Manajemen menu, status stok 3 tingkat, pencarian dan ranking, detail UMKM, Pre-Order |
| **Arsah Cipta Adi** | `[A]` | Demand Heatmap, Request Jajan, Crowdsourced Pin, Forum Komunitas, Ulasan Terverifikasi, favorit, notifikasi, Shared UI dan shell |

## Dampak Sosial (SDG 8)

Cicipin mendukung **SDG 8 (Decent Work and Economic Growth)** dengan membantu pelaku UMKM kuliner menetap maupun pedagang keliling agar mudah ditemukan pembeli di sekitar lokasi mereka secara real-time, mengurangi ketidakpastian stok, serta memperluas akses transaksi digital tanpa hambatan biaya tinggi.

## Fitur Utama

- **Peta Interaktif & Live Radar:** Peta Leaflet dengan panel mengambang ala Google Maps di desktop, filter kategori makanan, pembaruan posisi otomatis untuk pedagang keliling, dan navigasi rute (OSRM dan Google Maps).
- **Pre-Order & Midtrans Escrow:** Pemesanan menu langsung dengan pembayaran online Midtrans Snap (QRIS, Virtual Account, e-Wallet). Dana ditahan aman (`HELD`) dan otomatis dicairkan (`RELEASED`) setelah pesanan diambil pembeli.
- **Chat Langsung & Push Notification:** Obrolan langsung antara pembeli dan pedagang pada halaman toko maupun pesanan, serta dukungan Web Push Notification (`public/sw.js`).
- **Komunitas & Ulasan Terverifikasi:** Feed komunitas lokal berbasis grid privasi dengan unggah gambar dan rata-rata rating toko, serta ulasan 5 bintang terverifikasi dari pesanan selesai.
- **Lapor Pedagang, Request Jajan, & Heatmap Permintaan:** Warga dapat melaporkan pedagang keliling beserta foto dan titik peta, mengajukan Request Jajan, dan pedagang dapat memantau Heatmap Permintaan.

## Stack Teknologi

- **Frontend:** Next.js 15 (App Router), TypeScript strict, Tailwind CSS v4, Motion, TanStack Query v5, Lucide React
- **Peta & Routing:** Leaflet, React Leaflet, OpenStreetMap, OSRM
- **Backend & Database:** Prisma ORM, PostgreSQL (Supabase), Supabase Storage, Auth.js (NextAuth v5), Zod, Sharp
- **Pembayaran:** Midtrans Snap API
- **Pengujian & CI/CD:** Vitest, Playwright, ESLint, GitHub Actions, Vercel

## Setup Awal (Setelah Clone)

1. Pastikan Node.js 20+ dan `npm` sudah terpasang.
2. Salin `.env.example` menjadi `.env` lalu isi kredensial Supabase, Auth, Cron, dan Midtrans.
3. Jalankan perintah berikut:

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run dev
```

## Akun Demo (Panitia & Pengujian)

Gunakan akun berikut untuk masuk dan mencoba setiap peran (password untuk semua akun: `Cicipin1234!`):

| Nama | Peran | Email | Password |
| --- | --- | --- | --- |
| Admin Cicipin | Admin | `admin@cicipin.com` | `Cicipin1234!` |
| Pembeli Cicipin | Pembeli | `pembeli@cicipin.com` | `Cicipin1234!` |
| Mbak Sari | Pedagang Menetap | `warung@cicipin.com` | `Cicipin1234!` |
| Mas Budi | Pedagang Keliling | `keliling@cicipin.com` | `Cicipin1234!` |

## Perintah Penting

- `npm run dev`: jalankan server pengembangan di `http://localhost:3000`
- `npm run lint`: cek aturan ESLint
- `npm run typecheck`: cek tipe TypeScript (`tsc --noEmit`)
- `npm run test:unit`: jalankan unit test (Vitest)
- `npm run test:integration`: jalankan integration test (Vitest)
- `npm run test:e2e`: jalankan end-to-end test (Playwright)
- `npm run build`: build produksi Next.js

## Dokumen Spesifikasi & Aturan Tim

- `PRD.md`: sumber kebenaran kebutuhan produk dan SDG 8.
- `TDD.md`: sumber kebenaran skema database, kontrak API, algoritma, dan desain.
- `AGENTS.md`: aturan wajib kolaborasi, isolasi folder vertical slice, desain Art Craft / FigCraft, keamanan koordinat, dan Definition of Done.
- `DEVOPS.md`: panduan alur Git Flow dan CI/CD.
- `CHANGELOG.md`: catatan perubahan kronologis tim.

## Alur Git Flow Tim

1. DILARANG melakukan `git push` langsung ke `main` atau `staging`.
2. Selalu mulai pekerjaan dari `staging` terbaru: `git checkout staging && git pull origin staging`.
3. Buat branch fitur dengan format `dev-<nama>-<ringkasan>` (contoh: `dev-mervin-foundation-radar`, `dev-irsyad-preorder`, `dev-adi-demand-heatmap`).
4. Catat setiap perubahan pada bagian paling atas `CHANGELOG.md` sesuai format WIB.
5. Buka Pull Request menuju `dev`. Setelah CI hijau (`CHANGELOG.md`, `lint`, `typecheck`, `test:unit`, `build`) dan di-merge ke `dev`, GitHub Actions mempromosikan `dev` ke `staging` secara otomatis.
6. Shared Files (`prisma/schema.prisma`, `package.json`, `src/shared/contracts/**`, `src/app/layout.tsx`, dll.) wajib disinkronkan dan disetujui tim sebelum diubah.
