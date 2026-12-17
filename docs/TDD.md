# Cicipin: Technical Design Document (TDD)

Versi: 2.0
Stack: Next.js 15 (App Router), TypeScript strict, Tailwind CSS v4, shadcn/ui, Motion (`motion`), Anime.js (`animejs`), Prisma ORM, PostgreSQL (Supabase), Auth.js v5 (NextAuth), Leaflet, TanStack Query v5, Zod, Lucide React, Vitest, Playwright. Package manager: `npm`.

Dokumen ini adalah sumber kebenaran untuk skema database, kontrak API, aturan lokasi, algoritma, dan komponen desain. Jika kode berbeda dari dokumen ini, perbarui dokumen dengan persetujuan tim terlebih dahulu, lalu ubah kode. Kebutuhan produk ada di `PRD.md`.

---

## 0. Keputusan Desain Utama

| No | Keputusan | Alasan |
|----|-----------|--------|
| 1 | Mutasi lewat Route Handler (`src/app/api/**`), bukan Server Actions | Satu kontrak API, mudah diuji |
| 2 | Logika bisnis di `src/features/<fitur>/server/*`, route handler hanya parse, otorisasi, panggil service | Kepemilikan kode jelas, uji mudah |
| 3 | Uang `Int` Rupiah | Tanpa galat floating point |
| 4 | `shareExpiresAt` adalah sumber kebenaran status vendor `MOBILE` | Tidak bergantung pada cron |
| 5 | Koordinat tetap (`baseLat`, `baseLng`) terpisah dari koordinat live (`liveLat`, `liveLng`) | Koordinat live dapat dihapus tanpa merusak data warung |
| 6 | Jarak dihitung fungsi murni Haversine setelah prefilter bounding box | Mudah diuji, cukup untuk skala MVP, tanpa PostGIS |
| 7 | Koordinat presisi pembeli tidak disimpan. Request Jajan dan postingan disimpan sebagai indeks sel grid (`cellX`, `cellY`, langkah 0,0025 derajat, sekitar 275 meter) | Privasi pembeli, heatmap tetap bisa diagregasi |
| 8 | Perubahan status pre-order hanya lewat `transitionPreOrder()` dengan `updateMany` bersyarat `where status = from` | Mencegah race condition |
| 9 | Notifikasi dan pembaruan peta memakai polling (peta 20 detik, notifikasi 30 detik, detail pre-order 10 detik) | Tanpa infrastruktur WebSocket |
| 10 | Server state hanya di TanStack Query, tidak disalin ke `useState` | Satu sumber data |
| 11 | Animasi menggunakan `Motion` (`motion/react`), `Anime.js` (`animejs`), dan transisi CSS pada `transform` dan `opacity`, menghormati `prefers-reduced-motion` | Interaksi halus dan konsisten di 60fps |
| 12 | Upload dua langkah: `POST /api/uploads` mengembalikan URL, URL dikirim di body JSON | Validasi berkas terpusat |
| 13 | Impor antarfitur hanya dari `index.ts` (client) dan `server.ts` (server) | Tiga developer bekerja paralel tanpa konflik |

### 0.1 Rumus Jarak Haversine

```
a = sin^2(dLat / 2) + cos(lat1) * cos(lat2) * sin^2(dLng / 2)
d = 2 * R * asin(sqrt(a)),  R = 6371000 meter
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

export function boundingBox(c: LatLng, radiusM: number) {
  const dLat = (radiusM / R) * (180 / Math.PI);
  const dLng = dLat / Math.max(Math.cos(toRad(c.lat)), 0.01);
  return { minLat: c.lat - dLat, maxLat: c.lat + dLat, minLng: c.lng - dLng, maxLng: c.lng + dLng };
}

export const CELL_STEP = 0.0025;
export const toCell = (p: LatLng) => ({
  cellX: Math.floor(p.lng / CELL_STEP),
  cellY: Math.floor(p.lat / CELL_STEP),
});
export const cellCenter = (c: { cellX: number; cellY: number }): LatLng => ({
  lat: (c.cellY + 0.5) * CELL_STEP,
  lng: (c.cellX + 0.5) * CELL_STEP,
});
```

### 0.2 Strategi Auto-Expire Shareloc

| Lapis | Mekanisme | Peran |
|-------|-----------|-------|
| 1 | Filter query: `isOpen = true AND shareExpiresAt > now` | Penentu utama. Titik kedaluwarsa tidak pernah terkirim |
| 2 | Lazy expiry: `expireStaleShares(now)` dipanggil sebelum query peta dan pencarian | Merapikan `isOpen`, menghapus koordinat live |
| 3 | `pg_cron` Supabase tiap 5 menit (SQL di bagian 2.2) | Pembersihan saat sepi trafik |
| 4 | Client menyembunyikan marker bila `shareExpiresAt` lewat (dikoreksi `serverTime`) | Tampilan akurat di antara polling |

Vercel Cron paket Hobby hanya berjalan sekali per hari, sehingga pembersihan berkala memakai `pg_cron`. Endpoint `GET /api/cron/expire-shares` tersedia sebagai pemicu manual.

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

| Tipe | Kondisi | Peta dan pencarian | Detail |
|------|---------|--------------------|--------|
| `MOBILE` | Radar aktif | Tampil di koordinat live | Tampil dengan lokasi |
| `MOBILE` | Mati atau kedaluwarsa | Tidak tampil | Tampil tanpa lokasi |
| `STATIONARY` | `isOpen = true` | Tampil | Tampil |
| `STATIONARY` | `isOpen = false` | Tampil dengan status Tutup | Tampil |

---

## 1. Arsitektur Sistem

### 1.1 Diagram Komponen

```
Browser (React, Leaflet, TanStack Query)
   |  HTTPS JSON, multipart untuk upload
   v
Route Handlers (src/app/api/**) -> Zod -> requireUser / requireRole
   |
   v
src/features/<fitur>/server/*  -> Prisma -> PostgreSQL (Supabase) <- pg_cron
   |
   +-> Supabase Storage (gambar)

GitHub: dev-* -> dev -> (CI hijau, auto-merge) -> staging -> PR -> main
```

### 1.2 Pohon Direktori

Penanda: `[M]` Mervin, `[I]` Irsyad, `[A]` Adi, `[S]` Shared (wajib sinkronisasi).

