# CHANGELOG: Catatan Perubahan Proyek Cicipin

Dokumen ini mencatat seluruh perubahan kode, skema, dan konfigurasi yang dilakukan oleh setiap anggota tim (**Mervin**, **Irsyad**, **Adi**) secara kronologis.

## Aturan Penulisan Anti-Konflik

1. **Baca Sebelum Bekerja:** Setiap developer dan AI Agent wajib membaca file ini terlebih dahulu sebelum memulai tugas baru untuk mengetahui status terkini di branch `staging`.
2. **Urutan Penambahan:** Tambahkan entri baru tepat di bawah heading tanggal hari ini (bagian paling atas dari daftar log). Jangan mengedit entri milik anggota tim lain.
3. **Tarik Sebelum Push:** Selalu jalankan `git pull origin staging` sebelum membuat PR ke `dev`. Jika terjadi konflik pada `CHANGELOG.md`, pertahankan semua blok entri dari setiap developer dan urutkan berdasarkan jam WIB terbaru di atas.
4. **Format Baku Entri:**
   - Baris header: `### [YYYY-MM-DD HH:mm WIB] - [Nama Developer] - [dev-nama-fitur]`
   - Poin **Area/Fitur**, **Ringkasan**, dan **Berkas Terkait**.

---

## Log Perubahan

### [2026-12-18 23:48 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Fitur Lupa & Reset Kata Sandi (`/forgot-password`, `/reset-password`)
- **Ringkasan:** Menambahkan endpoint `POST /api/auth/forgot-password` dan `POST /api/auth/reset-password` dengan token HMAC-SHA256 berumur 15 menit yang otomatis hangus setelah password diganti, halaman `/forgot-password` dan `/reset-password` dengan validasi `strongPasswordSchema`, serta tautan `Lupa kata sandi?` pada `LoginForm.tsx`.
- **Berkas Terkait:**
  - `src/features/auth/server/password-reset.ts`
  - `src/app/api/auth/{forgot-password,reset-password}/route.ts`
  - `src/features/auth/components/{ForgotPasswordForm,ResetPasswordForm,LoginForm}.tsx`
  - `src/app/(auth)/{forgot-password,reset-password}/page.tsx`

### [2026-12-18 23:45 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Perbaikan Login Tanpa Refresh, Reset Order ID Midtrans, & Nama Jajan pada Pin Permintaan di Peta
- **Ringkasan:** Memperbaiki `LoginForm` dan `RegisterForm` agar membersihkan cache TanStack Query dan langsung memuat sesi baru (termasuk redirect `ADMIN` ke `/admin`) tanpa perlu refresh manual; memastikan `POST /api/preorders/[id]/pay` selalu membuat `midtransOrderId` baru agar percobaan ulang pembayaran tidak ditolak Midtrans (`order_id has already been used`); serta menambahkan agregasi nama jajan (`foods`) pada `getDemandHeatmap` dan menampilkannya di popup lingkaran permintaan jajan di `MapViewInner.tsx`.
- **Berkas Terkait:**
  - `src/features/auth/components/{LoginForm,RegisterForm}.tsx`
  - `src/app/api/preorders/[id]/pay/route.ts`
  - `src/features/demand/{server/service.ts,hooks/useDemand.ts}`, `src/features/live-map/components/MapViewInner.tsx`

### [2026-12-18 22:35 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Perbaikan Dark Mode, Penyederhanaan Copy, Status Pembayaran Midtrans di Pesanan, & Tampilan Komunitas ala X.com
- **Ringkasan:** Memperbaiki kontras dark mode pada `Badge`, `CraftCard` (`variant="highlight"`), `/favorit`, `/notifikasi`, `/umkm/[id]`, `PreOrderSection`, `ReviewList`, `ProfileClient`, `VendorDashboardClient`, dan `/vendor/permintaan`; menyederhanakan teks penjelas yang berlebihan; memperbaiki konfirmasi pembayaran Midtrans (`/api/preorders/[id]/pay/confirm`, `OrdersClient`, `PreOrderSection`) agar pembeli melihat status "Pembayaran Berhasil" tanpa tombol bayar ulang dan penjual melihat "Sudah Terbayar"; serta mengubah tata letak `/komunitas` agar composer ikut bergulir dan menyerupai feed X.com.
- **Berkas Terkait:**
  - `src/shared/ui/{Badge,CraftCard}.tsx`
  - `src/app/(main)/{favorit,notifikasi,komunitas,vendor/permintaan}/page.tsx`
  - `src/features/vendor-detail/components/VendorDetailView.tsx`, `src/features/reviews/components/ReviewList.tsx`
  - `src/features/preorder/components/{OrdersClient,PreOrderSection}.tsx`, `src/app/api/preorders/[id]/pay/confirm/route.ts`
  - `src/features/auth/components/ProfileClient.tsx`, `src/features/vendor-profile/components/VendorDashboardClient.tsx`

### [2026-12-18 22:14 WIB] - Irsyad - dev-irsyad

- **Area/Fitur:** Daftar Akun Demo di `README.md`
- **Ringkasan:** Menambahkan tabel **Akun Demo (Panitia & Pengujian)** pada `README.md` berisi 4 akun (`admin@cicipin.com`, `pembeli@cicipin.com`, `warung@cicipin.com`, `keliling@cicipin.com`) dengan password `Cicipin1234!`.
- **Berkas Terkait:**
  - `README.md`

### [2026-12-18 22:08 WIB] - Irsyad - dev-irsyad

- **Area/Fitur:** Dark Mode Request Jajan & Visibilitas Pin Permintaan Jajan di Peta untuk Semua Akun
- **Ringkasan:** Memperbaiki tampilan dark mode pada `BottomSheet.tsx`, `RequestJajanCard.tsx`, dan badge `Top 5 Jajanan Dicari` di `/vendor/permintaan`. Membuka akses `GET /api/map/demand` untuk semua akun, menaikkan batas `radiusM` ke `15000` di `demand/schemas.ts`, menetapkan `minUsers = 1` pada `getDemandHeatmap` (`demand/server/service.ts`), menampilkan lingkaran Request Jajan di peta untuk seluruh akun (`HomeMapClient.tsx`), serta mencegah lingkaran ganda bertumpuk di `MapViewInner.tsx`.
- **Berkas Terkait:**
  - `src/shared/ui/BottomSheet.tsx`, `src/shared/lib/env.ts`
  - `src/app/(main)/vendor/permintaan/page.tsx`, `src/app/api/map/demand/route.ts`
  - `src/features/demand/{schemas.ts,hooks/useDemand.ts,server/service.ts,components/RequestJajanCard.tsx}`
  - `src/features/live-map/components/{HomeMapClient,MapViewInner}.tsx`

### [2026-12-18 20:43 WIB] - Irsyad - dev-irsyad

