# Cicipin

Aplikasi web mobile-first untuk menemukan UMKM kuliner dan pedagang keliling terdekat secara real-time.

## Stack

- Next.js 15 (App Router), TypeScript strict, Tailwind CSS v4
- Prisma ORM, PostgreSQL (Supabase), Auth.js (NextAuth v5)
- Leaflet, Framer Motion, TanStack Query v5, Zod, Lucide React
- Vitest, Playwright

## Setup Awal (Setelah Clone)

1. Pastikan Node.js 20+ dan `pnpm` sudah terpasang.
2. Salin `.env.example` menjadi `.env` lalu isi nilainya (minta kredensial Supabase dev ke Mervin).
3. Jalankan perintah berikut:

```bash
pnpm install
pnpm db:generate
pnpm dev
```

## Perintah Penting

- `pnpm dev`: jalankan server pengembangan di `http://localhost:3000`
- `pnpm lint`: cek aturan ESLint
- `pnpm typecheck`: cek tipe TypeScript
- `pnpm test`: jalankan unit dan integration test (Vitest)
- `pnpm test:e2e`: jalankan end-to-end test (Playwright)
- `pnpm build`: build produksi

## Pembagian Kepemilikan Folder

Lihat `AGENTS.md` dan `docs/tdd-spec.md` untuk aturan lengkap.

- Mervin: `src/features/{auth,vendor-profile,live-map}`, `src/shared/lib`, `src/app/(auth)`, `src/app/(main)/page.tsx`, `src/app/(main)/vendor/dashboard`, `src/app/api/{auth,me,map,uploads,cron}`, `src/app/api/vendors/me`
- Irsyad: `src/features/{menu,search,vendor-detail}`, `src/app/(main)/{cari,umkm}`, `src/app/(main)/vendor/menu`, `src/app/api/{search,menu-items}`, `src/app/api/vendors/[id]/route.ts`
- Adi: `src/features/{threads,notifications,favorites}`, `src/shared/{ui,shell,motion}`, `src/app/(main)/{komunitas,favorit,notifikasi}`, `src/app/api/{threads,favorites,notifications}`, `src/app/api/vendors/[id]/favorite`

## Alur Git Tim

1. Jangan push langsung ke `main`.
2. Buat branch baru dari `main`: `git checkout -b feat/<nama>-<ringkasan>`.
3. Gunakan format commit: `tipe(area): deskripsi singkat`.
4. Buat Pull Request dan minta review minimal satu anggota tim sebelum merge.
5. File bersama (seperti `prisma/schema.prisma`, `package.json`, `src/shared/contracts/**`, `src/app/layout.tsx`) wajib disinkronkan sebelum diubah.

