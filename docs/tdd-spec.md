# Cicipin: Technical Design Document (TDD)

Versi: 1.0
Stack: Next.js 15 (App Router), TypeScript strict, Tailwind CSS v4, Framer Motion, Prisma ORM, PostgreSQL (Supabase), Auth.js (NextAuth v5), Leaflet, Zod, TanStack Query v5, Lucide React, Vitest, Playwright.

Dokumen ini adalah sumber kebenaran untuk database, arsitektur folder, kontrak API, aturan lokasi, dan integrasi frontend. Jika kode berbeda dengan dokumen ini, perbarui dokumen terlebih dahulu (dengan persetujuan tim), lalu ubah kode.

---

## 0. Keputusan Desain Utama

### 0.1 Tabel Arsitektur

| No | Keputusan | Alasan |
|----|-----------|--------|
| 1 | Mutasi lewat Route Handler (`src/app/api/**`), bukan Server Actions | Satu kontrak API, mudah diuji |
| 2 | Logika bisnis di `src/features/<fitur>/server/*` | Route handler tetap tipis, kepemilikan kode jelas |
| 3 | Harga disimpan sebagai `Int` Rupiah | Tanpa galat floating point |
| 4 | `shareExpiresAt` adalah sumber kebenaran status pedagang keliling | Tidak bergantung pada cron |
| 5 | Koordinat tetap (`baseLat`, `baseLng`) terpisah dari koordinat live (`liveLat`, `liveLng`) | Koordinat live bisa dihapus tanpa merusak data warung tetap |
| 6 | Jarak dan peringkat dihitung oleh fungsi murni TypeScript setelah prefilter bounding box di database | Mudah diuji, cukup untuk skala MVP, tanpa PostGIS |
| 7 | Notifikasi dalam aplikasi memakai polling 30 detik | Tanpa infrastruktur WebSocket |
| 8 | Upload dua langkah: `POST /api/uploads`, lalu URL dikirim di body JSON | Validasi berkas terpusat |
| 9 | Server state hanya di TanStack Query | Tidak ada salinan data server di `useState` |
| 10 | Antarfitur hanya berkomunikasi lewat `index.ts` (client) dan `server.ts` (server) | Tiga developer bekerja paralel tanpa konflik |

### 0.2 Rumus Jarak Haversine

```
a = sin^2(dLat / 2) + cos(lat1) * cos(lat2) * sin^2(dLng / 2)
d = 2 * R * asin(sqrt(a))
R = 6371000 meter
```

```ts
// src/shared/lib/geo.ts
export type LatLng = { lat: number; lng: number };
const R = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function boundingBox(center: LatLng, radiusM: number) {
  const dLat = (radiusM / R) * (180 / Math.PI);
  const dLng = dLat / Math.max(Math.cos(toRad(center.lat)), 0.01);
  return {
    minLat: center.lat - dLat,
    maxLat: center.lat + dLat,
    minLng: center.lng - dLng,
    maxLng: center.lng + dLng,
  };
}
```

### 0.3 Strategi Auto-Expire Shareloc

| Lapis | Mekanisme | Peran |
|-------|-----------|-------|
| 1 | Filter query: `isOpen = true AND shareExpiresAt > now` | Penentu utama. Titik kedaluwarsa tidak pernah terkirim |
| 2 | Lazy expiry: `expireStaleShares(now)` dipanggil sebelum query peta dan pencarian | Merapikan `isOpen` dan menghapus koordinat live |
| 3 | Cron `pg_cron` Supabase tiap 5 menit | Membersihkan data saat tidak ada trafik |
| 4 | Client menyembunyikan marker saat `shareExpiresAt` lewat (dikoreksi dengan `serverTime`) | Tampilan tetap akurat di antara polling |

Vercel Cron pada paket Hobby hanya berjalan sekali per hari, sehingga pembersihan berkala memakai `pg_cron`.

Status efektif dihitung oleh satu fungsi:

```ts
// src/shared/lib/vendor-status.ts
export function isEffectivelyOpen(
  v: { mobility: "MOBILE" | "STATIONARY"; isOpen: boolean; shareExpiresAt: Date | null },
  now: Date,
): boolean {
  if (!v.isOpen) return false;
  if (v.mobility === "STATIONARY") return true;
  return v.shareExpiresAt !== null && v.shareExpiresAt.getTime() > now.getTime();
}
```

Aturan visibilitas:

| Tipe | Kondisi | Peta dan pencarian | Halaman detail |
|------|---------|--------------------|----------------|
| `MOBILE` | Shareloc aktif | Tampil di koordinat live | Tampil dengan lokasi |
| `MOBILE` | Mati atau kedaluwarsa | Tidak tampil | Tampil tanpa lokasi |
| `STATIONARY` | `isOpen = true` | Tampil | Tampil |
| `STATIONARY` | `isOpen = false` | Tampil dengan status Tutup | Tampil |