- **Area/Fitur:** Self-host Font Plus Jakarta Sans (`next/font/local`) untuk Build Vercel
- **Ringkasan:** Mengunduh `PlusJakartaSans.woff2` ke `src/shared/fonts/` dan mengubah `src/shared/fonts/index.ts` dari `next/font/google` menjadi `next/font/local` agar `next build` di Vercel tidak gagal saat mengunduh CSS/font dari Google Fonts (`loader.js:122`).
- **Berkas Terkait:**
  - `src/shared/fonts/PlusJakartaSans.woff2`
  - `src/shared/fonts/index.ts`

### [2026-12-18 20:20 WIB] - Irsyad - dev-irsyad

- **Area/Fitur:** Foto Profil Pembeli, Heatmap Permintaan di Peta & Dark Mode, Navigasi Radar Pedagang Keliling, Sinkronisasi Midtrans, Favorit, & Scrollbar Peta/Komunitas
- **Ringkasan:** Menambahkan kolom `User.photoUrl` (`prisma/schema.prisma` + migrasi `20261218132000_user_photo_url`), dukungan unggah foto profil pembeli (`PROFILE`) di `/api/me` dan `ProfileClient.tsx` serta menampilkannya di `ProfileDrawer` dan `SideNav`. Memperbaiki kontras dark mode pada `/vendor/permintaan` dan menambahkan lingkaran penanda permintaan jajan (`Circle`) di `MapViewInner.tsx` dan `HomeMapClient.tsx`. Menyembunyikan tombol `Radar` untuk akun pembeli dan pedagang menetap di `SideNav` dan `BottomNav`. Memperbarui sinkronisasi status pembayaran Midtrans di `OrdersClient.tsx` dan `PreOrderSection.tsx`, menambahkan tombol `Cari Jajanan` di `/favorit`, menyembunyikan scrollbar pada `/komunitas` dan filter kategori peta, serta menghilangkan watermark atribusi Leaflet (`attributionControl={false}`).
- **Berkas Terkait:**
  - `prisma/schema.prisma`, `prisma/migrations/20261218132000_user_photo_url/migration.sql`
  - `src/app/api/me/route.ts`, `src/features/auth/{hooks/useMe.ts,components/ProfileClient.tsx}`
  - `src/shared/shell/{SideNav,BottomNav,ProfileDrawer}.tsx`
  - `src/app/(main)/{vendor/permintaan,favorit,komunitas}/page.tsx`, `src/features/demand/hooks/useDemand.ts`
  - `src/features/live-map/components/{HomeMapClient,MapViewInner}.tsx`
  - `src/features/preorder/components/{OrdersClient,PreOrderSection}.tsx`

### [2026-12-18 18:08 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Panel Admin (`/admin`), Moderasi Pelanggaran, Password Ketat, & Reset Seed `@cicipin.com`
- **Ringkasan:** Menambahkan role `ADMIN`, kolom `isSuspended` dan `suspendedReason` pada `User` (`prisma/schema.prisma` + migrasi `20261218110500_admin_role_suspension_apply`), endpoint admin (`/api/admin/overview`, `/api/admin/users/[id]`, `/api/admin/content/[type]/[id]`), halaman `/admin` (`AdminClient.tsx`) dengan sidebar kiri untuk memantau seluruh log aktivitas pengguna, memblokir/mengaktifkan pelanggar, dan menghapus konten melanggar, memperketat validasi password minimal 8 karakter dengan huruf, angka, dan simbol (`schemas.ts`, `/api/me`), serta mereset data Supabase dan mengisi akun baru `@cicipin.com` melalui `prisma/seed.ts`.
- **Berkas Terkait:**
  - `prisma/schema.prisma`, `prisma/migrations/20261218110500_admin_role_suspension_apply/migration.sql`, `prisma/seed.ts`
  - `src/shared/lib/auth.ts`, `src/features/auth/{schemas,hooks/useMe}.ts`, `src/app/api/me/route.ts`
  - `src/app/api/admin/{overview,users/[id],content/[type]/[id]}/route.ts`
  - `src/app/admin/page.tsx`, `src/features/admin/components/AdminClient.tsx`, `src/shared/shell/ProfileDrawer.tsx`
  - `tests/unit/auth-schemas.test.ts`

### [2026-12-18 17:40 WIB] - Irsyad - dev-irsyad

- **Area/Fitur:** Kontras Label Form Pendaftaran Pedagang
- **Ringkasan:** Menambahkan prop `labelClassName` pada `CraftInput` dan menerapkan `labelClassName="text-ink"` pada input di bagian data usaha (`bg-lemon`) pada `RegisterForm` agar label selalu berwarna hitam (`#0F172A`) dan terbaca jelas.
- **Berkas Terkait:**
  - `src/shared/ui/CraftInput.tsx`
  - `src/features/auth/components/RegisterForm.tsx`

### [2026-12-18 17:38 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Pembaruan Dokumentasi `README.md`
- **Ringkasan:** Menyesuaikan `README.md` dengan aturan `AGENTS.md` / `PRD.md` / `TDD.md` (package manager `npm`, alur Git Flow `dev-<nama>-<ringkasan>` -> `dev` -> `staging` -> `main`, fitur lengkap v2.0), serta menyertakan **Universitas Dian Nuswantoro (UDINUS)** dan **Tim TRIPLE S** (Mervin Fauzhan Atkly, Arsah Cipta Adi, Mokh Irsyadul Isdhaq).
- **Berkas Terkait:**
  - `README.md`

### [2026-12-18 17:32 WIB] - Adi - dev-adi

- **Area/Fitur:** Pembersihan Tombol Peta, Recenter Lokasi Saat Ini, dan FYP Pedagang di Cari
- **Ringkasan:** Menghapus tombol mengambang `Request Jajan` / `Heatmap Permintaan` dari peta utama (`HomeMapClient.tsx`) sehingga akses tetap melalui drawer profil (`ProfileDrawer.tsx`). Menambahkan prop `recenterTrigger` pada `MapViewInner.tsx` dan `HomeMapClient.tsx` agar tombol `LocateFixed` selalu mengarahkan peta kembali ke lokasi pengguna saat ini. Mengubah `GET /api/search/popular` dan `SearchClient.tsx` untuk menampilkan daftar pedagang yang sering dibeli pengguna dan terlaris (FYP) beserta status buka/tutup dan rating.
- **Berkas Terkait:**
  - `src/features/live-map/components/{HomeMapClient,MapViewInner}.tsx`
  - `src/app/api/search/popular/route.ts`
  - `src/features/search/components/SearchClient.tsx`
  - `CHANGELOG.md`

### [2026-12-18 16:55 WIB] - Adi - dev-adi

