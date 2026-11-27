# Catatan Update Perubahan Aplikasi — 27 November 2026

Dokumen ini merangkum seluruh perubahan fitur, konfigurasi deployment cPanel/LiteSpeed, serta perbaikan autentikasi dan redirect pada lingkungan production (`https://portal-sd.yalwash9.org`).

---

## 1. Perbaikan Autentikasi, Sesi, dan Redirect Loop Production (cPanel / LiteSpeed)

### Gejala Sebelum Perbaikan
1. Mengakses `https://portal-sd.yalwash9.org/` sempat diarahkan ke `http://localhost:3000/login` karena nilai `NEXT_PUBLIC_APP_URL` dari `.env` lokal ikut ter-inline oleh Webpack saat proses build.
2. Setelah login berhasil disubmit, browser sempat menampilkan halaman blank atau pesan galat Firefox:
   - *"Laman tidak teralihkan dengan benar"* (*redirect loop*)
   - *"Firefox can’t connect to the server at portal-sd.yalwash9.org"*

### Akar Masalah
1. **Split-Brain Edge Runtime vs Node.js Runtime:**  
   `src/middleware.ts` sebelumnya melakukan verifikasi JWT sesi secara terpisah di Edge Runtime sandbox, sedangkan `POST /api/auth/login` dan `src/app/(auth)/login/page.tsx` berjalan di Node.js Runtime. Saat verifikasi token di Edge berbeda atau respons redirect `307` di-cache oleh reverse proxy LiteSpeed (`Server: LiteSpeed`, `platform: hostinger`), dashboard me-redirect ke `/login?next=...`, sementara `LoginPage` mengabaikan parameter `next` dan me-redirect kembali ke dashboard sehingga terjadi perulangan tanpa henti.
2. **Header Anti-Cache Proxy:**  
   Respons dari middleware belum menyertakan `x-middleware-cache: no-cache` dan `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`.
3. **Pemuatan `.env` pada Server Standalone:**  
   Node.js Standalone Next.js (`server.js`) tidak otomatis menimpa variabel environment dari file `.env` apabila hosting/panel sudah mendefinisikan variabel bawaan atau menjalankannya melalui Phusion Passenger / `lsnode`.
4. **Validasi CSRF Origin di Balik Reverse Proxy:**  
   `verifyCsrfOrigin` sebelumnya hanya membaca header `host` dan belum membaca header `x-forwarded-host` / `x-original-host`.

### Perubahan yang Dilakukan
- **`src/middleware.ts`**:
  - Menghapus verifikasi JWT dan redirect autentikasi duplikat dari Edge Middleware sehingga seluruh pengecekan sesi & hak akses terpusat di satu jalur Node.js Runtime (`getSessionUserFromCookies`, `requirePageRole`, `requireApiAuth`).
  - Menyisipkan header `x-middleware-cache: no-cache` dan `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate` untuk rute non-statis (`/_next/static` tetap menggunakan cache statis).
- **`src/app/(auth)/login/page.tsx`**:
  - Menetapkan `export const dynamic = "force-dynamic"`.
  - Membaca query `searchParams.next`: jika `next` tersedia (misalnya `?next=session_expired`), halaman tidak akan melakukan auto-redirect kembali ke dashboard sehingga mencegah *redirect loop*.
  - Menampilkan peringatan apabila `next === "session_expired"`.
- **`src/app/page.tsx`**:
  - Menetapkan `export const dynamic = "force-dynamic"` agar pengecekan sesi halaman utama selalu dievaluasi per permintaan.
- **`src/lib/rbac/guard.ts`**:
  - Membungkus query `prisma.user.findUnique` dalam `getSessionUserFromCookies()` dengan `try...catch` dan logging diagnosa bila cookie hadir tetapi payload tidak valid.
  - Pada `requirePageRole()`, penanda `?next=session_expired` hanya ditambahkan jika permintaan memang membawa cookie `smp_session` yang gagal diverifikasi; jika tanpa cookie sama sekali, langsung diarahkan ke `/login`.