### 0.4 Strategi Animasi Mobile-First

1. Hanya animasikan `transform` dan `opacity`.
2. Preset terpusat di `src/shared/motion/presets.ts`.
3. Semua ruang gambar dan kartu memakai ukuran atau `aspect-ratio` tetap.
4. `prefers-reduced-motion` dihormati lewat `<MotionConfig reducedMotion="user">`.
5. Target 60fps diverifikasi di panel Performance Chrome dengan CPU throttling 4x.

---

## 1. Arsitektur Sistem

### 1.1 Diagram Komponen

```
Browser (React, Leaflet, Framer Motion, TanStack Query)
   |  HTTPS JSON, multipart untuk upload
   v
Route Handlers (src/app/api/**) -> Zod -> requireUser/requireRole
   |
   v
src/features/<fitur>/server/*  -> Prisma -> PostgreSQL (Supabase) <- pg_cron
   |
   +-> Supabase Storage (gambar)
```

### 1.2 Pohon Direktori

Tanda `[M]` Mervin, `[I]` Irsyad, `[A]` Adi, `[S]` shared (wajib sinkronisasi).

```
cicipin/
|-- AGENTS.md                                   [S]
|-- README.md                                   [S]
|-- package.json                                [S]
|-- docs/tdd-spec.md                            [S]
|-- prisma/                                     [S] (penjaga: Mervin)
|   |-- schema.prisma
|   |-- migrations/
|   `-- seed.ts
|-- src/
|   |-- app/
|   |   |-- layout.tsx                          [S]
|   |   |-- globals.css                         [S]
|   |   |-- (auth)/login, (auth)/register       [M]
|   |   |-- (main)/page.tsx                     [M] (beranda peta)
|   |   |-- (main)/vendor/dashboard/            [M]
|   |   |-- (main)/vendor/menu/                 [I]
|   |   |-- (main)/cari/                        [I]
|   |   |-- (main)/umkm/[id]/                   [I]
|   |   |-- (main)/komunitas/                   [A]
|   |   |-- (main)/favorit/                     [A]
|   |   |-- (main)/notifikasi/                  [A]
|   |   `-- api/
|   |       |-- auth/, me/, vendors/me/         [M]
|   |       |-- map/, uploads/, cron/           [M]
|   |       |-- search/, menu-items/            [I]
|   |       |-- vendors/[id]/route.ts           [I]
|   |       |-- vendors/[id]/favorite/          [A]
|   |       `-- threads/, favorites/, notifications/  [A]
|   |-- features/
|   |   |-- auth/                               [M]
|   |   |-- vendor-profile/                     [M]
|   |   |-- live-map/                           [M]
|   |   |-- menu/                               [I]
|   |   |-- search/                             [I]
|   |   |-- vendor-detail/                      [I]
|   |   |-- threads/                            [A]
|   |   |-- notifications/                      [A]
|   |   `-- favorites/                          [A]
|   `-- shared/
|       |-- lib/        (prisma, auth, session, env, http, geo, vendor-status, storage, rate-limit)  [M]
|       |-- contracts/  (tipe dan skema lintas fitur)                                               [S]
|       |-- ui/         (Button, Input, BottomSheet, Skeleton, Toast)                               [A]
|       |-- shell/      (BottomNav, SideNav, PageTransition)                                        [A]
|       `-- motion/     (presets.ts)                                                                [A]
`-- tests/ (unit, integration, e2e; subfolder per fitur)
```

Struktur isi setiap fitur:

```
src/features/<fitur>/
|-- components/
|-- hooks/
|-- server/        (service dan query, diawali import "server-only")
|-- schemas.ts     (Zod, dipakai client dan server)
|-- index.ts       (ekspor publik client)
`-- server.ts      (ekspor publik server)
```

### 1.3 Aturan Lapisan

1. Route Handler: autentikasi, validasi Zod, panggil service, format respons.
2. Prisma hanya dipakai di `server/` dan `shared/lib`.
3. Komponen client memakai hooks dan `fetch` ke `/api`.
4. Impor lintas fitur hanya dari `index.ts` atau `server.ts`.
5. Leaflet hanya diimpor di `features/live-map/components/*Inner.tsx`.

### 1.4 Kontrak Lintas Fitur

Dibuat sebagai stub pada Sprint 0 agar tidak ada yang saling menunggu.

| Ekspor | Pemilik | Pemakai |
|--------|---------|---------|
| `requireUser()`, `requireRole(role)` | Mervin | Semua |
| `MapView`, `useUserLocation()` | Mervin | Irsyad, Adi |
| `notifyFollowers(vendorId, type)` | Adi | Mervin |
| `FavoriteButton({ vendorId })` | Adi | Irsyad |
| `getMenuByVendor(vendorId)` | Irsyad | Irsyad, Adi |
| `VendorSummary` (tipe) | Shared | Semua |