- **Area/Fitur:** ThemeToggle, Arahkan Komunitas & Tag Pedagang, Menu Populer di Cari, Warna Rute Peta, Foto & Edit Ulasan, Pilih Titik Request Jajan & Scroll BottomSheet, serta Penonaktifan UI Lapor Pedagang
- **Ringkasan:** Memperbaiki sinkronisasi awal `ThemeToggle.tsx` dengan `prefers-color-scheme` dan `MutationObserver`. Mengubah tombol `"Arahkan"` di `/komunitas` agar membuka peta web (`/?vendorId=...`) dan mengganti dropdown tautan pedagang menjadi pencarian tag/chip. Menambahkan endpoint `GET /api/search/popular` untuk menampilkan menu yang sering dibeli/populer di `SearchClient.tsx`. Mengubah warna rute `Polyline` peta di `MapViewInner.tsx` menjadi biru (`#2563EB`) dengan casing putih. Menambahkan unggah foto (`purpose: "REVIEW"`) dan fitur edit ulasan (`PATCH /api/reviews/[id]`) di `ReviewForm` serta `OrdersClient.tsx`. Merender `BottomSheet.tsx` lewat `createPortal` agar scroll Request Jajan tidak tertutup `BottomNav`, menambahkan pilih titik di peta untuk `RequestJajanCard`, dan menghapus pemicu UI `Lapor Pedagang` dari `HomeMapClient.tsx` dan `ProfileDrawer.tsx`.
- **Berkas Terkait:**
  - `src/shared/ui/{ThemeToggle,BottomSheet}.tsx`, `src/shared/shell/ProfileDrawer.tsx`
  - `src/features/live-map/components/{HomeMapClient,MapViewInner}.tsx`
  - `src/app/(main)/komunitas/page.tsx`
  - `src/app/api/search/popular/route.ts`, `src/features/search/components/SearchClient.tsx`
  - `src/app/api/reviews/[id]/route.ts`, `src/features/reviews/{schemas,server,index}.ts`, `src/features/reviews/server/service.ts`, `src/features/reviews/hooks/useReviews.ts`, `src/features/reviews/components/ReviewList.tsx`
  - `src/features/preorder/server/service.ts`, `src/features/preorder/components/OrdersClient.tsx`
  - `src/features/demand/components/RequestJajanCard.tsx`
  - `CHANGELOG.md`

### [2026-12-18 11:55 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Pembayaran Online Penuh, Pembatalan Setelah Diterima, Urutan & Nama Toko Komunitas, Foto & Pilih Titik Lapor Pedagang, & Scroll BottomSheet
- **Ringkasan:** Menghapus opsi `Bayar di Tempat` di `PreOrderSection.tsx` dan `OrdersClient.tsx` sehingga semua pesanan memakai Midtrans, melarang pembatalan oleh pembeli setelah pesanan `ACCEPTED` (`state-machine.ts`) dan menampilkan pesan `"Mohon tunggu, pesanan sedang dibuat."`, menghapus dropdown pemilihan pedagang di composer `/komunitas` serta menampilkan nama toko untuk postingan pedagang dan mengurutkan feed terbaru paling atas (`threads/server/service.ts`), menambahkan unggah foto (`imageUrl` di `CrowdsourcedPin`) serta pemilihan titik langsung di peta pada `CrowdPinReportForm` dan `HomeMapClient.tsx`, dan memperbaiki scroll `BottomSheet.tsx` dengan memindahkan gesture geser tutup ke pegangan atas serta menambah padding bawah.
- **Berkas Terkait:**
  - `prisma/schema.prisma`, `prisma/migrations/20261218030000_crowd_pin_image/migration.sql`
  - `src/shared/ui/BottomSheet.tsx`
  - `src/features/preorder/components/{PreOrderSection,OrdersClient}.tsx`, `src/features/preorder/server/state-machine.ts`
  - `src/features/threads/server/service.ts`, `src/app/(main)/komunitas/page.tsx`
  - `src/features/crowd-pins/{schemas,server/service,hooks/useCrowdPins,components/CrowdPinCard}.ts[x]`, `src/features/live-map/components/HomeMapClient.tsx`

### [2026-12-18 09:30 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Konfigurasi Deployment Vercel (`vercel.json`)
- **Ringkasan:** Menambahkan `vercel.json` dengan `framework: "nextjs"`, `buildCommand` (`npx prisma generate && npm run build`), jadwal cron `/api/cron/expire-shares`, serta header `Cache-Control` dan `Service-Worker-Allowed` untuk `/sw.js` agar siap dideploy otomatis saat masuk ke branch `main`.
- **Berkas Terkait:**
  - `vercel.json`

### [2026-12-18 09:20 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Midtrans Snap Langsung Saat Pesan & Sistem Escrow (Dana Ditahan Hingga Diambil)
- **Ringkasan:** Menambahkan kolom `escrowStatus` dan `releasedAt` pada `PreOrder` (`prisma/schema.prisma` + migrasi `20261218022000_preorder_escrow`), menambahkan loader Midtrans Snap (`loadMidtransSnap`), endpoint verifikasi status `POST /api/preorders/[id]/pay/confirm` agar status pembayaran langsung tersinkron di localhost maupun production, opsi `Bayar Online (Midtrans)` vs `Bayar di Tempat` langsung di `PreOrderSection.tsx`, serta transisi `Sudah Diambil & Selesai` oleh pembeli di `state-machine.ts` dan `OrdersClient.tsx` yang otomatis mencairkan dana (`HELD` -> `RELEASED`) dan mengirim notifikasi ke pedagang.
- **Berkas Terkait:**
  - `prisma/schema.prisma`, `prisma/migrations/20261218022000_preorder_escrow/migration.sql`
  - `src/app/api/preorders/[id]/pay/confirm/route.ts`, `src/app/api/webhooks/midtrans/route.ts`
  - `src/features/preorder/server/{state-machine,service}.ts`, `src/features/preorder/lib/load-snap.ts`
  - `src/features/preorder/components/{PreOrderSection,OrdersClient}.tsx`

### [2026-12-18 09:05 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Favicon Tab Browser, Pemindahan Request/Lapor/Heatmap ke Drawer Profil, Review Bintang Animasi, Rating Toko di Komunitas, Pembayaran Midtrans, Chat Pedagang, & Web Push Notification
- **Ringkasan:** Menambahkan `src/app/icon.png` dari `logo_cicipin.png` sebagai favicon tab browser, menghapus overlay tombol `Request Jajan`, `Lapor Pedagang`, dan `Heatmap Permintaan` dari peta `HomeMapClient.tsx` dan memindahkannya ke `ProfileDrawer.tsx`, mengubah tombol rating angka `1-5` pada `ReviewList.tsx` menjadi 5 bintang beranimasi, menampilkan nama dagangan dan rata-rata rating toko pada postingan vendor di `/komunitas` (`src/features/threads/server/service.ts` & `komunitas/page.tsx`), serta menambahkan fondasi dan UI untuk pembayaran online Midtrans (`/api/preorders/[id]/pay`, `/api/webhooks/midtrans`), chat langsung pembeli-pedagang (`ChatMessage`, `/api/chat/[vendorId]`, `ChatSheet`), dan Web Push Notification (`PushSubscription`, `public/sw.js`, `/api/push/subscribe`, `PushPermissionButton`).
- **Berkas Terkait:**
  - `src/app/icon.png`, `public/sw.js`
  - `prisma/schema.prisma`, `prisma/migrations/20261218015000_midtrans_chat_push/migration.sql`, `src/shared/lib/env.ts`
  - `src/shared/shell/ProfileDrawer.tsx`, `src/features/live-map/components/HomeMapClient.tsx`
  - `src/features/reviews/components/ReviewList.tsx`, `src/features/threads/{server/service,hooks/useThreads}.ts`, `src/app/(main)/komunitas/page.tsx`
  - `src/app/api/preorders/[id]/pay/route.ts`, `src/app/api/webhooks/midtrans/route.ts`, `src/app/api/chat/[vendorId]/route.ts`, `src/app/api/push/subscribe/route.ts`
  - `src/features/chat/components/ChatSheet.tsx`, `src/features/notifications/components/PushPermissionButton.tsx`, `src/features/vendor-detail/components/VendorDetailView.tsx`, `src/features/preorder/components/OrdersClient.tsx`, `src/app/(main)/notifikasi/page.tsx`

