# CHANGELOG: Catatan Perubahan Irsyad (Proyek Cicipin)

Dokumen ini mencatat perubahan kode dan fitur yang dikerjakan oleh **Irsyad** (`[I]`).

---

## Log Perubahan

### [2026-12-17 11:42 WIB] - Irsyad - dev-irsyad

- **Area/Fitur:** Manajemen Menu, Pencarian & Ranking, dan Detail UMKM
- **Ringkasan:** Mengimplementasikan CRUD menu beserta status stok 3 tingkat, API & UI pencarian dengan algoritma peringkat (`rankSearchCandidates`), unit test `U-RNK-01` sampai `U-RNK-04`, serta halaman dan API detail UMKM.
- **Berkas Terkait:**
  - `src/features/{menu,search,vendor-detail}/**`
  - `src/app/(main)/{cari,umkm,vendor/menu}/**`
  - `src/app/api/{menu-items,search,vendors/[id]}/**`
  - `tests/unit/search/ranking.test.ts`

### [2026-12-16 21:15 WIB] - Irsyad - dev-irsyad-search-ranking-seed

- **Area/Fitur:** Algoritma Peringkat Pencarian & Data Seed Menu
- **Ringkasan:** Mengimplementasikan fungsi murni `rankSearchCandidates` dengan bobot status buka (100), kecocokan kata kunci (50), jarak Haversine (40), serta penalti status stok 3 tingkat (`TERSEDIA` 1.0, `MENIPIS` 0.9, `HABIS` 0.5). Menambahkan unit test `U-RNK-01` sampai `U-RNK-04` dan menyiapkan data seed UMKM kuliner realistis.
- **Berkas Terkait:**
  - `src/features/search/server/ranking.ts`
  - `tests/unit/search/ranking.test.ts`
  - `prisma/seed.ts`