```ts
// src/shared/contracts/vendor.ts
export type VendorSummary = {
  id: string;
  businessName: string;
  category: "JAJANAN_RINGAN" | "MAKANAN_BERAT" | "MINUMAN" | "KUE_ROTI" | "LAINNYA";
  mobility: "MOBILE" | "STATIONARY";
  isOpen: boolean; // status efektif
  photoUrl: string | null;
  location: { lat: number; lng: number } | null;
  distanceM: number | null;
  shareExpiresAt: string | null;
};
```

### 1.5 Variabel Lingkungan

```
DATABASE_URL=                 (pooler Supabase)
DIRECT_URL=                   (koneksi langsung untuk migrate)
AUTH_SECRET=
AUTH_URL=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_BUCKET=cicipin-public
CRON_SECRET=
```

---

## 2. Skema Database

### 2.1 `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum Role {
  CUSTOMER
  VENDOR
}
enum FoodCategory {
  JAJANAN_RINGAN
  MAKANAN_BERAT
  MINUMAN
  KUE_ROTI
  LAINNYA
}
enum MobilityType {
  MOBILE
  STATIONARY
}
enum NotificationType {
  VENDOR_OPENED
  VENDOR_SHARELOC
  THREAD_REPLY
}

model User {
  id            String           @id @default(cuid())
  name          String
  email         String           @unique
  passwordHash  String
  role          Role
  createdAt     DateTime         @default(now())
  updatedAt     DateTime         @updatedAt
  vendor        Vendor?
  likes         ThreadLike[]
  replies       ThreadReply[]
  favorites     FavoriteVendor[]
  notifications Notification[]
}

model Vendor {
  id             String            @id @default(cuid())
  userId         String            @unique
  user           User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  businessName   String
  description    String?
  category       FoodCategory
  mobility       MobilityType
  photoUrl       String?
  addressNote    String?
  baseLat        Float?
  baseLng        Float?
  liveLat        Float?
  liveLng        Float?
  isOpen         Boolean           @default(false)
  shareExpiresAt DateTime?
  locationAt     DateTime?
  lastNotifiedAt DateTime?
  createdAt      DateTime          @default(now())
  updatedAt      DateTime          @updatedAt
  menuItems      MenuItem[]
  schedules      VendorSchedule[]
  threads        CommunityThread[]
  followers      FavoriteVendor[]
  notifications  Notification[]

  @@index([mobility, isOpen, shareExpiresAt])
  @@index([category])
}

model MenuItem {
  id          String   @id @default(cuid())
  vendorId    String
  vendor      Vendor   @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  name        String
  description String?
  price       Int
  imageUrl    String?
  tags        String[] @default([])
  isAvailable Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([vendorId])
}

model VendorSchedule {
  id        String @id @default(cuid())
  vendorId  String
  vendor    Vendor @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  dayOfWeek Int    // 0 = Minggu
  openTime  String // HH:mm, WIB
  closeTime String // HH:mm, WIB

  @@unique([vendorId, dayOfWeek])
}

model CommunityThread {
  id           String        @id @default(cuid())
  vendorId     String
  vendor       Vendor        @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  content      String
  imageUrl     String?
  locationNote String?
  lat          Float         // hanya untuk pengurutan, tidak pernah dikirim ke client
  lng          Float
  createdAt    DateTime      @default(now())
  likes        ThreadLike[]
  replies      ThreadReply[]

  @@index([createdAt])
  @@index([vendorId])
}

model ThreadLike {
  threadId  String
  userId    String
  thread    CommunityThread @relation(fields: [threadId], references: [id], onDelete: Cascade)
  user      User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime        @default(now())

  @@id([threadId, userId])
  @@index([userId])
}

model ThreadReply {
  id        String          @id @default(cuid())
  threadId  String
  userId    String
  thread    CommunityThread @relation(fields: [threadId], references: [id], onDelete: Cascade)
  user      User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  content   String
  createdAt DateTime        @default(now())

  @@index([threadId, createdAt])
}

model FavoriteVendor {
  userId    String
  vendorId  String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  vendor    Vendor   @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())

  @@id([userId, vendorId])
  @@index([vendorId])
}

model Notification {
  id        String           @id @default(cuid())
  userId    String
  vendorId  String
  user      User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  vendor    Vendor           @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  type      NotificationType
  title     String
  body      String
  readAt    DateTime?
  createdAt DateTime         @default(now())

  @@index([userId, readAt, createdAt])
}