```
cicipin/
|-- AGENTS.md                                    [S]
|-- PRD.md                                       [S]
|-- TDD.md                                       [S]
|-- CHANGELOG.md                                 [S] (protokol khusus, lihat AGENTS.md bagian 2)
|-- DEVOPS.md                                    [M]
|-- README.md                                    [S]
|-- package.json, package-lock.json              [S]
|-- next.config.ts, tsconfig.json, eslint.config.mjs  [S]
|-- vitest.config.ts, playwright.config.ts       [S]
|-- .env.example, .gitattributes                 [S]
|-- .github/workflows/ci-pipeline.yml            [M]
|-- prisma/                                      [S] (penjaga: Mervin)
|   |-- schema.prisma
|   |-- migrations/
|   `-- seed.ts
|-- public/
|   `-- leaflet/                                 [M] (ikon marker)
|-- src/
|   |-- app/
|   |   |-- layout.tsx                           [S]
|   |   |-- globals.css                          [S]
|   |   |-- (auth)/login, (auth)/register       [M]
|   |   |-- (main)/layout.tsx                    [S]
|   |   |-- (main)/page.tsx                      [M] (beranda peta)
|   |   |-- (main)/vendor/dashboard/             [M]
|   |   |-- (main)/vendor/menu/                  [I]
|   |   |-- (main)/vendor/pesanan/               [I]
|   |   |-- (main)/vendor/permintaan/            [A] (heatmap)
|   |   |-- (main)/cari/                         [I]
|   |   |-- (main)/umkm/[id]/                    [I]
|   |   |-- (main)/pesanan/                      [I] (pre-order pembeli)
|   |   |-- (main)/komunitas/                    [A]
|   |   |-- (main)/favorit/                      [A]
|   |   |-- (main)/notifikasi/                   [A]
|   |   `-- api/
|   |       |-- auth/, me/, uploads/, cron/      [M]
|   |       |-- vendors/me/, map/vendors/        [M]
|   |       |-- search/, menu-items/, preorders/ [I]
|   |       |-- vendors/[id]/route.ts            [I]
|   |       |-- vendors/[id]/reviews/            [A]
|   |       |-- vendors/[id]/favorite/           [A]
|   |       |-- map/pins/, map/demand/           [A]
|   |       `-- demand-pins/, crowd-pins/, threads/, reviews/, favorites/, notifications/  [A]
|   |-- features/
|   |   |-- auth/                                [M]
|   |   |-- vendor-profile/                      [M]
|   |   |-- live-map/                            [M]
|   |   |-- menu/                                [I]
|   |   |-- search/                              [I]
|   |   |-- vendor-detail/                       [I]
|   |   |-- preorder/                            [I]
|   |   |-- demand/                              [A]
|   |   |-- crowd-pins/                          [A]
|   |   |-- threads/                             [A]
|   |   |-- reviews/                             [A]
|   |   |-- favorites/                           [A]
|   |   `-- notifications/                       [A]
|   `-- shared/
|       |-- lib/       (prisma, auth, session, env, http, geo, vendor-status, storage, rate-limit)  [M]
|       |-- contracts/ (tipe dan skema lintas fitur)                                               [S]
|       |-- fonts/     (TokyoMatcha.woff2, index.ts)                                               [A]
|       |-- ui/        (CraftButton, CraftCard, CraftInput, Badge, BottomSheet, Skeleton, Toast, StockLabel, Logo) [A]
|       `-- shell/     (BottomNav, SideNav, PageTransition)                                        [A]
`-- tests/ (unit, integration, e2e; subfolder per fitur)
```

Isi setiap fitur:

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
2. Prisma hanya di `server/` dan `shared/lib`.
3. Komponen client memakai hooks dan `fetch` ke `/api`.
4. Impor lintas fitur hanya dari `index.ts` atau `server.ts`.
5. Leaflet hanya diimpor di berkas `*Inner.tsx` di `features/live-map/components`.

### 1.4 Kontrak Lintas Fitur (stub dibuat malam pertama oleh Mervin)

| Ekspor | Pemilik | Pemakai |
|--------|---------|---------|
| `requireUser()`, `requireRole(role)` | M | Semua |
| `MapView`, `useUserLocation()` | M | I, A |
| `notify(userIds, payload)` dan `notifyFollowers(vendorId, type)` | A | M, I |
| `FavoriteButton({ vendorId })`, `ReviewList({ vendorId })` | A | I |
| `getMenuByVendor(vendorId)` | I | A |
| `hasCompletedPreOrder(userId, vendorId)` | I | A |
| `CraftButton`, `CraftCard`, `Badge`, `BottomSheet`, `Skeleton`, `StockLabel`, `Logo` | A | M, I |
| `VendorSummary` (tipe) | S | Semua |

```ts
// src/shared/contracts/vendor.ts
export type StockStatus = "TERSEDIA" | "MENIPIS" | "HABIS";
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

### 1.5 Variabel Lingkungan (`.env.example`)

```
DATABASE_URL=
DIRECT_URL=
AUTH_SECRET=
AUTH_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_BUCKET=cicipin-public
CRON_SECRET=
DEMAND_MIN_USERS=2
```

`SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di server. Variabel diawali `NEXT_PUBLIC_` terlihat di browser.

### 1.6 Script `package.json`

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:unit": "vitest run tests/unit",
    "test:integration": "vitest run tests/integration",
    "test:e2e": "playwright test",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:seed": "tsx prisma/seed.ts",
    "postinstall": "prisma generate"
  }
}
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

enum StockStatus {
  TERSEDIA
  MENIPIS
  HABIS
}

enum PreOrderStatus {
  PENDING
  ACCEPTED
  DECLINED
  READY
  COMPLETED
  CANCELLED
  EXPIRED
}

enum NotificationType {
  VENDOR_OPENED
  VENDOR_SHARELOC
  THREAD_REPLY
  PREORDER_NEW
  PREORDER_STATUS
}

model User {
  id             String            @id @default(cuid())
  name           String
  email          String            @unique
  passwordHash   String
  role           Role
  createdAt      DateTime          @default(now())
  updatedAt      DateTime          @updatedAt
  vendor         Vendor?
  threads        CommunityThread[]
  likes          ThreadLike[]
  replies        ThreadReply[]
  favorites      FavoriteVendor[]
  notifications  Notification[]
  preOrders      PreOrder[]
  demandPins     DemandPin[]
  crowdPins      CrowdsourcedPin[]
  crowdPinVotes  CrowdsourcedPinVote[]
  reviews        VerifiedReview[]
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
  liveNote       String?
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
  preOrders      PreOrder[]
  crowdPins      CrowdsourcedPin[]
  reviews        VerifiedReview[]

  @@index([mobility, isOpen, shareExpiresAt])
  @@index([category])
}

model MenuItem {
  id          String         @id @default(cuid())
  vendorId    String
  vendor      Vendor         @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  name        String
  description String?
  price       Int
  imageUrl    String?
  tags        String[]       @default([])
  stockStatus StockStatus    @default(TERSEDIA)
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  preOrderItems PreOrderItem[]

  @@index([vendorId])
}

