
# DEVOPS.md: Panduan CI/CD, Branch Protection, dan Alur Git Tim Cicipin

Dokumen ini menjadi acuan konfigurasi GitHub dan perintah Git harian untuk ketiga developer (**Mervin**, **Irsyad**, **Adi**).

---

## 1. Konfigurasi GitHub Secrets dan Variables (Oleh Mervin)

Buka repositori di GitHub -> **Settings** -> **Secrets and variables** -> **Actions**.

### Tab Secrets (Repository secrets)

Tambahkan kunci berikut (boleh diisi nilai proyek Supabase/Auth asli atau dummy valid agar `next build` lolos):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DATABASE_URL`
- `DIRECT_URL`
- `AUTH_SECRET`
- `CRON_SECRET`

### Tab Variables (Repository variables)

- `SUPABASE_BUCKET`: `cicipin-public`
- `AUTH_URL`: URL deployment staging/produksi
- `DEMAND_MIN_USERS`: `2`

---

## 2. Pengaturan Branch Protection (Untuk Tim 3 Orang)

Buka **Settings** -> **Branches** -> **Add branch ruleset** (atau **Add classic branch protection rule**).

### Aturan 1: Branch `main` (Produksi & Demo)

1. **Branch name pattern:** `main`
2. Centang **Require a pull request before merging**:
   - **Required approvals:** `1` (minimal 1 anggota tim lain meninjau PR dari `staging` sebelum rilis).
   - Centang **Dismiss stale pull request approvals when new commits are pushed**.
3. Centang **Require status checks to pass before merging**:
   - Centang **Require branches to be up to date before merging**.
   - Cari dan pilih status check: `Lint, Typecheck, Unit Test & Build`.
4. Centang **Do not allow bypassing the above settings** (opsional, biarkan nonaktif hanya jika Mervin perlu hotfix darurat saat demo).

### Aturan 2: Branch `staging` (Integrasi Bersama)

1. **Branch name pattern:** `staging`
2. Centang **Require status checks to pass before merging**:
   - Pilih status check: `Lint, Typecheck, Unit Test & Build`.
3. Jangan aktifkan *Required approvals* pada `staging` agar job `auto-merge-to-staging` dari `dev` dapat berjalan otomatis tanpa hambatan.
4. Aktifkan **Restrict deletions** dan **Block force pushes**.

### Aturan 3: Branch `dev` (Tampungan PR Fitur)

1. **Branch name pattern:** `dev`
2. Centang **Require a pull request before merging**:
   - **Required approvals:** `0` atau `1` (untuk sprint cepat 1 hari, set ke `0` dengan **Auto-merge** diaktifkan agar developer bisa langsung merge begitu status check hijau, atau `1` jika saling review cepat di grup).
3. Centang **Require status checks to pass before merging**:
   - Pilih status check: `Lint, Typecheck, Unit Test & Build`.

---

## 3. Cheat Sheet Perintah Git Harian (Mervin, Irsyad, Adi)

### A. Memulai Tugas / Fitur Baru (WAJIB dari `staging` terbaru)

```bash
# 1. Pindah ke staging dan tarik kode + CHANGELOG.md terbaru
git checkout staging
git pull origin staging

# 2. Buat branch fitur baru sesuai penamaan
# Mervin: dev-mervin-live-radar
# Irsyad: dev-irsyad-preorder
# Adi:    dev-adi-demand-heatmap
git checkout -b dev-nama-fitur-singkat
```