### [2026-12-18 06:26 WIB] - Adi - dev-adi

- **Area/Fitur:** Posisi Zoom Control Peta dan Tautan Toko Buka/Tutup di Komunitas
- **Ringkasan:** Memindahkan kontrol zoom Leaflet ke pojok kanan bawah (`ZoomControl position="bottomright"` dengan `zoomControl={false}`) di `MapViewInner.tsx` agar tidak bertumpuk dengan panel kontrol desktop di kiri atas. Menambahkan endpoint `GET /api/threads/vendors` agar dropdown tautan pedagang di `/komunitas` menampilkan seluruh toko baik yang sedang buka maupun tutup.
- **Berkas Terkait:**
  - `src/features/live-map/components/MapViewInner.tsx`
  - `src/app/api/threads/vendors/route.ts`
  - `src/app/(main)/komunitas/page.tsx`
  - `CHANGELOG.md`

### [2026-12-18 06:15 WIB] - Adi - dev-adi

- **Area/Fitur:** Perbaikan Layout Desktop Peta, Penyatuan Menu Pesanan Pedagang, Cache Status Pesanan, dan Pencarian Pedagang Keliling Tutup
- **Ringkasan:** Memperbaiki `HomeMapClient.tsx` dari `md:static` menjadi `md:relative md:inset-auto` agar panel peta tidak menumpuk di atas `SideNav`. Menyatukan menu `Order` dan `Pesanan` untuk pedagang menjadi satu menu `Pesanan` (`/vendor/pesanan`) di `SideNav.tsx` dan `BottomNav.tsx`, serta menambahkan menu `Permintaan` di `SideNav.tsx`. Membedakan tombol peta untuk `VENDOR` (`Heatmap Permintaan`) vs `CUSTOMER` (`Request Jajan` dan `Lapor Pedagang`). Memperbarui cache status pre-order langsung di `OrdersClient.tsx` saat transisi status berhasil. Mengizinkan pedagang keliling (`MOBILE`) yang sedang tutup tetap muncul pada pencarian `/cari` (`search.service.ts` dan `ranking.ts`) agar pembeli tetap dapat melihat profil, menu, dan ulasan.
- **Berkas Terkait:**
  - `src/features/live-map/components/HomeMapClient.tsx`
  - `src/shared/shell/SideNav.tsx`, `src/shared/shell/BottomNav.tsx`
  - `src/features/preorder/components/OrdersClient.tsx`
  - `src/features/search/server/search.service.ts`, `src/features/search/server/ranking.ts`
  - `CHANGELOG.md`

### [2026-12-18 05:25 WIB] - Adi - dev-adi

- **Area/Fitur:** Perbaikan Layout Peta Mobile, ReviewForm Pesanan, Request Jajan & Laporan Warga di Peta, Sinkronisasi Favorit, dan Tautan UMKM di Komunitas
- **Ringkasan:** Menghapus celah kosong di bawah peta dan di atas `BottomNav` pada tampilan mobile (`HomeMapClient.tsx`). Menambahkan `ReviewForm` pada pre-order berstatus `COMPLETED` di `OrdersClient.tsx`. Mengintegrasikan tombol dan sheet `RequestJajanCard`, `CrowdPinReportForm`, `CrowdPinStatusCard`, pin laporan warga di `MapViewInner.tsx`, serta `FavoriteButton` di peta utama. Menyinkronkan status awal `FavoriteButton` dengan `/api/favorites` dan menambahkan pilihan tautan nama pedagang (`vendorId`) pada form postingan di `/komunitas`.
- **Berkas Terkait:**
  - `src/features/live-map/components/HomeMapClient.tsx`
  - `src/features/live-map/components/MapViewInner.tsx`
  - `src/features/preorder/components/OrdersClient.tsx`
  - `src/features/favorites/components/FavoriteButton.tsx`
  - `src/features/favorites/hooks/useFavorites.ts`
  - `src/app/(main)/komunitas/page.tsx`
  - `CHANGELOG.md`

### [2026-12-18 01:38 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Portal Drawer Profil, Menu di Profil, Scroll Komunitas, & Aturan Radar Keliling vs Menetap
- **Ringkasan:** Merender `ProfileDrawer.tsx` melalui `createPortal` agar tidak tertutup tombol peta (`LocateFixed`), mengubah label `Dasbor Lapak` menjadi `Dashboard` dan memindahkan tautan `Menu` (`/vendor/menu`) ke dalam drawer profil (menghapus `Lapak` dan `Menu` dari `SideNav.tsx`), membuat header dan composer `/komunitas` tetap diam dengan feed yang dapat di-scroll di dalamnya, menyembunyikan tombol `Radar` untuk pedagang menetap (`STATIONARY`) di `BottomNav` dan `SideNav` serta menghapus cincin biru aktif pada tombol `Radar`, menyembunyikan pedagang keliling (`MOBILE`) yang tutup dari peta (`get-map-vendors.ts`) sambil tetap menampilkannya di `/cari`, dan menambahkan alert `"Toko sedang tutup"` jika pedagang keliling menekan Radar saat Live Radar nonaktif (`HomeMapClient.tsx`).
- **Berkas Terkait:**
  - `src/shared/shell/{ProfileDrawer,BottomNav,SideNav}.tsx`
  - `src/features/live-map/server/get-map-vendors.ts`, `src/features/live-map/components/HomeMapClient.tsx`
  - `src/app/(main)/komunitas/page.tsx`

### [2026-12-18 01:12 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Konsistensi Tipografi Plus Jakarta Sans
- **Ringkasan:** Memastikan `html`, `body`, `input`, `textarea`, `select`, dan `button` selalu mewarisi `--font-sans` (Plus Jakarta Sans) di `globals.css`, serta mengganti `font-mono` pada timer Live Radar di `VendorDashboardClient.tsx` menjadi `font-sans`.
- **Berkas Terkait:**
  - `src/app/globals.css`, `src/features/vendor-profile/components/VendorDashboardClient.tsx`