model VendorSchedule {
  id        String @id @default(cuid())
  vendorId  String
  vendor    Vendor @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  dayOfWeek Int
  openTime  String
  closeTime String

  @@unique([vendorId, dayOfWeek])
}

model PreOrder {
  id           String         @id @default(cuid())
  customerId   String
  vendorId     String
  customer     User           @relation(fields: [customerId], references: [id], onDelete: Restrict)
  vendor       Vendor         @relation(fields: [vendorId], references: [id], onDelete: Restrict)
  status       PreOrderStatus @default(PENDING)
  note         String?
  vendorNote   String?
  totalAmount  Int
  expiresAt    DateTime
  respondedAt  DateTime?
  completedAt  DateTime?
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
  items        PreOrderItem[]
  review       VerifiedReview?

  @@index([vendorId, status, createdAt])
  @@index([customerId, createdAt])
  @@index([status, expiresAt])
}

model PreOrderItem {
  id            String   @id @default(cuid())
  preOrderId    String
  menuItemId    String?
  preOrder      PreOrder @relation(fields: [preOrderId], references: [id], onDelete: Cascade)
  menuItem      MenuItem? @relation(fields: [menuItemId], references: [id], onDelete: SetNull)
  nameSnapshot  String
  priceSnapshot Int
  quantity      Int

  @@index([preOrderId])
}

model DemandPin {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  foodQuery String
  cellX     Int
  cellY     Int
  note      String?
  expiresAt DateTime
  createdAt DateTime @default(now())

  @@index([cellX, cellY, expiresAt])
  @@index([userId, expiresAt])
  @@index([foodQuery])
}

model CrowdsourcedPin {
  id        String                @id @default(cuid())
  reporterId String
  reporter  User                  @relation(fields: [reporterId], references: [id], onDelete: Cascade)
  vendorId  String?
  vendor    Vendor?               @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  label     String?
  note      String?
  lat       Float
  lng       Float
  expiresAt DateTime
  hiddenAt  DateTime?
  createdAt DateTime              @default(now())
  votes     CrowdsourcedPinVote[]

  @@index([expiresAt, hiddenAt])
  @@index([reporterId, createdAt])
  @@index([vendorId])
}

model CrowdsourcedPinVote {
  pinId     String
  userId    String
  pin       CrowdsourcedPin @relation(fields: [pinId], references: [id], onDelete: Cascade)
  user      User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  isPresent Boolean
  createdAt DateTime        @default(now())

  @@id([pinId, userId])
}