model RateLimitBucket {
  key       String   @id
  count     Int
  expiresAt DateTime
}
```

### 2.2 Migration SQL Tambahan (`constraints_and_geo_index`)

Dibuat dengan `pnpm prisma migrate dev --create-only`, lalu diisi:

```sql
ALTER TABLE "Vendor"
  ADD CONSTRAINT vendor_base_pair CHECK (("baseLat" IS NULL) = ("baseLng" IS NULL)),
  ADD CONSTRAINT vendor_live_pair CHECK (("liveLat" IS NULL) = ("liveLng" IS NULL)),
  ADD CONSTRAINT vendor_base_range CHECK ("baseLat" BETWEEN -90 AND 90 AND "baseLng" BETWEEN -180 AND 180),
  ADD CONSTRAINT vendor_live_range CHECK ("liveLat" BETWEEN -90 AND 90 AND "liveLng" BETWEEN -180 AND 180),
  ADD CONSTRAINT vendor_stationary_base CHECK ("mobility" <> 'STATIONARY' OR "baseLat" IS NOT NULL),
  ADD CONSTRAINT vendor_mobile_open CHECK (
    "mobility" <> 'MOBILE' OR "isOpen" = false
    OR ("shareExpiresAt" IS NOT NULL AND "liveLat" IS NOT NULL)
  );

ALTER TABLE "MenuItem" ADD CONSTRAINT menu_price_range CHECK ("price" >= 0 AND "price" <= 10000000);
ALTER TABLE "VendorSchedule" ADD CONSTRAINT schedule_day CHECK ("dayOfWeek" BETWEEN 0 AND 6);
ALTER TABLE "CommunityThread" ADD CONSTRAINT thread_len CHECK (char_length("content") BETWEEN 1 AND 500);
ALTER TABLE "ThreadReply" ADD CONSTRAINT reply_len CHECK (char_length("content") BETWEEN 1 AND 200);