### [2026-12-18 01:05 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Pemisahan Edit Profil Pribadi vs Dasbor Usaha, Update Lokasi Radar Pedagang Keliling, & Header Pesanan/Dasbor
- **Ringkasan:** Menambahkan kolom `birthDate` dan `gender` pada model `User` (`prisma/schema.prisma` + migrasi `20261217175941_user_personal_profile`), memperbarui `GET/PATCH /api/me` untuk mendukung pembaruan nama, email, tanggal lahir, jenis kelamin, dan ubah password, memfokuskan `/profil` (`ProfileClient.tsx`) pada data pribadi serta menghapus tombol dan field usaha dari halaman profil, menambahkan tautan `Dasbor Lapak` di bawah `Edit Profil` pada `ProfileDrawer.tsx`, merapikan header `OrdersClient.tsx` (`Pesanan Saya` di kiri, ikon di tengah, `ProfileButton` di kanan) dan `VendorDashboardClient.tsx` (hanya logo + status/profil tanpa tulisan `Dasbor Lapak` & nama toko), serta memperbarui lokasi pedagang keliling otomatis saat tombol Radar ditekan (`HomeMapClient.tsx` & tombol satu klik `Perbarui Lokasi Sekarang` di `VendorDashboardClient.tsx`).
- **Berkas Terkait:**
  - `prisma/schema.prisma`, `prisma/migrations/20261217175941_user_personal_profile/migration.sql`
  - `src/app/api/me/route.ts`, `src/features/auth/hooks/useMe.ts`, `src/features/auth/components/ProfileClient.tsx`
  - `src/shared/shell/ProfileDrawer.tsx`, `src/features/preorder/components/OrdersClient.tsx`
  - `src/features/vendor-profile/components/VendorDashboardClient.tsx`, `src/features/live-map/components/HomeMapClient.tsx`

### [2026-12-18 00:45 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Konsistensi Header Profil, Logo Kembali ke Peta, Layout Pesanan, Kontras Mode Gelap Cari, & Animasi Transisi Halaman
- **Ringkasan:** Mengekstrak `ProfileButton` di `ProfileDrawer.tsx` dan menampilkannya di pojok kanan navbar/header seluruh halaman (`SearchClient`, `OrdersClient`, `komunitas`, `notifikasi`, `favorit`, `MenuManager`, `VendorDashboardClient`, `HomeMapClient`), menjadikan logo `cicipin` tautan kembali ke `/`, menata ulang header `/pesanan` dengan `/assets/logo_cicipin.png` di tengah serta `Pesanan Saya` dan `ProfileButton` di kanan, memperbaiki kontras mode gelap (`text-fg`) di `SearchClient.tsx`, dan meningkatkan animasi transisi halaman pada `PageTransition.tsx` (`y: 16 -> 0` + fade).
- **Berkas Terkait:**
  - `src/shared/shell/{ProfileDrawer,PageTransition,index}.ts[x]`
  - `src/features/search/components/SearchClient.tsx`, `src/features/preorder/components/OrdersClient.tsx`
  - `src/features/live-map/components/HomeMapClient.tsx`, `src/features/vendor-profile/components/VendorDashboardClient.tsx`, `src/features/menu/components/MenuManager.tsx`
  - `src/app/(main)/{komunitas,notifikasi,favorit}/page.tsx`

### [2026-12-18 00:25 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Sidebar Profil Geser, Posisi Notifikasi, Penyederhanaan Teks UX, & Kontras Mode Gelap
- **Ringkasan:** Membuat `ProfileDrawer.tsx` (sidebar geser ala Google Maps/Instagram dengan opsi Edit Profil dan Keluar) saat avatar profil diklik di `SideNav.tsx` dan `HomeMapClient.tsx`, memisahkan tombol `Notifikasi` ke atas `ThemeToggle` pada `SideNav.tsx` dan header mobile, menyembunyikan `Favorit` untuk role `VENDOR`, menyederhanakan halaman `/profil` (hanya tombol kembali `<-` tanpa teks `Peta` dan logo dengan transisi geser), menghapus subjudul/teks verbose di `OrdersClient.tsx` dan `MenuManager.tsx`, serta memperbaiki kontras `text-fg` di mode gelap pada `/notifikasi` dan `/favorit`.
- **Berkas Terkait:**
  - `src/shared/shell/{ProfileDrawer,SideNav}.tsx`
  - `src/features/live-map/components/HomeMapClient.tsx`
  - `src/features/auth/components/ProfileClient.tsx`
  - `src/features/preorder/components/OrdersClient.tsx`, `src/features/menu/components/MenuManager.tsx`
  - `src/app/(main)/{notifikasi,favorit}/page.tsx`

### [2026-12-17 23:58 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Kontras Mode Gelap pada Kelola Menu (`/vendor/menu`)
- **Ringkasan:** Mengganti token `text-ink` dan `border-ink` yang menempel pada latar adaptif (`bg-base`/`bg-card`) di `MenuManager.tsx` menjadi `text-fg` dan `border-line` agar judul `Kelola Menu`, label form, state kosong, dan tag menu tetap terbaca jelas di mode gelap.
- **Berkas Terkait:**
  - `src/features/menu/components/MenuManager.tsx`

### [2026-12-17 23:52 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Header Halaman Komunitas
- **Ringkasan:** Menghapus teks judul `Komunitas` dan tombol `Lokasi Aktif` dari header `/komunitas` agar hanya menampilkan logo (serta tombol `Gunakan Lokasi` hanya saat izin lokasi ditolak/galat).
- **Berkas Terkait:**
  - `src/app/(main)/komunitas/page.tsx`

### [2026-12-17 23:48 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Penyederhanaan Navigasi Desktop & Panel Mengambang Peta
- **Ringkasan:** Menghapus item `Cari` dari `SideNav.tsx` pada mode desktop karena sudah tersedia di panel mengambang peta, serta menghapus teks status `"Lokasi aktif otomatis"` dan `"Mendeteksi lokasi..."` pada panel mengambang `HomeMapClient.tsx`.
- **Berkas Terkait:**
  - `src/shared/shell/SideNav.tsx`, `src/features/live-map/components/HomeMapClient.tsx`

### [2026-12-17 23:35 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Logo Header Mobile (`logo-cicipin-samping.png`)
- **Ringkasan:** Memperbarui `Logo.tsx` varian `inline` agar memakai aset `/assets/logo-cicipin-samping.png` dengan ukuran `h-14` agar terlihat besar dan jelas di mode mobile, serta menambahkan `scale-125` pada `variant="icon"` di `SideNav`.
- **Berkas Terkait:**
  - `public/assets/logo-cicipin-samping.png`, `src/shared/ui/Logo.tsx`

### [2026-12-17 23:32 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Penyesuaian Varian & Ukuran Logo (`inline`, `full`, `icon`)
- **Ringkasan:** Menambahkan varian `inline` pada `Logo.tsx` (ikon `logo_cicipin.png` `size-11` dengan tulisan samping `cicipin` `font-logo text-3xl` untuk header halaman), memperbesar `variant="icon"` di `SideNav.tsx` menjadi `size-14`, serta memperbesar `variant="full"` (`logo_cicipin_tulisan.png`) di `/login` dan `/register` menjadi `h-24`.
- **Berkas Terkait:**
  - `src/shared/ui/Logo.tsx`, `src/shared/shell/SideNav.tsx`
  - `src/app/(auth)/{login,register}/page.tsx`