- **`src/lib/auth/session.ts`**, **`src/app/api/auth/login/route.ts`**, dan **`src/app/api/auth/logout/route.ts`**:
  - Menambahkan helper `isRequestHttps()` untuk mendeteksi koneksi HTTPS secara akurat lewat `x-forwarded-proto`, `origin`/`referer`, URL request, atau `NEXT_PUBLIC_APP_URL`.
  - Menyeragamkan atribut cookie `smp_session` saat login (`getSessionCookieOptions`) maupun logout (`maxAge: 0` dengan opsi cookie yang konsisten).
- **`src/lib/auth/csrf.ts`**:
  - Memperbarui `verifyCsrfOrigin()` agar mendukung header `x-forwarded-host` dan `x-original-host` (tanpa nomor port internal) serta mengizinkan domain produksi `portal-sd.yalwash9.org`.
- **`src/components/forms/LoginForm.tsx`**:
  - Menggunakan navigasi penuh `window.location.href = json.redirectTo || "/"` agar cookie sesi tersimpan sinkron sebelum pindah halaman.
  - Menambahkan `credentials: "include"` dan `cache: "no-store"` pada pemanggilan `fetch("/api/auth/login")`.
- **`src/app/error.tsx`**:
  - Menambahkan global error boundary (`GlobalError`) berbahasa Indonesia dengan tombol muat ulang dan navigasi ke `/login` agar kesalahan runtime tidak menampilkan layar blank putih.

---

## 2. Otomasi Build & Packaging Deployment cPanel

### Konfigurasi & Skrip Baru
- **`next.config.ts`**: Mengaktifkan `output: "standalone"` agar hasil build mandiri dan mudah dipaketkan.
- **`prisma/schema.prisma`**: Menambahkan `binaryTargets` untuk engine Linux cPanel (`rhel-openssl-1.0.x`, `rhel-openssl-1.1.x`, `rhel-openssl-3.0.x`, `debian-openssl-1.1.x`, `debian-openssl-3.0.x`) di samping `"native"`.
- **`package.json`**: Menambahkan skrip `"build:cpanel": "node scripts/build-cpanel.js"`.
- **`scripts/build-cpanel.js`**:
  1. Menjalankan `npx prisma generate` (melewati dengan aman jika engine Windows sedang terkunci dan client sudah terpasang).
  2. Membersihkan cache `.next` lama, mengganti sementara `.env` ke `NEXT_PUBLIC_APP_URL="https://portal-sd.yalwash9.org"` & `NODE_ENV="production"` selama `npm run build`, lalu mengembalikan `.env` lokal di blok `finally`.
  3. Menyalin aset `.next/static`, `public`, folder `prisma`, membundel `prisma/seed.ts` menjadi `prisma/seed.js` (via `esbuild`), serta mengekspor `prisma/schema-production.sql`.
  4. Memastikan `.env` lokal tidak ikut terkemas, sekaligus menyalin `.env.example` dan `ecosystem.config.js`.
  5. Menyuntikkan loader `.env` otomatis ke baris awal `server.js` standalone (memuat dan menimpa seluruh key `.env` selain `PORT` dan `NODE_ENV`, plus log status `SESSION_SECRET`).
  6. Mengarsipkan hasil standalone ke file **`sim-yalwash9-cpanel.zip`** di root proyek.

### Alur Deployment ke Server Production
1. Jalankan di lokal: `npm run build:cpanel`.
2. Upload `sim-yalwash9-cpanel.zip` ke folder root aplikasi cPanel (misal `/home/u1728107/public_html/portal-sd`) dan lakukan **Extract** (timpa file lama).
3. Pastikan file `.env` di server memiliki `DATABASE_URL`, `SESSION_SECRET` (minimal 16 karakter acak), dan `NEXT_PUBLIC_APP_URL="https://portal-sd.yalwash9.org"`.
4. Klik **Restart** pada menu **Setup Node.js App** di panel hosting.

---

## 3. Pembaruan Fitur Modul TU Umum