CREATE INDEX vendor_base_geo_idx ON "Vendor" ("baseLat", "baseLng") WHERE "mobility" = 'STATIONARY';
CREATE INDEX vendor_live_geo_idx ON "Vendor" ("liveLat", "liveLng") WHERE "mobility" = 'MOBILE' AND "isOpen";
CREATE INDEX menu_tags_gin_idx ON "MenuItem" USING GIN ("tags");

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX menu_name_trgm_idx ON "MenuItem" USING GIN ("name" gin_trgm_ops);
CREATE INDEX vendor_name_trgm_idx ON "Vendor" USING GIN ("businessName" gin_trgm_ops);
```

Jadwal cron dijalankan satu kali di SQL Editor Supabase (bukan di migration, karena `pg_cron` tidak tersedia di PostgreSQL lokal):

```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('expire-shares', '*/5 * * * *', $$
  UPDATE "Vendor"
  SET "isOpen" = false, "liveLat" = NULL, "liveLng" = NULL, "shareExpiresAt" = NULL
  WHERE "mobility" = 'MOBILE' AND "shareExpiresAt" <= (now() AT TIME ZONE 'utc');
$$);
```

### 2.3 Catatan Skema

1. Tag dinormalisasi saat tulis: huruf kecil, trim, unik, maksimal 10 tag, 30 karakter per tag.
2. `isOpen` di database bisa basi. Respons API selalu memakai `isEffectivelyOpen()`.
3. `VendorSchedule` bersifat informasi. Jadwal tidak membuka lapak secara otomatis.

---

## 3. Spesifikasi Kontrak API

### 3.1 Konvensi

- Base path `/api`. JSON UTF-8. Waktu ISO 8601 UTC.
- Sukses: `{ "data": ..., "serverTime": "..." }`.
- Gagal: `{ "error": { "code": "...", "message": "Teks untuk pengguna", "details": {} } }`.
- Kode: `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`.
- Paginasi: `page` (mulai 1), `pageSize` (default 20, maksimum 50). Respons daftar: `{ items, page, pageSize, total }`.
- Sesi: cookie Auth.js (httpOnly, secure, sameSite=lax). Mutasi memeriksa header `Origin`.
- Resource milik orang lain mengembalikan `404`.

### 3.2 Auth dan Profil

| Method dan path | Akses | Keterangan |
|-----------------|-------|------------|
| `POST /api/auth/register` | Publik, 5/menit/IP | Buat akun, dan `Vendor` bila role `VENDOR` |
| `POST /api/auth/callback/credentials` | Publik, 10/menit | Disediakan Auth.js |
| `GET /api/me` | Auth | Profil dan `vendorId` |

```json
// POST /api/auth/register
{
  "name": "Sari",
  "email": "sari@mail.com",
  "password": "rahasia123",
  "role": "VENDOR",
  "vendor": {
    "businessName": "Cilok Bu Sari",
    "category": "JAJANAN_RINGAN",
    "mobility": "STATIONARY",
    "description": "Cilok bumbu kacang",
    "baseLocation": { "lat": -6.9932, "lng": 110.4203 },
    "addressNote": "Depan gerbang kampus"
  }
}
// 201
{ "data": { "id": "clx", "role": "VENDOR", "vendorId": "clv" }, "serverTime": "2026-12-09T03:00:00Z" }
```

Aturan:
1. `vendor` wajib untuk `VENDOR`, ditolak untuk `CUSTOMER`.
2. `baseLocation` wajib untuk `STATIONARY`, ditolak untuk `MOBILE`.
3. `User` dan `Vendor` dibuat dalam satu `$transaction`.
4. Email ganda: `409 EMAIL_TAKEN`. Password minimal 8 karakter, bcrypt cost 12.
5. Pendaftaran vendor menyertakan persetujuan di UI bahwa usaha hanya menjual makanan atau minuman. Kategori dibatasi enum.

### 3.3 Vendor, Shareloc, dan Peta

| Method dan path | Akses | Body atau query |
|-----------------|-------|-----------------|
| `GET /api/vendors/me` | VENDOR | - |
| `PATCH /api/vendors/me` | VENDOR | `businessName?`, `description?`, `category?`, `photoUrl?`, `addressNote?`, `baseLocation?` (STATIONARY) |
| `PUT /api/vendors/me/schedule` | VENDOR | `{ days: [{ dayOfWeek, openTime, closeTime }] }` |
| `POST /api/vendors/me/share` | VENDOR MOBILE | `{ lat, lng, durationHours (1, 2, atau 4), accuracyM? }` |
| `PATCH /api/vendors/me/share/location` | VENDOR MOBILE | `{ lat, lng, accuracyM? }`, tidak memperpanjang durasi |
| `DELETE /api/vendors/me/share` | VENDOR MOBILE | Matikan, hapus koordinat live |
| `PATCH /api/vendors/me/status` | VENDOR STATIONARY | `{ isOpen }` |
| `GET /api/map/vendors` | Publik | `lat`, `lng`, `radiusM` (100 sampai 10000), `category?`, `openOnly?`, maksimum 100 titik |
| `GET /api/cron/expire-shares` | Header `Authorization: Bearer CRON_SECRET` | Pemicu manual atau cadangan |

```json
// POST /api/vendors/me/share, 200
{ "data": { "isOpen": true, "shareExpiresAt": "2026-12-09T07:00:00Z" }, "serverTime": "2026-12-09T05:00:00Z" }
```

Aturan:
1. `shareExpiresAt = serverNow + durationHours`. Client tidak mengirim waktu.
2. `accuracyM > 200` ditolak dengan `422 LOCATION_INACCURATE`.
3. Update lokasi hanya diterima saat shareloc aktif. Jika tidak: `409 SHARE_INACTIVE`.
4. Client memperbarui lokasi maksimal tiap 60 detik dan hanya bila berpindah lebih dari 25 meter.
5. Aplikasi web tidak melacak lokasi di latar belakang. UI memberi tahu pedagang bahwa posisi diperbarui selama halaman terbuka.
6. Peta melakukan polling tiap 20 detik.
7. `notifyFollowers` dipanggil setelah commit pada transisi tutup ke buka atau shareloc baru, dengan jeda minimal 30 menit per vendor.

### 3.4 Search dan Menu

| Method dan path | Akses | Body atau query |
|-----------------|-------|-----------------|
| `GET /api/search` | Publik, 60/menit/IP | `q` (2 sampai 50), `lat`, `lng`, `radiusM` (default 5000), `category?`, `mobility?`, `page`, `pageSize` |
| `GET /api/vendors/[id]` | Publik | `lat?`, `lng?`: profil, menu, jadwal, status efektif |
| `GET /api/menu-items` | VENDOR | Menu milik sendiri |
| `POST /api/menu-items` | VENDOR | `{ name, price, description?, imageUrl?, tags[] }` |
| `PATCH /api/menu-items/[id]` | VENDOR pemilik | Parsial |
| `PATCH /api/menu-items/[id]/availability` | VENDOR pemilik | `{ isAvailable }` |
| `DELETE /api/menu-items/[id]` | VENDOR pemilik | `204` |

```json
// GET /api/search?q=cilok&lat=-6.99&lng=110.42, 200
{
  "data": {
    "items": [{
      "vendor": { "id": "clv", "businessName": "Cilok Bu Sari", "category": "JAJANAN_RINGAN",
                  "mobility": "STATIONARY", "isOpen": true, "photoUrl": null,
                  "location": { "lat": -6.9932, "lng": 110.4203 }, "distanceM": 360, "shareExpiresAt": null },
      "matchedItems": [{ "id": "clm", "name": "Cilok Bumbu Kacang", "price": 8000, "isAvailable": true }],
      "score": 179.62
    }],
    "page": 1, "pageSize": 20, "total": 1
  },
  "serverTime": "2026-12-09T05:00:00Z"
}
```

#### Algoritma Peringkat

1. Normalisasi `q`: huruf kecil, trim, spasi tunggal. Pecah menjadi token.
2. Panggil `expireStaleShares(now)`.
3. Ambil kandidat dalam bounding box (maksimum 500, hanya vendor yang boleh tampil menurut bagian 0.3).
4. Hitung kecocokan setiap token, ambil nilai tertinggi per token:

| Jenis cocok | Nilai |
|-------------|-------|
| Nama menu sama persis dengan frasa | 1.00 |
| Tag sama persis | 0.85 |
| Nama menu mengandung token | 0.70 |
| Nama usaha mengandung token | 0.60 |

5. Semua token wajib cocok. Jika frasa sama persis dengan nama menu, `keyword = 1`. Selain itu `keyword = rata-rata nilai token`.
6. Jika kecocokan hanya berasal dari menu yang `isAvailable = false`, kalikan `keyword` dengan 0.5.
7. Jarak: `distance = max(0, 1 - distanceM / radiusM)`. Vendor di luar radius dibuang.
8. Skor: `score = (isOpen ? 100 : 0) + 50 * keyword + 40 * distance`.
9. Urutkan: `score` menurun, `distanceM` menaik, `id` menaik. Paginasi dilakukan setelah pengurutan.

Bobot status (100) lebih besar dari jumlah bobot lain (90), sehingga vendor buka selalu di atas vendor tutup. Logika berada di `features/search/server/ranking.ts` sebagai fungsi murni.

### 3.5 Community Threads

| Method dan path | Akses | Body atau query |
|-----------------|-------|-----------------|
| `GET /api/threads` | Publik | `lat`, `lng`, `radiusM` (default 5000), `page`, `pageSize` |
| `POST /api/threads` | VENDOR, 5/jam | `{ content (1-500), imageUrl?, locationNote? (maks 100), lat, lng }` |
| `DELETE /api/threads/[id]` | Pemilik | `204` |
| `PUT /api/threads/[id]/like` | Auth | Idempoten |
| `DELETE /api/threads/[id]/like` | Auth | Idempoten |
| `GET /api/threads/[id]/replies` | Publik | Paginasi |
| `POST /api/threads/[id]/replies` | Auth, 20/menit | `{ content (1-200) }` |

```json
// item feed
{ "id": "clt", "content": "Batagor baru matang", "imageUrl": null, "locationNote": "Depan taman",
  "createdAt": "2026-12-09T05:00:00Z", "distanceM": 420, "likeCount": 3, "replyCount": 1, "likedByMe": false,
  "vendor": { "id": "clv", "businessName": "Batagor Mang Ujang", "isOpen": true,
              "location": { "lat": -6.99, "lng": 110.42 } } }