### [2026-12-17 23:22 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Ukuran Logo Aplikasi
- **Ringkasan:** Memperbesar ukuran logo di `Logo.tsx` (default `h-11` untuk `full`, `size-12` untuk `icon`), `SideNav.tsx` (`size-13`), serta halaman `/login` dan `/register` (`h-14`).
- **Berkas Terkait:**
  - `src/shared/ui/Logo.tsx`, `src/shared/shell/SideNav.tsx`
  - `src/app/(auth)/{login,register}/page.tsx`

### [2026-12-17 23:18 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Header Halaman Komunitas
- **Ringkasan:** Menghapus subjudul "Kabar jajanan terdekat dalam 72 jam terakhir" pada header `/komunitas` dan menyatukan logo `cicipin` dengan judul `Komunitas` dalam satu baris header.
- **Berkas Terkait:**
  - `src/app/(main)/komunitas/page.tsx`

### [2026-12-17 23:12 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Panel Cari Mengambang ala Google Maps, Posisi Radar di Atas Desktop, dan Aset Logo
- **Ringkasan:** Mengubah panel kontrol peta desktop di `HomeMapClient.tsx` menjadi panel mengambang ala Google Maps (peta penuh di latar belakang dengan search pill ke `/cari`, filter kategori, dan daftar lapak yang bisa dilipat), memindahkan tombol Live Radar ke posisi paling atas di `SideNav.tsx` pada mode desktop, serta membuat aset logo di `public/assets/logo-icon.svg` (ikon tanpa tulisan untuk pojok kiri `SideNav`) dan `public/assets/logo-full.svg` serta memperbarui `Logo.tsx` dengan varian `icon` dan `full` untuk halaman `/login` dan `/register`.
- **Berkas Terkait:**
  - `public/assets/{logo-icon.svg,logo-full.svg}`
  - `src/shared/ui/Logo.tsx`
  - `src/shared/shell/SideNav.tsx`
  - `src/features/live-map/components/HomeMapClient.tsx`

### [2026-12-17 22:50 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Perbaikan Navigasi Live Radar, Deteksi Lokasi Geolocation, dan Rute Peta
- **Ringkasan:** Memperbaiki tombol Live Radar di `BottomNav` dan `SideNav` agar selalu membuka peta Live Radar (`/`) dan memicu event `cicipin:radar-focus` (tidak lagi mengalihkan vendor ke halaman edit profil `/vendor/dashboard`), menambahkan fallback `enableHighAccuracy: false` pada `useUserLocation` dan `VendorDashboardClient` agar deteksi lokasi tidak gagal karena timeout GPS di desktop/browser, menambahkan tombol deteksi ulang lokasi pada peta serta banner error lokasi dengan fallback klik peta manual, dan menambahkan timeout 5 detik dengan `AbortController` pada query rute OSRM di `useRouteToVendor`.
- **Berkas Terkait:**
  - `src/shared/shell/{BottomNav,SideNav}.tsx`
  - `src/features/live-map/hooks/{useUserLocation,useRouteToVendor}.ts`
  - `src/features/live-map/components/HomeMapClient.tsx`
  - `src/features/vendor-profile/components/VendorDashboardClient.tsx`

### [2026-12-17 22:35 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Stabilitas Peta Live Radar, Highlight Navigasi Radar, Pre-Order Penuh, Foto Menu, Komunitas ala X/Twitter, dan Saran Tab Cari
- **Ringkasan:** Memperbaiki stabilitas pin peta saat pan/zoom (`React.memo`, `useCallback`, pembulatan koordinat query 10 km), mempertahankan pin `MOBILE` yang mati sebagai status `Tutup` (grayscale + label Tutup), menghapus kewajiban Check-in redundan pada Live Radar, menambahkan ikon pin per kategori usaha, menonjolkan tombol Live Radar di tengah `BottomNav` dan `SideNav`, melengkapi fitur Pre-Order (`/api/preorders`, `/pesanan`, `/vendor/pesanan`, `PreOrderSection` di detail UMKM), menambahkan upload foto menu, notifikasi tutup lapak dan status pre-order, redesign `/komunitas` ala X/Twitter dengan upload gambar dan banner postingan baru, serta saran varian jajanan di `/cari`.
- **Berkas Terkait:**
  - `src/shared/lib/vendor-expiry.ts`, `src/features/vendor-profile/server/vendor.ts`, `src/features/vendor-profile/components/VendorDashboardClient.tsx`
  - `src/features/live-map/server/get-map-vendors.ts`, `src/features/live-map/hooks/useMapVendors.ts`, `src/features/live-map/components/{MapViewInner,HomeMapClient}.tsx`
  - `src/shared/shell/{BottomNav,SideNav}.tsx`
  - `src/features/preorder/**`, `src/app/api/preorders/**`, `src/app/(main)/{pesanan,vendor/pesanan}/page.tsx`
  - `src/features/menu/components/MenuManager.tsx`, `src/features/vendor-detail/components/VendorDetailView.tsx`
  - `src/app/(main)/komunitas/page.tsx`, `src/features/search/components/SearchClient.tsx`

### [2026-12-17 21:58 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Navbar Rail Desktop ala Google Maps dan Rute Pembeli ke Penjual
- **Ringkasan:** Menambahkan `SideNav` rail di `(main)/layout.tsx` agar seluruh menu navigasi (Peta, Cari, Komunitas, Pesanan, Favorit, Notifikasi, serta Lapak untuk pedagang, ThemeToggle, dan Profil) tersedia di mode desktop. Menambahkan `useRouteToVendor` (OSRM dengan cadangan garis lurus Haversine), `Polyline` rute pada `MapViewInner.tsx`, serta tombol `Rute di Peta` dan `Google Maps` di `HomeMapClient.tsx`.
- **Berkas Terkait:**
  - `src/app/(main)/layout.tsx`
  - `src/shared/shell/SideNav.tsx`
  - `src/features/live-map/hooks/useRouteToVendor.ts`
  - `src/features/live-map/components/{MapViewInner,HomeMapClient}.tsx`

### [2026-12-17 21:42 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Penggantian Tile Peta ke OpenStreetMap Standar
- **Ringkasan:** Menghapus URL tile CARTO (`basemaps.cartocdn.com`) yang meminta API key dan menggantinya dengan tile gratis standar OpenStreetMap pada `MapViewInner.tsx`, serta membersihkan aturan `.dark .leaflet-container` di `globals.css`.
- **Berkas Terkait:**
  - `src/features/live-map/components/MapViewInner.tsx`
  - `src/app/globals.css`

### [2026-12-17 21:30 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Optimasi Performa Transisi Tab dan Navbar
- **Ringkasan:** Menghapus `backdrop-blur-md` di atas peta Leaflet serta animasi ganda `animejs` pada `BottomNav`, meringankan `PageTransition` menjadi transisi `opacity` 120 ms, dan mempercepat spring `layoutId` agar perpindahan tab tetap ringan.
- **Berkas Terkait:**
  - `src/shared/shell/{BottomNav,SideNav,PageTransition}.tsx`
  - `src/features/live-map/components/HomeMapClient.tsx`