model CommunityThread {
  id        String        @id @default(cuid())
  authorId  String
  author    User          @relation(fields: [authorId], references: [id], onDelete: Cascade)
  vendorId  String?
  vendor    Vendor?       @relation(fields: [vendorId], references: [id], onDelete: SetNull)
  content   String
  imageUrl  String?
  cellX     Int
  cellY     Int
  createdAt DateTime      @default(now())
  likes     ThreadLike[]
  replies   ThreadReply[]

  @@index([createdAt])
  @@index([cellX, cellY])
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

model VerifiedReview {
  id         String   @id @default(cuid())
  vendorId   String
  userId     String
  preOrderId String   @unique
  vendor     Vendor   @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  preOrder   PreOrder @relation(fields: [preOrderId], references: [id], onDelete: Restrict)
  rating     Int
  content    String
  imageUrl   String?
  createdAt  DateTime @default(now())

  @@index([vendorId, createdAt])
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
  vendorId  String?
  user      User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  vendor    Vendor?          @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  type      NotificationType
  title     String
  body      String
  refId     String?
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

Dibuat dengan `npx prisma migrate dev --create-only`, lalu diisi:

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
ALTER TABLE "PreOrder" ADD CONSTRAINT preorder_total CHECK ("totalAmount" >= 0);
ALTER TABLE "PreOrderItem" ADD CONSTRAINT preorder_item_qty CHECK ("quantity" BETWEEN 1 AND 10 AND "priceSnapshot" >= 0);
ALTER TABLE "CommunityThread" ADD CONSTRAINT thread_len CHECK (char_length("content") BETWEEN 1 AND 500);
ALTER TABLE "ThreadReply" ADD CONSTRAINT reply_len CHECK (char_length("content") BETWEEN 1 AND 200);
ALTER TABLE "VerifiedReview"
  ADD CONSTRAINT review_rating CHECK ("rating" BETWEEN 1 AND 5),
  ADD CONSTRAINT review_len CHECK (char_length("content") BETWEEN 1 AND 300);
ALTER TABLE "CrowdsourcedPin"
  ADD CONSTRAINT crowd_range CHECK ("lat" BETWEEN -90 AND 90 AND "lng" BETWEEN -180 AND 180),
  ADD CONSTRAINT crowd_subject CHECK ("vendorId" IS NOT NULL OR "label" IS NOT NULL);

CREATE INDEX vendor_base_geo_idx ON "Vendor" ("baseLat", "baseLng") WHERE "mobility" = 'STATIONARY';
CREATE INDEX vendor_live_geo_idx ON "Vendor" ("liveLat", "liveLng") WHERE "mobility" = 'MOBILE' AND "isOpen";
CREATE INDEX menu_tags_gin_idx ON "MenuItem" USING GIN ("tags");

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX menu_name_trgm_idx ON "MenuItem" USING GIN ("name" gin_trgm_ops);
CREATE INDEX vendor_name_trgm_idx ON "Vendor" USING GIN ("businessName" gin_trgm_ops);
```

Penjadwalan `pg_cron`, dijalankan sekali di SQL Editor Supabase (bukan di migration). `pg_cron` memakai UTC:

```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule('expire-shares', '*/5 * * * *', $$
  UPDATE "Vendor"
  SET "isOpen" = false, "liveLat" = NULL, "liveLng" = NULL, "liveNote" = NULL, "shareExpiresAt" = NULL
  WHERE "mobility" = 'MOBILE' AND "shareExpiresAt" <= (now() AT TIME ZONE 'utc');
$$);

SELECT cron.schedule('expire-preorders', '*/5 * * * *', $$
  UPDATE "PreOrder" SET "status" = 'EXPIRED', "updatedAt" = (now() AT TIME ZONE 'utc')
  WHERE "status" = 'PENDING' AND "expiresAt" <= (now() AT TIME ZONE 'utc');
$$);

SELECT cron.schedule('purge-demand', '0 * * * *', $$
  DELETE FROM "DemandPin" WHERE "expiresAt" < (now() AT TIME ZONE 'utc') - interval '1 day';
$$);
```

### 2.3 Catatan Skema

1. Tag dinormalisasi saat tulis: huruf kecil, trim, unik, maksimum 10 tag, 30 karakter per tag.
2. `Vendor.isOpen` di database dapat basi. Respons API selalu memakai `isEffectivelyOpen()`.
3. `PreOrder` dan `PreOrderItem` tidak dihapus (`onDelete: Restrict` pada relasi pengguna dan vendor). `PreOrderItem` menyimpan nama dan harga saat pesan.
4. `DemandPin` dan `CommunityThread` tidak menyimpan koordinat presisi, hanya sel grid.
5. Penolakan `Restrict` berarti penghapusan akun dengan pre-order tidak didukung pada MVP.

---

## 3. Spesifikasi Kontrak API

### 3.1 Konvensi

- Base path `/api`. JSON UTF-8. Waktu ISO 8601 UTC.
- Sukses: `{ "data": ..., "serverTime": "..." }`. Gagal: `{ "error": { "code": "...", "message": "Teks untuk pengguna", "details": {} } }`.
- Kode: `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`.
- Daftar: `page` (mulai 1), `pageSize` (default 20, maksimum 50). Respons: `{ items, page, pageSize, total }`.
- Sesi: cookie Auth.js (httpOnly, secure, sameSite=lax). Mutasi memeriksa header `Origin`.
- Resource milik orang lain mengembalikan `404`.
- Body mutasi divalidasi dengan Zod `.strict()`.
- Koordinat: `lat` -90 sampai 90, `lng` -180 sampai 180, angka hingga.

### 3.2 Auth dan Profil (Pemilik M)

| Method dan path | Akses | Keterangan |
|-----------------|-------|------------|
| `POST /api/auth/register` | Publik, 5/menit/IP | Buat akun, dan `Vendor` bila role `VENDOR` |
| `POST /api/auth/callback/credentials` | Publik, 10/menit | Disediakan Auth.js |
| `GET /api/me` | Auth | Profil, `vendorId`, dan ringkasan usaha |
| `PATCH /api/me` | Auth | `{ name }` untuk ubah nama profil |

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
{ "data": { "id": "clx", "role": "VENDOR", "vendorId": "clv" }, "serverTime": "2026-12-17T03:00:00Z" }
```

Aturan: `vendor` wajib untuk `VENDOR` dan ditolak untuk `CUSTOMER`. `baseLocation` wajib untuk `STATIONARY` dan ditolak untuk `MOBILE`. `User` dan `Vendor` dibuat dalam satu `$transaction`. Email ganda `409 EMAIL_TAKEN`. Password minimal 8 karakter, bcrypt cost 12. Kategori dibatasi enum (hanya kuliner).

### 3.3 Vendor, Live Radar, dan Peta (Pemilik M)

| Method dan path | Akses | Body atau query |
|-----------------|-------|-----------------|
| `GET /api/vendors/me` | VENDOR | - |
| `PATCH /api/vendors/me` | VENDOR | `businessName?`, `description?`, `category?`, `photoUrl?`, `addressNote?`, `baseLocation?` (STATIONARY) |
| `PUT /api/vendors/me/schedule` | VENDOR | `{ days: [{ dayOfWeek, openTime, closeTime }] }` |
| `POST /api/vendors/me/share` | VENDOR MOBILE | `{ lat, lng, durationHours (1, 2, atau 4), accuracyM?, note? }` |
| `PATCH /api/vendors/me/share/location` | VENDOR MOBILE | `{ lat, lng, accuracyM?, note? }` (Check-in, tidak memperpanjang durasi) |
| `DELETE /api/vendors/me/share` | VENDOR MOBILE | Matikan, hapus koordinat live |
| `PATCH /api/vendors/me/status` | VENDOR STATIONARY | `{ isOpen }` |
| `GET /api/map/vendors` | Publik | `lat`, `lng`, `radiusM` (100 sampai 10000), `category?`, `openOnly?`, maksimum 100 titik |
| `GET /api/cron/expire-shares` | `Authorization: Bearer CRON_SECRET` | Pemicu manual |

```json
// POST /api/vendors/me/share, 200
{ "data": { "isOpen": true, "shareExpiresAt": "2026-12-17T07:00:00Z" }, "serverTime": "2026-12-17T05:00:00Z" }
```

Aturan:
1. `shareExpiresAt = serverNow + durationHours`. Client tidak mengirim waktu.
2. `accuracyM > 200` ditolak `422 LOCATION_INACCURATE`.
3. Check-in hanya saat radar aktif, jika tidak `409 SHARE_INACTIVE`.
4. Client memperbarui lokasi maksimum tiap 60 detik dan hanya bila berpindah lebih dari 25 meter.
5. Aplikasi web tidak melacak lokasi di latar belakang. UI memberi tahu bahwa posisi diperbarui selama halaman terbuka.
6. `notifyFollowers` dipanggil setelah commit pada transisi tutup ke buka atau radar baru, jeda minimal 30 menit per vendor (`lastNotifiedAt`).

### 3.4 Search, Menu, dan Stok (Pemilik I)

| Method dan path | Akses | Body atau query |
|-----------------|-------|-----------------|
| `GET /api/search` | Publik, 60/menit/IP | `q` (2 sampai 50), `lat`, `lng`, `radiusM` (default 5000), `category?`, `mobility?`, `page`, `pageSize` |
| `GET /api/vendors/[id]` | Publik | `lat?`, `lng?`: profil, menu, jadwal, status efektif, rata-rata rating |
| `GET /api/menu-items` | VENDOR | Menu milik sendiri |
| `POST /api/menu-items` | VENDOR | `{ name, price, description?, imageUrl?, tags[], stockStatus? }` |
| `PATCH /api/menu-items/[id]` | VENDOR pemilik | Parsial |
| `PATCH /api/menu-items/[id]/stock` | VENDOR pemilik | `{ stockStatus: "TERSEDIA" | "MENIPIS" | "HABIS" }` |
| `DELETE /api/menu-items/[id]` | VENDOR pemilik | `204` |

```json
// GET /api/search?q=cilok&lat=-6.99&lng=110.42, 200
{
  "data": {
    "items": [{
      "vendor": { "id": "clv", "businessName": "Cilok Bu Sari", "category": "JAJANAN_RINGAN",
                  "mobility": "STATIONARY", "isOpen": true, "photoUrl": null,
                  "location": { "lat": -6.9932, "lng": 110.4203 }, "distanceM": 360, "shareExpiresAt": null },
      "matchedItems": [{ "id": "clm", "name": "Cilok Bumbu Kacang", "price": 8000, "stockStatus": "TERSEDIA" }],
      "score": 179.62
    }],
    "page": 1, "pageSize": 20, "total": 1
  },
  "serverTime": "2026-12-17T05:00:00Z"
}
```

#### Algoritma Peringkat

1. Normalisasi `q`: huruf kecil, trim, spasi tunggal. Pecah menjadi token.
2. Panggil `expireStaleShares(now)`.
3. Ambil kandidat (maksimum 500) dalam bounding box: `MOBILE` hanya bila `isOpen = true AND shareExpiresAt > now` (koordinat live), `STATIONARY` (koordinat tetap). Filter teks: `businessName contains` (insensitive), `menuItems some name contains`, atau `tags hasSome tokens`.
4. Nilai kecocokan setiap token, ambil yang tertinggi per token:

| Jenis cocok | Nilai |
|-------------|-------|
| Nama menu sama persis dengan frasa | 1,00 |
| Tag sama persis | 0,85 |
| Nama menu mengandung token | 0,70 |
| Nama usaha mengandung token | 0,60 |

5. Semua token wajib cocok. Jika frasa sama persis dengan nama menu, `keyword = 1`. Selain itu `keyword = rata-rata nilai token`.
6. Faktor stok dari menu yang cocok terbaik: `TERSEDIA` 1,0, `MENIPIS` 0,9, `HABIS` 0,5. `keyword` dikali faktor. Kecocokan dari nama usaha tidak terkena faktor.
7. `distance = max(0, 1 - distanceM / radiusM)`. Vendor di luar radius dibuang.
8. `score = (isOpen ? 100 : 0) + 50 * keyword + 40 * distance`.
9. Urutkan: `score` menurun, `distanceM` menaik, `id` menaik. Paginasi setelah pengurutan.

Bobot status (100) lebih besar dari jumlah bobot lain (90), sehingga vendor buka selalu di atas vendor tutup. Logika ada di `features/search/server/ranking.ts` sebagai fungsi murni.

### 3.5 Pre-Order (Pemilik I)

| Method dan path | Akses | Body atau query |
|-----------------|-------|-----------------|
| `POST /api/preorders` | CUSTOMER, 10/jam | `{ vendorId, items: [{ menuItemId, quantity }], note? }` |
| `GET /api/preorders` | Auth | `status?`, paginasi. CUSTOMER melihat miliknya, VENDOR melihat pesanan ke usahanya |
| `GET /api/preorders/[id]` | Pemilik atau vendor terkait | Detail dan riwayat |
| `PATCH /api/preorders/[id]/status` | Sesuai tabel transisi | `{ status, vendorNote? }` |

```json
// POST /api/preorders
{ "vendorId": "clv", "items": [{ "menuItemId": "clm", "quantity": 2 }], "note": "Sambal dipisah" }
// 201
{ "data": { "id": "clp", "status": "PENDING", "totalAmount": 16000,
            "expiresAt": "2026-12-17T05:30:00Z",
            "items": [{ "nameSnapshot": "Cilok Bumbu Kacang", "priceSnapshot": 8000, "quantity": 2 }] },
  "serverTime": "2026-12-17T05:00:00Z" }
```

Aturan pembuatan:
1. Semua `menuItemId` milik `vendorId`. Menu `HABIS` ditolak `409 ITEM_SOLD_OUT`.
2. Maksimum 10 baris item, `quantity` 1 sampai 10.
3. `totalAmount = jumlah(priceSnapshot * quantity)` dihitung server dalam satu `$transaction` bersama pembuatan `PreOrder` dan `PreOrderItem`.
4. `expiresAt = now + 30 menit`. Maksimum 2 pre-order `PENDING` per pembeli per vendor (`409 TOO_MANY_PENDING`).
5. Vendor `MOBILE` yang tidak aktif tidak dapat menerima pre-order (`409 VENDOR_NOT_AVAILABLE`).
6. `notify` ke vendor (`PREORDER_NEW`) setelah commit.
7. Pre-order tidak melibatkan pembayaran online.

Tabel transisi:

| Dari | Ke | Pelaku |
|------|----|--------|
| `PENDING` | `ACCEPTED` | VENDOR pemilik |
| `PENDING` | `DECLINED` | VENDOR pemilik |
| `PENDING` | `CANCELLED` | CUSTOMER pemilik |
| `PENDING` | `EXPIRED` | Sistem (lazy dan cron) |
| `ACCEPTED` | `READY` | VENDOR pemilik |
| `ACCEPTED` | `CANCELLED` | CUSTOMER atau VENDOR pemilik |
| `READY` | `COMPLETED` | VENDOR pemilik |
| `READY` | `CANCELLED` | VENDOR pemilik |

```ts
// src/features/preorder/server/state-machine.ts
export async function transitionPreOrder(
  tx: Prisma.TransactionClient,
  args: { id: string; from: PreOrderStatus; to: PreOrderStatus; actorId: string; role: Role; now: Date },
) {
  assertAllowed(args.from, args.to, args.role);
  const r = await tx.preOrder.updateMany({
    where: { id: args.id, status: args.from, ...ownershipWhere(args) },
    data: { status: args.to, respondedAt: args.now },
  });
  if (r.count !== 1) throw new AppError(409, "ORDER_STATE_CONFLICT");
}
```

Lazy expiry: setiap `GET /api/preorders*` dan `PATCH status` menjalankan `expirePendingPreOrders(now)` yang idempoten.

### 3.6 Demand Heatmap dan Request Jajan (Pemilik A)

| Method dan path | Akses | Body atau query |
|-----------------|-------|-----------------|
| `POST /api/demand-pins` | CUSTOMER, 10/jam | `{ foodQuery (2 sampai 30), lat, lng, note? (maks 100) }` |
| `GET /api/demand-pins/mine` | CUSTOMER | Request aktif milik sendiri |
| `DELETE /api/demand-pins/[id]` | CUSTOMER pemilik | `204` |
| `GET /api/map/demand` | VENDOR | `lat`, `lng`, `radiusM` (maks 5000), `q?` |

```json
// GET /api/map/demand?lat=-6.99&lng=110.42&radiusM=3000&q=batagor
{ "data": { "cells": [
    { "center": { "lat": -6.99125, "lng": 110.42125 }, "count": 7, "users": 5, "topQueries": ["batagor", "siomay"] }
  ], "minUsers": 2 }, "serverTime": "2026-12-17T05:00:00Z" }
```

Aturan:
1. Server menghitung `cellX`, `cellY` dari `lat` dan `lng` lalu membuang koordinat presisi. Koordinat tidak di-log.
2. `foodQuery` dinormalisasi huruf kecil. `expiresAt = now + 3 jam`. Maksimum 3 request aktif per pembeli (`409 TOO_MANY_DEMAND_PINS`).
3. Agregasi (SQL mentah dengan parameter terikat):

```sql
SELECT "cellX", "cellY", COUNT(*)::int AS count, COUNT(DISTINCT "userId")::int AS users
FROM "DemandPin"
WHERE "expiresAt" > $1 AND "cellX" BETWEEN $2 AND $3 AND "cellY" BETWEEN $4 AND $5
  AND ($6::text IS NULL OR "foodQuery" LIKE '%' || $6 || '%')
GROUP BY "cellX", "cellY"
HAVING COUNT(DISTINCT "userId") >= $7
ORDER BY count DESC
LIMIT 150;
```

4. `userId` dan koordinat request individual tidak pernah dikembalikan.
5. Peta menampilkan sel sebagai `Circle` Leaflet berwarna `pink`, opasitas `0,25 + 0,55 * (count / maxCount)`. Tidak memakai plugin heatmap tambahan.

### 3.7 Crowdsourced Pin (Pemilik A)

| Method dan path | Akses | Body atau query |
|-----------------|-------|-----------------|
| `POST /api/crowd-pins` | CUSTOMER, 5/jam | `{ vendorId?, label? (maks 60), lat, lng, note? (maks 100) }`. Salah satu dari `vendorId` atau `label` wajib |
| `PUT /api/crowd-pins/[id]/vote` | Auth, 30/jam | `{ isPresent }`. Satu suara per pengguna, dapat diubah |
| `GET /api/map/pins` | Publik | `lat`, `lng`, `radiusM`. Pin aktif, tidak tersembunyi |

Aturan:
1. `expiresAt = now + 45 menit`.
2. Pin `hiddenAt` terisi bila ada 3 suara `isPresent = false`.
3. Pin berpaut `vendorId` tidak dikembalikan bila vendor tersebut `isEffectivelyOpen` dengan koordinat live.
4. Pelapor tidak boleh memberi suara pada pinnya sendiri.
5. Respons memuat `presentVotes`, `absentVotes`, dan penanda `verified: false`. `reporterId` tidak dikembalikan.

### 3.8 Forum Komunitas dan Ulasan (Pemilik A)

| Method dan path | Akses | Body atau query |
|-----------------|-------|-----------------|
| `GET /api/threads` | Publik | `lat`, `lng`, `radiusM` (default 5000), `page`, `pageSize` |
| `POST /api/threads` | Auth, 5/jam | `{ content (1 sampai 500), imageUrl?, vendorId?, lat, lng }` |
| `DELETE /api/threads/[id]` | Pemilik | `204` |
| `PUT /api/threads/[id]/like`, `DELETE` | Auth | Idempoten |
| `GET /api/threads/[id]/replies` | Publik | Paginasi |
| `POST /api/threads/[id]/replies` | Auth, 20/menit | `{ content (1 sampai 200) }` |
| `POST /api/reviews` | CUSTOMER, 10/jam | `{ preOrderId, rating (1 sampai 5), content (1 sampai 300), imageUrl? }` |
| `GET /api/vendors/[id]/reviews` | Publik | Paginasi, rata-rata rating |

Aturan thread: feed memuat 72 jam terakhir dalam radius, urut jarak terdekat dari pusat sel lalu terbaru. `vendorId` hanya boleh vendor milik pengguna (bila VENDOR) atau vendor mana pun (bila CUSTOMER, sebagai tautan). Tombol arahkan memakai lokasi efektif vendor saat ini dan nonaktif bila `location` bernilai `null`.

Aturan ulasan:
1. `PreOrder.customerId` harus pengguna yang sama dan `status = COMPLETED` (`403` bila tidak, `404` bila pre-order bukan miliknya).
2. Satu ulasan per `preOrderId` (`409 REVIEW_EXISTS`).
3. `vendorId` diambil dari pre-order, bukan dari body.
4. Respons memuat `verified: true` untuk setiap ulasan.

### 3.9 Favorit dan Notifikasi (Pemilik A)

| Method dan path | Akses | Keterangan |
|-----------------|-------|------------|
| `GET /api/favorites` | CUSTOMER | Daftar vendor favorit |
| `PUT /api/vendors/[id]/favorite`, `DELETE` | CUSTOMER | Idempoten |
| `GET /api/notifications` | Auth | Daftar dan `unreadCount` |
| `PATCH /api/notifications/[id]/read` | Pemilik | Tandai dibaca |
| `POST /api/notifications/read-all` | Auth | Tandai semua |

Notifikasi dibuat dengan `createMany` setelah transaksi utama commit. Kegagalan notifikasi dicatat di server dan tidak membatalkan operasi utama. Polling 30 detik, berhenti saat tab tersembunyi.

### 3.10 Upload Gambar (Pemilik M)

`POST /api/uploads` (Auth, `multipart/form-data`, 10/menit). Field: `file`, `purpose` (`PROFILE`, `MENU`, `THREAD`, `REVIEW`).

1. Tipe diperiksa lewat magic bytes: JPEG, PNG, WebP.
2. Maksimum 4 MB (batas body fungsi serverless sekitar 4,5 MB). Client mengompres sebelum kirim.
3. `sharp`: rotasi sesuai orientasi, lebar maksimum 1280 px, WebP, EXIF (termasuk GPS) dibuang.
4. Path: `{userId}/{purpose}/{uuid}.webp`. Nama asli dibuang.
5. Endpoint penerima `imageUrl` memverifikasi bucket dan prefiks `userId`.

### 3.11 Keamanan Koordinat

1. Koordinat presisi pembeli tidak disimpan (hanya sel grid pada `DemandPin` dan `CommunityThread`).
2. Koordinat live vendor hanya terbit selama radar aktif, dihapus saat dimatikan atau kedaluwarsa. Tidak ada riwayat lokasi.
3. `CrowdsourcedPin.lat` dan `lng` adalah posisi pedagang yang dilaporkan, bukan posisi pelapor.
4. `userId` pelapor, pembuat request, dan pemberi suara tidak dikirim ke client.
5. Semua koordinat dari client divalidasi rentang dan tipe, serta tidak dipercaya untuk menentukan kepemilikan atau status.

---

## 4. Konfigurasi Tailwind v4 dan Standar Komponen Art Craft

### 4.1 `src/app/globals.css`

```css
@import "tailwindcss";

@theme {
  --color-cyan: #9EF7FF;
  --color-lemon: #FFFFAF;
  --color-tangerine: #FFAE4C;
  --color-mint: #D6FFE5;
  --color-pink: #FF9FD2;
  --color-ink: #0F172A;
  --color-white: #FFFFFF;
  --color-base: #F8FAFC;
  --color-muted: #64748B;
  --color-danger: #B91C1C;

  --shadow-craft: 3px 3px 0 0 #0F172A;
  --shadow-craft-sm: 1px 1px 0 0 #0F172A;
  --radius-card: 0.75rem;
  --radius-control: 0.5rem;
}

@theme inline {
  --font-sans: var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-logo: var(--font-tokyo-matcha), var(--font-jakarta), sans-serif;
}

@layer base {
  html { background: var(--color-base); color: var(--color-ink); font-family: var(--font-sans); }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
  }
}
```

### 4.2 Font (`src/shared/fonts/index.ts`, pemilik A)

```ts
import { Plus_Jakarta_Sans } from "next/font/google";
import localFont from "next/font/local";

export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const tokyoMatcha = localFont({
  src: "./TokyoMatcha.woff2",
  variable: "--font-tokyo-matcha",
  display: "swap",
});
```

`layout.tsx` memasang `className={`${jakarta.variable} ${tokyoMatcha.variable}`}` pada `<html>`. Berkas `TokyoMatcha.woff2` disediakan Adi dan lisensinya diperiksa sebelum dipakai. Komponen `Logo` merender teks "cicipin" dengan `font-logo`, dan tidak ada komponen lain yang memakai `font-logo`.

### 4.3 Komponen Dasar

| Komponen | Spesifikasi |
|----------|-------------|
| `CraftCard` | `bg-white border-2 border-ink rounded-card shadow-craft p-4`. Varian `highlight` memakai `bg-lemon` |
| `CraftButton` | `border-2 border-ink rounded-control font-semibold min-h-11 px-4`. Varian `primary` `bg-tangerine`, `secondary` `bg-white`, `accent` `bg-cyan`. Tekan: `active:translate-x-0.5 active:translate-y-0.5 active:shadow-craft-sm`. Transisi hanya `transform`. State `disabled`, `loading`, `focus-visible:outline-2 outline-ink outline-offset-2` |
| `CraftInput` | `border-2 border-ink rounded-control bg-white min-h-11`, label terhubung, pesan galat teks `danger` |
| `Badge` | `rounded-md border-2 border-ink px-2 py-0.5 text-xs font-semibold` dengan latar token |
| `StockLabel` | `TERSEDIA` `bg-mint`, `MENIPIS` `bg-lemon`, `HABIS` `bg-white text-danger border-danger`, selalu dengan teks |
| `BottomSheet` | Panel dengan `translateY` 200 ms ease-out, backdrop `opacity`, fokus terjebak, tutup lewat Escape dan geser ke bawah |
| `Skeleton` | `bg-ink/10 animate-pulse rounded-card`, ukuran sama dengan konten |
| `BottomNav` | Tetap di bawah, `padding-bottom: env(safe-area-inset-bottom)`, item aktif `bg-cyan` |

Nilai arbitrer Tailwind tidak dipakai. Semua ukuran memakai skala atau token di `@theme`.

### 4.4 Layout Responsif

| Lebar | Layout |
|-------|--------|
| 375 px | Satu kolom, bottom bar, detail dalam bottom sheet |
| `md:` | Konten dipusatkan, grid dua kolom |
| `lg:` | Sidebar kiri, daftar 400 px, peta mengisi sisa layar |

Bottom bar pembeli: Peta (`Map`), Cari (`Search`), Komunitas (`MessagesSquare`), Pesanan (`ShoppingBag`), Notifikasi (`Bell`). Bottom bar pedagang: Lapak (`Store`), Menu (`UtensilsCrossed`), Pesanan (`ShoppingBag`), Permintaan (`Flame`), Notifikasi (`Bell`). Favorit diakses dari profil pembeli.

### 4.5 Animasi

| Interaksi | Implementasi |
|-----------|--------------|
| Perpindahan tab & panel | `Motion` (`motion/react`), fade `opacity` 150 ms |
| Bottom sheet & panel kiri | `Motion` `translateY` / `translateX`, 200 ms ease-out |
| Marker peta & cincin radar | `L.divIcon` dengan `Anime.js` / CSS keyframe pada elemen anak (`transform: scale` dan `opacity`) |
| Filter pencarian | Hasil lama dipertahankan (`placeholderData`), `Motion` fade hasil baru |
| Like, favorit, dan tombol aksi | `Motion` `whileTap` / `scale` 1 ke 1,15 ke 1, 150 ms |

### 4.6 Leaflet SSR-Safe

```tsx
// src/features/live-map/components/MapView.tsx
"use client";
import dynamic from "next/dynamic";

export const MapView = dynamic(() => import("./MapViewInner"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-cyan" />,
});
```

Marker memakai `L.divIcon` dengan HTML statis dan kelas CSS. Teks pengguna tidak disisipkan ke HTML ikon. Tile OpenStreetMap wajib menampilkan atribusi.

---

## 5. Pengujian

### 5.1 Unit Test (Vitest)

| ID | Kasus | Pemilik |
|----|-------|---------|
| U-GEO-01 | Titik sama menghasilkan 0 meter | M |
| U-GEO-02 | 1 derajat lintang sekitar 111195 meter (toleransi 100) | M |
| U-GEO-03 | `toCell` dan `cellCenter` konsisten, pusat sel dalam 200 meter dari titik asal | A |
| U-EXP-01 | `shareExpiresAt = now` dianggap tutup | M |
| U-EXP-02 | STATIONARY buka tanpa `shareExpiresAt` dianggap buka | M |
| U-RNK-01 | Vendor buka jauh di atas vendor tutup dekat | I |
| U-RNK-02 | Status dan kata kunci sama: jarak terdekat lebih dulu | I |
| U-RNK-03 | "es teh" tidak cocok bila hanya token "es" ditemukan | I |
| U-RNK-04 | Faktor stok: `HABIS` lebih rendah dari `TERSEDIA` | I |
| U-PO-01 | Tabel transisi menolak `COMPLETED` ke `PENDING` | I |
| U-PO-02 | Total pre-order dihitung dari snapshot harga | I |
| U-NTF-01 | Jeda 30 menit mencegah notifikasi ganda | A |

### 5.2 Integration Test (PostgreSQL nyata)

| ID | Kasus | Pemilik |
|----|-------|---------|
| I-REG-01 | Registrasi VENDOR membuat `User` dan `Vendor` atomik | M |
| I-EXP-01 | Vendor kedaluwarsa tidak ada di `/api/map/vendors` dan `/api/search` | M, I |
| I-EXP-02 | `expireStaleShares` idempoten dan menghapus koordinat live | M |
| I-SEC-01 | CUSTOMER tidak dapat mengaktifkan radar (`403`) | M |
| I-MENU-01 | Vendor lain tidak dapat mengubah menu (`404`) | I |
| I-PO-01 | Menu `HABIS` ditolak `409 ITEM_SOLD_OUT` | I |
| I-PO-02 | Dua `ACCEPTED` bersamaan: satu berhasil, satu `409` | I |
| I-PO-03 | `PENDING` lewat `expiresAt` menjadi `EXPIRED` saat dibaca | I |
| I-DEM-01 | Sel dengan kurang dari `DEMAND_MIN_USERS` pengguna tidak muncul | A |
| I-DEM-02 | Respons demand tidak memuat `userId` atau koordinat presisi | A |
| I-CRW-01 | Pin tersembunyi setelah 3 suara "Sudah pergi" | A |
| I-CRW-02 | Pin vendor yang radarnya aktif tidak dikembalikan | A |
| I-THR-01 | Like dua kali tetap satu baris | A |
| I-REV-01 | Ulasan ditolak bila pre-order bukan `COMPLETED` atau bukan milik pengguna | A |
| I-NTF-01 | Hanya pengikut yang menerima notifikasi buka | A |
| I-VAL-01 | Field tak dikenal ditolak `422` pada semua endpoint mutasi | Semua |

Waktu diuji dengan `now` yang disuntikkan, tanpa `sleep`.

### 5.3 End-to-End (Playwright, viewport 375 x 812, izin geolocation diatur)

- E2E-01: vendor daftar `MOBILE`, tambah menu "Cilok", aktifkan radar 1 jam. Pembeli mencari "cilok", menemukan vendor, membuka detail.
- E2E-02: pembeli membuat pre-order, vendor menerima, menandai siap dan selesai, pembeli menulis ulasan terverifikasi.
- E2E-03: radar dibuat kedaluwarsa lewat helper database uji, vendor hilang dari peta.
- E2E-04: dua pembeli mengirim Request Jajan di sel sama, vendor melihat heatmap.

### 5.4 Kriteria Lulus

Semua ID P0 yang relevan hijau, `npm run lint`, `npx tsc --noEmit`, dan `npm run build` bersih di CI, serta E2E-01 lulus di URL staging.

---

## 6. Jadwal Eksekusi Cepat (Sprint 1 Hari)

Batas submit kompetisi: Jumat, 18 Desember 2026, 23.59 WIB. Hari kerja utama: Kamis, 17 Desember 2026. Malam sebelumnya (16 Desember) hanya fondasi, agar tidak ada developer yang menunggu pada pagi hari. 18 Desember dipakai untuk video, README, audit tautan, dan submit (target submit sebelum 15.00 WIB).

### 6.1 Malam Rabu, 16 Desember (fondasi, 19.00 sampai 23.00 WIB)

| Pemilik | Tugas | Keluaran |
|---------|-------|----------|
| Mervin | Repo GitHub, branch `main`, `staging`, `dev`, `.github/workflows/ci-pipeline.yml`, branch protection, Supabase project, `package.json`, `schema.prisma`, migration awal, `.env.example`, stub kontrak, `.gitattributes`. Deploy kerangka ke hosting | Semua bisa `git pull origin staging` dan `npm ci` |
| Adi | `globals.css` token, font, `shared/ui` dasar (`CraftButton`, `CraftCard`, `Badge`, `StockLabel`, `Logo`, `BottomSheet`, `Skeleton`), `shell/BottomNav` | Komponen tersedia di `staging` |
| Irsyad | Seed menu realistis, `ranking.ts` dan `U-RNK-*` (fungsi murni, tanpa database) | Uji unit hijau |

### 6.2 Kamis, 17 Desember (hari sprint)

| Jam (WIB) | Mervin | Irsyad | Adi |
|-----------|--------|--------|-----|
| 08.00 sampai 08.15 | Stand-up, `git pull origin staging`, baca `CHANGELOG.md` | sama | sama |
| 08.15 sampai 11.30 | Auth, register dua role, profil vendor, upload gambar | CRUD menu, status stok 3 tingkat, `/api/search` | `/api/threads`, UI feed, like dan balasan |
| 11.30 sampai 12.30 | Radar: share, check-in, matikan, expiry, `U-EXP`, `I-EXP` | Halaman cari dan filter | Request Jajan: `/api/demand-pins`, form |
| 12.30 sampai 13.00 | Istirahat dan merge ke `dev` | Istirahat dan merge | Istirahat dan merge |
| 13.00 sampai 16.00 | `/api/map/vendors`, `MapView`, marker, bottom sheet peta | Detail UMKM, pre-order API dan state machine, `U-PO`, `I-PO` | Heatmap vendor, Crowdsourced Pin (`/api/crowd-pins`, `/api/map/pins`) |
| 16.00 sampai 16.30 | Sinkronisasi: seluruh `dev` otomatis ke `staging`, uji gabungan | sama | sama |
| 16.30 sampai 19.30 | Dashboard lapak, `notifyFollowers`, integrasi pin ke peta | UI pre-order pembeli dan vendor, tombol arahkan, integrasi stok | Favorit, notifikasi, ulasan terverifikasi, polish animasi |
| 19.30 sampai 20.00 | Feature freeze, PR `staging` ke `main` jika E2E-01 lulus | Smoke test | Smoke test |
| 20.00 sampai 22.00 | Perbaikan bug, deploy produksi, uji GPS di ponsel (HTTPS) | Data dummy realistis, uji 375 dan 1280 px | Skrip dan rekaman video demo |

### 6.3 Jumat, 18 Desember (penutupan)

| Jam (WIB) | Mervin | Irsyad | Adi |
|-----------|--------|--------|-----|
| 08.00 sampai 12.00 | Perbaikan bug sisa, README setup dan arsitektur | Uji alur lengkap di produksi | Edit video, unggah ke Google Drive (akses Viewer) |
| 12.00 sampai 15.00 | Audit tiga tautan dari perangkat lain | Smoke test produksi | Cek izin video |
| 15.00 | Submit tiga tautan (hosting, GitHub, Drive) | | |

### 6.4 Urutan Pemangkasan Bila Terlambat

Pangkas berurutan: P1 pada PRD, `VendorSchedule`, `topQueries` heatmap, balasan thread, pembaruan lokasi otomatis (FR-14). Tidak boleh dipangkas: auth, Live Radar dengan auto-expire, peta, pencarian, menu dengan status stok, pre-order, Request Jajan dan heatmap, Crowdsourced Pin, ulasan terverifikasi, favorit dan notifikasi buka.

Catatan kelayakan: lingkup di atas besar untuk satu hari. Fitur yang ketergantungannya paling panjang (radar, pre-order) dikerjakan lebih dulu, dan fitur lain memakai kontrak stub dari malam sebelumnya. Jika pukul 16.00 belum ada tiga slice yang berjalan di `staging`, jalankan urutan pemangkasan.