```

Aturan:
1. Feed memuat thread 72 jam terakhir dalam radius, diurutkan jarak terdekat lalu terbaru.
2. Tombol "Arahkan ke Peta" memakai lokasi efektif vendor saat ini. Jika `location` bernilai `null`, tombol nonaktif.
3. Koordinat thread tidak dikirim ke client.

### 3.6 Favorit dan Notifikasi

| Method dan path | Akses | Keterangan |
|-----------------|-------|------------|
| `GET /api/favorites` | CUSTOMER | Daftar vendor favorit |
| `PUT /api/vendors/[id]/favorite` | CUSTOMER | Idempoten |
| `DELETE /api/vendors/[id]/favorite` | CUSTOMER | Idempoten |
| `GET /api/notifications` | Auth | Daftar dan `unreadCount` |
| `PATCH /api/notifications/[id]/read` | Pemilik | Tandai dibaca |
| `POST /api/notifications/read-all` | Auth | Tandai semua |

Notifikasi dibuat dengan `createMany`. Kegagalan notifikasi dicatat di server dan tidak membatalkan shareloc. Polling 30 detik, berhenti saat tab tersembunyi.

### 3.7 Upload Gambar

`POST /api/uploads` (Auth VENDOR, `multipart/form-data`, 10/menit)

Field: `file`, `purpose` (`PROFILE`, `MENU`, `THREAD`).

1. Tipe diperiksa lewat magic bytes: JPEG, PNG, WebP.
2. Maksimum 4 MB (batas body fungsi Vercel sekitar 4,5 MB). Client mengompres sebelum kirim.
3. Server memproses dengan `sharp`: rotasi sesuai orientasi, lebar maksimum 1280 px, WebP, EXIF dibuang.
4. Path: `{userId}/{purpose}/{uuid}.webp`.
5. Endpoint penerima `imageUrl` memverifikasi bucket dan prefiks `userId`.

```json
// 201
{ "data": { "url": "https://xyz.supabase.co/storage/v1/object/public/cicipin-public/u1/MENU/a.webp" } }
```

---

## 4. Panduan Desain UI Mobile-First

### 4.1 Token Warna

```css
/* src/app/globals.css */
@import "tailwindcss";