### [2026-12-17 21:25 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Hapus Hitungan Lapak, Warna Navbar Mode Terang, dan Peta Leaflet Mode Gelap
- **Ringkasan:** Menghapus badge jumlah lapak di header peta, mengganti latar navbar mode terang menjadi warna krem hangat (`--c-nav: #FFFBEB`), serta menambahkan tile CartoDB Dark Matter pada `MapViewInner.tsx` saat mode gelap aktif.
- **Berkas Terkait:**
  - `src/app/globals.css`
  - `src/shared/shell/{BottomNav,SideNav}.tsx`
  - `src/features/live-map/components/{HomeMapClient,MapViewInner}.tsx`

### [2026-12-17 21:20 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Avatar Profil Bulat, Border Halus, dan Mode Gelap (Dark Mode)
- **Ringkasan:** Mengubah tombol profil pada peta menjadi avatar bulat saja (`size-11 rounded-full`), memperhalus seluruh garis border dan bayangan kartu/navigasi (`border-line` dan `shadow-craft` lembut), serta menambahkan mode gelap (`ThemeToggle` + variabel `.dark` di `globals.css`).
- **Berkas Terkait:**
  - `src/app/globals.css`, `src/app/layout.tsx`, `src/app/providers.tsx`
  - `src/shared/ui/{ThemeToggle,CraftCard,CraftButton,CraftInput,Badge,StockLabel,Logo,index}.tsx`
  - `src/shared/shell/{BottomNav,SideNav}.tsx`
  - `src/features/live-map/components/HomeMapClient.tsx`
  - `src/features/auth/components/{ProfileClient,LoginForm,RegisterForm}.tsx`
  - `src/app/(auth)/{login,register}/page.tsx`, `src/features/vendor-profile/components/VendorDashboardClient.tsx`

### [2026-12-17 21:05 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Halaman Pesanan (`/pesanan`) dan Animasi Navigasi Shell (`Motion` + `Anime.js`)
- **Ringkasan:** Menambahkan halaman `/pesanan` agar tidak lagi 404 sambil menunggu modul pre-order penuh dari Irsyad. Menambahkan animasi `layoutId` spring dan `Anime.js` pada `BottomNav`, `SideNav`, serta `PageTransition` pada `(main)/layout.tsx`.
- **Berkas Terkait:**
  - `src/app/(main)/pesanan/page.tsx`
  - `src/app/(main)/layout.tsx`
  - `src/shared/shell/BottomNav.tsx`
  - `src/shared/shell/SideNav.tsx`
  - `src/shared/shell/PageTransition.tsx`

### [2026-12-17 17:38 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Pemisahan Changelog per Developer
- **Ringkasan:** Memisahkan isi catatan perubahan berdasarkan nama developer ke `changelog/changelog-adi/CHANGELOG.md`, `changelog/changelog-irsyad/CHANGELOG.md`, dan `changelog/changelog-mervin/CHANGELOG.md`.
- **Berkas Terkait:**
  - `changelog/changelog-adi/CHANGELOG.md`
  - `changelog/changelog-irsyad/CHANGELOG.md`
  - `changelog/changelog-mervin/CHANGELOG.md`
  - `CHANGELOG.md`

### [2026-12-17 11:42 WIB] - Irsyad - dev-irsyad

- **Area/Fitur:** Manajemen Menu, Pencarian & Ranking, dan Detail UMKM
- **Ringkasan:** Mengimplementasikan CRUD menu beserta status stok 3 tingkat, API & UI pencarian dengan algoritma peringkat (`rankSearchCandidates`), unit test `U-RNK-01` sampai `U-RNK-04`, serta halaman dan API detail UMKM.
- **Berkas Terkait:**
  - `src/features/{menu,search,vendor-detail}/**`
  - `src/app/(main)/{cari,umkm,vendor/menu}/**`
  - `src/app/api/{menu-items,search,vendors/[id]}/**`
  - `tests/unit/search/ranking.test.ts`

### [2026-12-17 11:10 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Posisi Tombol Profil di Header Mobile
- **Ringkasan:** Memindahkan tombol `Profil` ke pojok kanan atas header mobile pada `HomeMapClient.tsx`, dengan logo `cicipin` dan badge jumlah lapak di sebelah kiri.
- **Berkas Terkait:**
  - `src/features/live-map/components/HomeMapClient.tsx`

### [2026-12-17 11:05 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Ikon Pin Peta Leaflet (`Bike`, `Store`, dan Pin Lokasi Pengguna)
- **Ringkasan:** Menambahkan ikon SVG statis `Bike` (pedagang keliling), `Store` (pedagang menetap), dan pin lokasi pengguna berdenyut `cyan` pada `MapViewInner.tsx` tanpa menyisipkan teks pengguna ke HTML `L.divIcon`.
- **Berkas Terkait:**
  - `src/features/live-map/components/MapViewInner.tsx`

### [2026-12-17 11:00 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Tata Letak Google Maps Desktop, Header Mobile Auto-GPS, Profil & Edit Profil, serta Motion/Anime.js/shadcn
- **Ringkasan:** Memperbarui `PRD.md` dan `TDD.md` untuk penggunaan `motion`, `animejs`, dan `shadcn/ui`. Menambahkan panel kontrol kiri ala Google Maps pada mode desktop, mengubah header mobile menjadi tombol `Profil` di paling kiri, menghapus tombol Lokasi Saya dan menggantinya dengan tracking lokasi otomatis saat membuka peta, menambahkan endpoint `PATCH /api/me` serta halaman `/profil` (tampilan foto & edit profil), dan menerapkan animasi `motion/react` serta `animejs`.
- **Berkas Terkait:**
  - `PRD.md`, `TDD.md`, `docs/PRD.md`, `docs/TDD.md`, `package.json`, `package-lock.json`
  - `src/shared/lib/cn.ts`, `src/app/providers.tsx`, `src/shared/ui/CraftButton.tsx`, `src/shared/ui/CraftCard.tsx`
  - `src/app/api/me/route.ts`, `src/features/auth/hooks/useMe.ts`, `src/features/auth/components/ProfileClient.tsx`, `src/app/(auth)/profil/page.tsx`, `src/features/auth/index.ts`
  - `src/features/live-map/hooks/useUserLocation.ts`, `src/features/live-map/components/HomeMapClient.tsx`

### [2026-12-16 22:25 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Migration Awal Database Supabase dan Constraint Geospasial
- **Ringkasan:** Menjalankan dan menerapkan migration `20261216152202_init` serta `20261216152255_constraints_and_geo_index` (CHECK constraint, indeks geospasial, dan `pg_trgm`) ke PostgreSQL Supabase.
- **Berkas Terkait:**
  - `prisma/migrations/migration_lock.toml`
  - `prisma/migrations/20261216152202_init/migration.sql`
  - `prisma/migrations/20261216152255_constraints_and_geo_index/migration.sql`

### [2026-12-16 22:20 WIB] - Adi - dev-adi

