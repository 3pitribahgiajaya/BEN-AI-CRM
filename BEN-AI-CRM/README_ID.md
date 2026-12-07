# BEN AI CRM — Free Stack

Paket migrasi awal BEN AI CRM ke stack gratis/self-hosted:
- Frontend statis: GitHub Pages (gratis sesuai kuota GitHub).
- API: Cloudflare Workers Free.
- Database: Cloudflare D1 Free.
- Tidak menggunakan Floot sebagai hosting utama.
- File CRM lama disertakan apa adanya di `public/index.html` untuk menjaga fitur dan data lama tetap menjadi basis migrasi.

## Penting: status paket ini
Ini adalah **starter deployment + source CRM lama**, bukan klaim bahwa semua integrasi sudah aktif.
CRM lama masih menggunakan penyimpanan browser (`localStorage` dan IndexedDB). Worker API dan database D1 disediakan sebagai fondasi backend; koneksi UI ke API perlu dilakukan dan diuji sebelum dipakai multi-user. Jangan menghapus data browser lama sebelum migrasi dan verifikasi selesai.

## 1. Buat repository GitHub
Buat repository baru bernama `BEN-AI-CRM` di akun GitHub Anda, lalu upload seluruh isi folder hasil ekstrak ZIP ini ke branch `main`.

## 2. Aktifkan GitHub Pages
Repository → Settings → Pages:
- Source: Deploy from a branch
- Branch: `main`
- Folder: `/public`
Situs akan tersedia di `https://USERNAME.github.io/BEN-AI-CRM/`.

Alternatif yang lebih fleksibel: gunakan GitHub Actions workflow di `.github/workflows/pages.yml` dan ubah Pages source menjadi GitHub Actions. Workflow akan mem-publish folder `public`.

## 3. Buat Cloudflare D1
```bash
npx wrangler login
npx wrangler d1 create ben-ai-crm
```
Salin `database_id` hasil perintah ke `wrangler.toml`, lalu:
```bash
npx wrangler d1 execute ben-ai-crm --remote --file=worker/schema.sql
npx wrangler secret put SESSION_SECRET
npx wrangler deploy
```
Gunakan secret acak minimal 32 byte. Jangan simpan secret di GitHub.

## 4. Sambungkan frontend
Atur URL Worker API di konfigurasi integrasi CRM setelah modul sinkronisasi API dipasang. Untuk tahap awal, Worker menyediakan endpoint health, login, profil, dan state. UI lama belum otomatis memakai endpoint ini.

## 5. Backup dan migrasi data
- Ekspor data dari CRM lama melalui menu Export/Backup.
- Simpan file backup di lokasi privat.
- Uji pemulihan di browser/perangkat kedua.
- Migrasi lampiran IndexedDB perlu tahap terpisah.
- Jangan mengaktifkan multi-user sebelum sinkronisasi dan konflik versi diuji.

## Proses bisnis yang menjadi target UI
1. Prospek
2. Sampling
3. Analisa
4. Approval Plan (margin default 20%)
5. Penawaran
6. Customer
7. PKS
8. Jadwal Operasional

Dashboard target: jumlah per tahap, nilai pipeline, PIC/wilayah, SLA per proses, durasi berjalan, durasi aktual, keterlambatan, total lead time, PKS mendekati habis, dan jadwal operasional.

## Batas gratis
Free tier bukan tanpa batas. GitHub dan Cloudflare dapat menerapkan batas storage, build, request, database, bandwidth, dan kebijakan fair-use. Tidak ada biaya paket yang diperlukan untuk memulai, tetapi domain khusus, penggunaan di atas kuota, dan layanan pihak ketiga tertentu dapat berbayar.