@theme {
  --color-navy: #0F2854;
  --color-brand: #1C4D8D;
  --color-sky: #4988C4;
  --color-ice: #BDE8F5;
  --color-white: #FFFFFF;
  --color-surface: #F8FAFC;
  --color-ink: #0F172A;
  --color-open: #15803D;
  --color-closed: #B91C1C;
}
```

| Token | Pemakaian |
|-------|-----------|
| `navy` | Header, judul, nav aktif |
| `brand` | Tombol utama (teks putih), tautan |
| `sky` | Ikon, border fokus, marker. Bukan untuk teks kecil di atas putih |
| `ice` | Latar chip filter terpilih, kartu sorotan |
| `surface` | Latar halaman |
| `ink` | Teks isi |
| `open`, `closed` | Status, selalu disertai teks "Buka", "Tutup", atau "Habis" |

### 4.2 Layout

| Lebar | Layout |
|-------|--------|
| 375 px (acuan) | Satu kolom, bottom bar tetap, detail dalam bottom sheet |
| `md:` | Konten dipusatkan, grid dua kolom |
| `lg:` | Sidebar kiri, daftar 400 px di tengah, peta mengisi sisa layar |

Bottom bar pembeli: Peta (`Map`), Cari (`Search`), Komunitas (`MessagesSquare`), Favorit (`Heart`), Notifikasi (`Bell`).
Bottom bar pedagang: Lapak (`Store`), Menu (`UtensilsCrossed`), Komunitas, Notifikasi.

Aturan: target sentuh minimal 44 x 44 px, `padding-bottom: env(safe-area-inset-bottom)` pada bottom bar, tinggi layar memakai `100dvh`.

### 4.3 Standar Animasi

```ts
// src/shared/motion/presets.ts
export const spring = { type: "spring", stiffness: 380, damping: 34 } as const;
export const easeOut = { duration: 0.2, ease: [0.22, 1, 0.36, 1] } as const;

export const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 8 },
};
```

| Interaksi | Implementasi |
|-----------|--------------|
| Perpindahan tab | `AnimatePresence`, fade 150 sampai 200 ms, indikator aktif dengan `layoutId` |
| Bottom sheet vendor | `translateY` dengan `spring`, drag ke bawah untuk menutup |
| Marker peta | `L.divIcon`, animasi pada elemen anak (jangan pada kontainer yang diposisikan Leaflet) |
| Filter pencarian | Fade hasil, `placeholderData` mempertahankan hasil lama |
| Feed komunitas | `fadeUp` dengan stagger 40 ms, maksimum 8 item pertama |
| Like | `scale` 1 ke 1.2 ke 1, optimistic update |

Setiap daftar memiliki state loading (skeleton berukuran sama), kosong, galat dengan tombol coba lagi, dan izin lokasi ditolak (pilih titik manual di peta).

### 4.4 Leaflet SSR-Safe

```tsx
// src/features/live-map/components/MapView.tsx
"use client";
import dynamic from "next/dynamic";