- **Area/Fitur:** Shared UI/Shell lanjutan, Notifikasi, Favorit, Forum Komunitas, Request Jajan & Demand Heatmap, Crowdsourced Pin, dan Ulasan Terverifikasi
- **Ringkasan:** Melengkapi komponen `BottomSheet`, `Toast`, `SideNav`, dan `PageTransition`. Mengimplementasikan seluruh fitur milik Adi beserta service server, validasi Zod `.strict()`, rate limit, proteksi privasi grid (`0.0025` derajat), API routes, hooks TanStack Query, halaman UI (`notifikasi`, `favorit`, `komunitas`, `vendor/permintaan`), serta unit test (`U-GEO-03`, `U-NTF-01`, dan validasi skema).
- **Berkas Terkait:**
  - `src/shared/ui/{BottomSheet,Toast,index}.ts`, `src/shared/shell/{SideNav,PageTransition,index}.ts`
  - `src/features/{notifications,favorites,threads,demand,crowd-pins,reviews}/**`
  - `src/app/api/{notifications,favorites,threads,demand-pins,crowd-pins,reviews}/**`
  - `src/app/api/map/{demand,pins}/route.ts`, `src/app/api/vendors/[id]/{favorite,reviews}/route.ts`
  - `src/app/(main)/{notifikasi,favorit,komunitas,vendor/permintaan}/page.tsx`
  - `tests/unit/demand/grid-cell.test.ts`, `tests/unit/notifications/cooldown.test.ts`, `tests/unit/adi-schemas.test.ts`

### [2026-12-16 21:00 WIB] - Mervin - dev-mervin-foundation-radar

- **Area/Fitur:** Pembaruan Konvensi Branch, Fondasi v2.0, Auth, Profil UMKM, Upload Gambar, Live Radar, dan Peta Leaflet
- **Ringkasan:** Memperbarui konvensi penamaan branch menjadi `dev-<nama>-<ringkasan>` di `AGENTS.md`, `CHANGELOG.md`, `DEVOPS.md`, `TDD.md`, dan `.github/workflows/ci-pipeline.yml`. Mengimplementasikan `prisma/schema.prisma` v2.0 beserta constraint geospasial dan `pg_cron`, utilitas inti `src/shared/lib/` (termasuk `toCell`/`cellCenter` `0.0025`), kontrak lintas fitur, endpoint auth/register/me/vendors/uploads/map/cron, serta UI Art Craft / FigCraft untuk halaman login, register, peta utama, dan dasbor Live Radar.
- **Berkas Terkait:**
  - `AGENTS.md`, `CHANGELOG.md`, `DEVOPS.md`, `PRD.md`, `TDD.md`, `.github/workflows/ci-pipeline.yml`
  - `prisma/schema.prisma`, `prisma/constraints_and_geo_index.sql`, `.env.example`, `package.json`
  - `src/shared/contracts/*`, `src/shared/lib/*`, `src/shared/fonts/index.ts`, `src/shared/ui/*`, `src/shared/shell/BottomNav.tsx`
  - `src/app/globals.css`, `src/app/layout.tsx`, `src/app/providers.tsx`
  - `src/features/{auth,vendor-profile,live-map}/**`, `src/app/(auth)/**`, `src/app/(main)/page.tsx`, `src/app/(main)/vendor/dashboard/page.tsx`
  - `src/app/api/{auth,me,uploads,cron,map,vendors/me}/**`
  - `tests/unit/{geo,vendor-status,auth-schemas,storage}.test.ts`

### [2026-12-16 22:30 WIB] - Adi - dev-adi-design-system-shell

- **Area/Fitur:** Sistem Desain Art Craft / FigCraft, Tipografi, dan Shared UI Shell
- **Ringkasan:** Mengonfigurasi token warna baru (`#9EF7FF`, `#FFFFAF`, `#FFAE4C`, `#D6FFE5`, `#FF9FD2`, `#0F172A`, `#FFFFFF`, `#F8FAFC`, `#64748B`, `#B91C1C`) dan bayangan hard-offset `shadow-craft` di `globals.css`. Menambahkan konfigurasi font lokal `TokyoMatcha.woff2` khusus komponen `Logo` ("cicipin") dan `Plus Jakarta Sans` untuk tipografi global. Membangun komponen dasar `CraftCard`, `CraftButton`, `CraftInput`, `Badge`, `StockLabel`, `BottomSheet`, `Skeleton`, dan navigasi `BottomNav`.
- **Berkas Terkait:**
  - `src/app/globals.css`
  - `src/shared/fonts/index.ts`
  - `src/shared/fonts/TokyoMatcha.woff2`
  - `src/shared/ui/Logo.tsx`
  - `src/shared/ui/CraftCard.tsx`
  - `src/shared/ui/CraftButton.tsx`
  - `src/shared/ui/CraftInput.tsx`
  - `src/shared/ui/Badge.tsx`
  - `src/shared/ui/StockLabel.tsx`
  - `src/shared/ui/BottomSheet.tsx`
  - `src/shared/ui/Skeleton.tsx`
  - `src/shared/shell/BottomNav.tsx`

### [2026-12-16 21:15 WIB] - Irsyad - dev-irsyad-search-ranking-seed

- **Area/Fitur:** Algoritma Peringkat Pencarian & Data Seed Menu
- **Ringkasan:** Mengimplementasikan fungsi murni `rankSearchCandidates` dengan bobot status buka (100), kecocokan kata kunci (50), jarak Haversine (40), serta penalti status stok 3 tingkat (`TERSEDIA` 1.0, `MENIPIS` 0.9, `HABIS` 0.5). Menambahkan unit test `U-RNK-01` sampai `U-RNK-04` dan menyiapkan data seed UMKM kuliner realistis.
- **Berkas Terkait:**
  - `src/features/search/server/ranking.ts`
  - `tests/unit/search/ranking.test.ts`
  - `prisma/seed.ts`

### [2026-12-16 20:00 WIB] - Mervin - dev-mervin-foundation-ci

- **Area/Fitur:** Fondasi Repositori, Skema Database Prisma v2.0, Stub Kontrak, dan CI/CD Pipeline
- **Ringkasan:** Menginisialisasi proyek Next.js 15 dengan `npm`, menyusun `prisma/schema.prisma` v2.0 beserta migration constraint geospasial dan jadwal `pg_cron` (auto-expire shareloc, pre-order, dan demand pin). Membuat helper `geo.ts` (Haversine dan grid cell `0.0025`), `vendor-status.ts`, stub kontrak lintas fitur, serta konfigurasi `.github/workflows/ci-pipeline.yml` dan `DEVOPS.md`.
- **Berkas Terkait:**
  - `PRD.md`
  - `TDD.md`
  - `AGENTS.md`
  - `CHANGELOG.md`
  - `DEVOPS.md`
  - `.github/workflows/ci-pipeline.yml`
  - `prisma/schema.prisma`
  - `src/shared/lib/geo.ts`
  - `src/shared/lib/vendor-status.ts`
  - `src/shared/contracts/vendor.ts`