### A. Halaman `/tu-umum/mapel-jadwal`
- **Daftar, Edit & Hapus Mata Pelajaran** (`src/components/tu/MapelJadwalManager.tsx`):
  - Menambahkan tabel **Daftar Mata Pelajaran** yang dilengkapi modal **Edit** dan konfirmasi **Hapus** (terhubung ke endpoint `PATCH`/`DELETE` `/api/mapel/[id]`).
- **Daftar, Edit, Lepas Wali & Hapus Kelas** (`src/components/tu/MapelJadwalManager.tsx` & `src/app/api/kelas/[id]/route.ts`):
  - Menambahkan tabel **Daftar Kelas & Wali Kelas** dengan aksi ubah nama/jenjang/tahun ajaran/wali kelas atau lepas penugasan wali kelas (`waliKelasId: null` melalui `PATCH /api/kelas/[id]`).
  - Menambahkan endpoint `DELETE /api/kelas/[id]` dengan validasi relasi: menolak penghapusan (`409`) jika kelas masih memiliki siswa terdaftar atau jadwal pelajaran aktif.

### B. Halaman `/tu-umum/siswa`
- **Antarmuka Modal Popup & Safe-Delete** (`src/components/tu/SiswaManager.tsx` & `src/app/api/siswa/[id]/route.ts`):
  - Mengubah form statis tambah, edit, dan impor siswa menjadi dialog modal popup yang dapat dipicu dari tombol aksi header dan kolom aksi per baris pada **Daftar Master Siswa**.
  - Menambahkan kolom tombol **Edit** dan **Hapus** pada setiap baris data siswa.
  - Menambahkan endpoint `DELETE /api/siswa/[id]` dengan perlindungan integritas data:
    - Menolak penghapusan (`409`) jika siswa memiliki riwayat akademik (`absensi`, `nilaiFormatif`, `nilaiSumatif`, `nilaiSTS`, `nilaiSAS`, `setoranSaliha`, `ujianSaliha`, `pembelajaranTakhossus`, `ujianTakhossus`) atau riwayat keuangan (`tabungan`, `pembayaran`).
    - Jika aman dihapus, membersihkan relasi wali (`relasiWaliSiswa`) dan log notifikasi terkait siswa sebelum menghapus siswa serta mencatat aktivitas ke `AuditLog`.

---

## 4. Ringkasan Commit & Verifikasi Terakhir

### Commit Terkait (Urutan Terbaru)
- `5205e8a` — `fix(auth): satukan verifikasi sesi di Node runtime dan cegah redirect loop LiteSpeed`
- `1de15c2` — `fix(middleware): eliminasi inlined localhost:3000 pada build production cPanel`
- `7bad0e0` — `fix(cpanel): atasi redirect loop dan pembersihan port proxy pada middleware`
- `182c846` — `fix(middleware): cegah redirect ke localhost pada cPanel reverse proxy`
- `ef79942` — `fix(auth): perbaiki redirect reverse proxy cPanel, hard redirect login, dan tambah error boundary`
- `7ce32f2` — `build(cpanel): tambah skrip otomatis build:cpanel dan hasil zip production`
- `a5c2a11` — `build(cpanel): aktifkan standalone output dan target binary prisma linux`
- `3e062e9` — `feat(tu-umum): ubah fitur tambah & edit siswa ke modal popup, tambah aksi hapus data dengan proteksi integritas`
- `12663e5` — `feat(tu-umum): tambah daftar kelas & wali kelas dengan fitur edit penugasan, lepas wali kelas, dan hapus kelas`
- `39b2904` — `feat(tu-umum): tambah daftar mata pelajaran lengkap dengan fitur edit dan hapus`

### Verifikasi Terakhir (Pasca Perubahan Terakhir)
- `npx tsc --noEmit`: Lulus tanpa galat tipe.
- `npx vitest run tests/unit`: 5 berkas uji / 18 skenario unit test lulus.
- `npm run build:cpanel`: Build production Next.js Standalone berhasil dan menghasilkan `sim-yalwash9-cpanel.zip` (67.69 MB).
- Pengujian live di `https://portal-sd.yalwash9.org/login`: Dikonfirmasi oleh pengguna telah berhasil login tanpa redirect loop.
