# CHANGELOG: Catatan Perubahan Irsyad (Proyek Cicipin)

Dokumen ini mencatat perubahan kode dan fitur yang dikerjakan oleh **Irsyad** (`[I]`).

---

## Log Perubahan

### [2026-12-16 21:15 WIB] - Irsyad - dev-irsyad-search-ranking-seed

- **Area/Fitur:** Algoritma Peringkat Pencarian & Data Seed Menu
- **Ringkasan:** Mengimplementasikan fungsi murni `rankSearchCandidates` dengan bobot status buka (100), kecocokan kata kunci (50), jarak Haversine (40), serta penalti status stok 3 tingkat (`TERSEDIA` 1.0, `MENIPIS` 0.9, `HABIS` 0.5). Menambahkan unit test `U-RNK-01` sampai `U-RNK-04` dan menyiapkan data seed UMKM kuliner realistis.
- **Berkas Terkait:**
  - `src/features/search/server/ranking.ts`
  - `tests/unit/search/ranking.test.ts`
  - `prisma/seed.ts`