export const MapView = dynamic(() => import("./MapViewInner"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-ice" />,
});
```

Tile OpenStreetMap wajib menampilkan atribusi dan mengikuti kebijakan pemakaian tile.

---

## 5. Pengujian dan Urutan Implementasi

### 5.1 Unit Test (Vitest)

| ID | Kasus | Pemilik |
|----|-------|---------|
| U-GEO-01 | Titik sama menghasilkan 0 meter | Mervin |
| U-GEO-02 | Selisih 1 derajat lintang sekitar 111195 meter (toleransi 100) | Mervin |
| U-EXP-01 | `shareExpiresAt = now` dianggap tutup | Mervin |
| U-EXP-02 | STATIONARY buka tanpa `shareExpiresAt` dianggap buka | Mervin |
| U-RNK-01 | Vendor buka jauh di atas vendor tutup dekat | Irsyad |
| U-RNK-02 | Status sama dan kata kunci sama: jarak terdekat lebih dulu | Irsyad |
| U-RNK-03 | "es teh" tidak cocok bila hanya token "es" ditemukan | Irsyad |
| U-RNK-04 | Menu habis mendapat penalti 0.5 | Irsyad |
| U-NTF-01 | Jeda 30 menit mencegah notifikasi ganda | Adi |

### 5.2 Integration Test (PostgreSQL nyata)

| ID | Kasus | Pemilik |
|----|-------|---------|
| I-REG-01 | Registrasi VENDOR membuat `User` dan `Vendor` atomik | Mervin |
| I-EXP-01 | Vendor kedaluwarsa tidak ada di `/api/map/vendors` dan `/api/search` | Mervin, Irsyad |
| I-EXP-02 | `expireStaleShares` idempoten dan menghapus koordinat live | Mervin |
| I-SEC-01 | CUSTOMER tidak bisa mengaktifkan shareloc (`403`) | Mervin |
| I-MENU-01 | Vendor lain tidak bisa mengubah menu (`404`) | Irsyad |
| I-VAL-01 | Field tak dikenal ditolak (`422`) | Semua |
| I-THR-01 | Like dua kali tetap satu baris | Adi |
| I-THR-02 | Respons feed tidak memuat koordinat thread | Adi |
| I-NTF-01 | Hanya pengikut yang menerima notifikasi | Adi |

Waktu diuji dengan `now` yang disuntikkan, tanpa `sleep`.

### 5.3 End-to-End (Playwright)

Viewport 375 x 812, izin geolocation dan koordinat diatur di konteks browser.

- E2E-01: pedagang daftar `MOBILE`, tambah menu "Cilok", aktifkan shareloc 1 jam. Pembeli cari "cilok", menemukan pedagang, membuka detail.
- E2E-02: pembeli mengikuti vendor, vendor membuka shareloc, notifikasi muncul.
- E2E-03: shareloc dibuat kedaluwarsa lewat helper database uji, pedagang hilang dari peta.

### 5.4 Rencana Sprint (7 sampai 18 Desember 2026)

Batas submit: Jumat, 18 Desember 2026, 23.59 WIB. Target internal submit: 18 Desember, 15.00 WIB.

| Sprint | Tanggal | Tujuan | Syarat keluar |
|--------|---------|--------|---------------|
| 0 | 7 - 8 Des | Pendaftaran, konsep, desain, fondasi | Berkas terkirim, repo jalan, skema ter-merge, stub kontrak ada |
| 1 | 9 - 11 Des | Fitur inti per slice | Register, shareloc, menu, cari, posting jalan di preview |
| 2 | 12 - 14 Des | Fitur lengkap dan integrasi | E2E-01 lulus manual, semua fitur tersambung |
| 3 | 15 - 16 Des | Feature freeze, QA, deploy produksi | URL publik stabil, uji hijau |
| 4 | 17 - 18 Des | Video, README, audit tautan, submit | Tiga tautan terkirim |

#### Jadwal Harian

| Tanggal | Mervin | Irsyad | Adi |
|---------|--------|--------|-----|
| Sen 7 Des | Berkas pendaftaran, konsep, ERD | Berkas, konsep, daftar fitur | Berkas, konsep, sub-tema SDG |
| Sel 8 Des | Pastikan pendaftaran terkirim. Repo, Supabase, schema, migration, stub auth | Wireframe cari, detail, menu. Seed menu | Token warna, wireframe, shell navigasi |
| Rab 9 Des | Auth, register dua role, deploy kerangka ke Vercel | CRUD menu API dan UI | `shared/ui`, BottomSheet, preset motion |
| Kam 10 Des | Profil vendor, upload gambar | Toggle stok, `ranking.ts` dengan uji | API thread, form posting |
| Jum 11 Des | Shareloc, expiry, uji | `/api/search`, halaman cari | Feed, like, reply. Demo sprint 1 |
| Sab 12 Des | `/api/map/vendors`, MapView | Halaman detail vendor | Favorit API dan UI |
| Min 13 Des | Marker, bottom sheet peta, dashboard lapak | Filter, state kosong dan galat | Notifikasi, `notifyFollowers` |
| Sen 14 Des | Integrasi notifikasi dan shareloc, `pg_cron`, jadwal | Integrasi peta, favorit, detail | "Arahkan ke Peta", badge unread, layout `lg:`. Demo sprint 2 |
| Sel 15 Des | E2E-01, E2E-03, perbaikan bug. Feature freeze 21.00 | Uji integrasi, data dummy menu | E2E-02, data dummy thread, polish animasi |
| Rab 16 Des | Deploy produksi, env, uji HTTPS dan GPS di ponsel | Uji 375 dan 1280 px, aksesibilitas | Uji performa, susun skrip video, mulai rekam |
| Kam 17 Des | README setup dan arsitektur | Rekam alur pembeli, uji tautan | Voice-over, edit, unggah ke Drive |
| Jum 18 Des | Audit tautan dari perangkat lain, submit | Smoke test produksi | Cek izin Viewer video, arsip bukti submit |

#### Ritme Harian

1. Pagi (15 menit): kemarin, hari ini, hambatan.
2. Merge ke `main` minimal sekali per hari lewat PR kecil.
3. Malam: cek preview deploy bersama.

#### Urutan Pemangkasan Bila Terlambat

Pangkas berurutan: `VendorSchedule`, reply thread, update lokasi berkala, animasi stagger. Yang tidak boleh dipangkas: auth, shareloc dengan auto-expire, peta, pencarian, menu, posting thread, favorit dan notifikasi buka.

#### Dependensi Kritis

| Selesai paling lambat | Item | Menghambat |
|-----------------------|------|------------|
| 8 Des | Schema dan stub kontrak | Semua |
| 9 Des | Auth | Menu, thread |
| 11 Des | Shareloc dan `isEffectivelyOpen` | Search, notifikasi |
| 13 Des | MapView | Detail, tombol arahkan |

---

## 6. Keputusan Terbuka

1. Sub-tema SDG belum ditetapkan di dokumen ini. Kandidat: SDG 8 (Pekerjaan Layak dan Pertumbuhan Ekonomi).
2. Fitur nilai tambah (Gantt 4.1): radar notifikasi dan peringkat pencarian dipakai sebagai kandidat. Cocokkan dengan panduan lomba.
3. Moderasi konten dan verifikasi usaha kuliner di luar lingkup MVP.
