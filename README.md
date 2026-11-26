# Sistem Informasi Sekolah — SMP Yalwash 9

Aplikasi web terpadu untuk administrasi TU, operasional guru kelas dan guru bidang, penilaian otomatis, program keagamaan (Saliha & Takhossus), keuangan siswa, pemantauan Orang Tua (baca-saja), serta notifikasi WhatsApp asinkron.

---

## 1. Tech Stack

- **Frontend & Backend:** Next.js 15 (App Router, TypeScript), Tailwind CSS, komponen UI bergaya shadcn/ui, React Hook Form + Zod
- **Basis Data:** MariaDB / MySQL + Prisma ORM (migrasi & seed)
- **Autentikasi:** Cookie sesi aman bertanda tangan HMAC-SHA256 (`HttpOnly`, `SameSite=Lax`), hash kata sandi `bcryptjs`, rate limit login, proteksi CSRF, dan RBAC ketat di sisi server
- **Antrean Notifikasi:** Redis + BullMQ (`src/workers/whatsapp.worker.ts`) dengan adaptor WhatsApp (`MockWhatsAppAdapter` untuk dev, `MetaWhatsAppAdapter` untuk WhatsApp Business API resmi)
- **Penyimpanan Berkas:** Abstraksi `FileStorage` (lokal `./storage/uploads` untuk dev, kompatibel S3 untuk production)
- **Pengujian:** Vitest (unit & integrasi/RBAC) dan Playwright (E2E desktop & mobile)

---

## 2. Prasyarat & Variabel Lingkungan

1. Node.js 20+ dan npm 10+
2. MariaDB / MySQL aktif
3. Redis (opsional saat dev lokal; wajib bila menjalankan worker antrean WhatsApp di production)

Salin `.env.example` menjadi `.env` lalu sesuaikan nilainya:

```bash
cp .env.example .env
```

Variabel utama di [.env.example](.env.example):
- `DATABASE_URL` — Koneksi MariaDB, mis. `mysql://root:@localhost:3306/smp_yalwash9_db`
- `SESSION_SECRET` — Rahasia penandatanganan sesi (minimal 32 karakter acak di production)
- `NEXT_PUBLIC_APP_URL` — URL aplikasi (jika `https://...`, cookie sesi otomatis bertanda `Secure`)
- `REDIS_URL` — URL Redis untuk BullMQ (`redis://127.0.0.1:6379`)
- `STORAGE_DRIVER` — `local` atau `s3` (beserta `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`)
- `WHATSAPP_DRIVER` — `mock` (development) atau `meta` (beserta `WHATSAPP_API_URL`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`)

---

## 3. Setup Satu Perintah

Setelah `.env` tersedia dan MariaDB aktif, jalankan satu perintah berikut untuk memasang dependensi, menghasilkan Prisma Client, menjalankan migrasi, dan mengisi data contoh:

```bash
npm run setup
```

Atau langkah individual:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

### Akun Contoh Hasil Seed (Semua Sandi: `Password123!`)

| Peran | Username | Dashboard |
| :--- | :--- | :--- |
| **Super Admin** | `super_admin` | `/super-admin` |
| **TU Umum** | `tu_umum` | `/tu-umum` |
| **TU Keuangan** | `tu_keuangan` | `/tu-keuangan` |
| **Guru Kelas (Wali 7A)** | `guru_kelas_7a` | `/guru-kelas` |
| **Guru Bidang (MTK 7A)** | `guru_bidang_mtk` | `/guru-bidang` |
| **Tim Keagamaan** | `tim_keagamaan` | `/keagamaan` |
| **Orang Tua (2 anak: Ahmad & Fatimah)** | `ortu_ahmad` | `/orang-tua` |
| **Orang Tua (1 anak: Budi)** | `ortu_budi` | `/orang-tua` |

---

## 4. Menjalankan Aplikasi & Worker

```bash
# Development server
npm run dev

# Atau mode produksi
npm run build
npm run start

# Worker antrean WhatsApp (jalankan di terminal terpisah jika Redis aktif)
npm run worker:wa
```

---

## 5. Menjalankan Pengujian & Pemeriksaan Kualitas

```bash
npm run typecheck    # TypeScript check
npm run lint         # ESLint
npm test             # Vitest (unit & integrasi RBAC/API)
npm run test:e2e     # Playwright E2E (Desktop Chrome & Mobile Pixel 5; pastikan sudah npm run build)
```

---

## 6. Tabel Keterlacakan Kebutuhan (FR-ID)

| FR-ID | Prioritas | Status | File Kode Utama | File Pengujian |
| :--- | :---: | :--- | :--- | :--- |
| **FR-AUTH-01** | P0 | Selesai | `src/app/api/auth/login/route.ts`, `src/lib/auth/session.ts`, `src/lib/auth/password.ts`, `src/lib/auth/rate-limit.ts`, `src/components/forms/LoginForm.tsx` | `tests/unit/fase1-validators.test.ts`, `tests/integration/fase1-rbac-and-api.test.ts`, `tests/e2e/fase1-auth-tu.spec.ts` |
| **FR-AUTH-02** | P0 | Selesai | `src/middleware.ts`, `src/lib/rbac/guard.ts`, `src/lib/auth/csrf.ts` | `tests/integration/fase1-rbac-and-api.test.ts`, `tests/integration/fase6-uat-security.test.ts`, `tests/e2e/fase1-auth-tu.spec.ts` |
| **FR-AUTH-03** | P0 | Selesai | `src/app/api/relasi-wali/route.ts`, `src/app/api/siswa/[id]/route.ts`, `src/components/tu/AkunWaliManager.tsx` | `tests/integration/fase1-rbac-and-api.test.ts`, `tests/integration/fase5-ortu-wa.test.ts` |
| **FR-AUTH-04** | P1 | Selesai | `src/app/api/admin/users/route.ts`, `src/app/api/admin/users/[id]/route.ts`, `src/app/api/admin/users/[id]/reset-password/route.ts` | `tests/integration/fase1-rbac-and-api.test.ts`, `tests/integration/fase7-super-admin.test.ts` |
| **FR-AUTH-05** | P1 | Selesai | `src/app/(dashboard)/super-admin/page.tsx`, `src/app/(dashboard)/super-admin/audit-log/page.tsx`, `src/app/api/admin/audit-log/route.ts`, `src/middleware.ts`, `src/lib/rbac/guard.ts` | `tests/integration/fase7-super-admin.test.ts`, `tests/e2e/fase7-super-admin.spec.ts` |
| **FR-TU-01** | P0 | Selesai | `src/app/api/siswa/route.ts`, `src/app/api/siswa/[id]/route.ts`, `src/components/tu/SiswaManager.tsx` | `tests/unit/fase1-validators.test.ts`, `tests/integration/fase1-rbac-and-api.test.ts`, `tests/e2e/fase1-auth-tu.spec.ts` |
| **FR-TU-02** | P0 | Selesai | `src/app/api/mapel/route.ts`, `src/app/api/jadwal/route.ts`, `src/components/tu/MapelJadwalManager.tsx` | `tests/unit/fase1-validators.test.ts`, `tests/integration/fase1-rbac-and-api.test.ts` |
| **FR-TU-03** | P0 | Selesai | `src/app/api/tabungan/[id]/route.ts`, `src/lib/audit/audit.ts`, `src/components/tu/TabunganTuManager.tsx` | `tests/integration/fase2-operasional.test.ts` |
| **FR-TU-04** | P0 | Selesai | `src/app/api/pembayaran/route.ts`, `src/app/api/pembayaran/[id]/validasi/route.ts`, `src/components/tu/PembayaranManager.tsx` | `tests/unit/fase2-validators.test.ts`, `tests/integration/fase2-operasional.test.ts`, `tests/e2e/fase2-operasional.spec.ts` |
| **FR-TU-05** | P1 | Selesai | `src/app/api/siswa/import/route.ts`, `src/components/tu/SiswaManager.tsx` | `tests/integration/fase1-rbac-and-api.test.ts` |
| **FR-GK-01** | P0 | Selesai | `src/app/(dashboard)/guru-kelas/page.tsx` | `tests/e2e/fase2-operasional.spec.ts` |
| **FR-GK-02** | P0 | Selesai | `src/app/api/absensi/route.ts`, `src/app/api/absensi/[id]/route.ts`, `src/components/guru/AbsensiManager.tsx` | `tests/unit/fase2-validators.test.ts`, `tests/integration/fase2-operasional.test.ts`, `tests/e2e/fase2-operasional.spec.ts` |
| **FR-GK-03** | P0 | Selesai | `src/app/api/tabungan/route.ts`, `src/components/guru/TabunganGuruManager.tsx` | `tests/unit/fase2-validators.test.ts`, `tests/integration/fase2-operasional.test.ts` |
| **FR-GK-04** | P0 | Selesai | `src/app/api/tugas/route.ts`, `src/app/api/files/[key]/route.ts`, `src/lib/storage/storage.ts`, `src/components/guru/TugasJurnalManager.tsx` | `tests/unit/fase2-validators.test.ts`, `tests/integration/fase2-operasional.test.ts` |
| **FR-GK-05** | P0 | Selesai | `src/app/api/jurnal/route.ts`, `src/app/api/jurnal/[id]/route.ts`, `src/components/guru/TugasJurnalManager.tsx` | `tests/integration/fase2-operasional.test.ts` |
| **FR-GB-01** | P0 | Selesai | `src/app/(dashboard)/guru-bidang/page.tsx`, `src/lib/rbac/teacher-scope.ts` | `tests/e2e/fase3-penilaian.spec.ts` |
| **FR-GB-02** | P0 | Selesai | `src/app/api/tugas/route.ts`, `src/app/api/jurnal/route.ts`, `src/app/(dashboard)/guru-bidang/tugas-jurnal/page.tsx` | `tests/integration/fase2-operasional.test.ts` |
| **FR-GB-03** | P0 | Selesai | `src/components/guru/PenilaianManager.tsx`, `src/app/(dashboard)/guru-bidang/penilaian/page.tsx` | `tests/e2e/fase3-penilaian.spec.ts` |
| **FR-NL-01** | P0 | Selesai | `src/app/api/nilai/formatif/route.ts`, `src/components/guru/PenilaianManager.tsx` | `tests/unit/fase3-nilai.test.ts`, `tests/integration/fase3-penilaian.test.ts` |
| **FR-NL-02** | P0 | Selesai | `src/app/api/nilai/sumatif-harian/route.ts`, `src/components/guru/PenilaianManager.tsx` | `tests/integration/fase3-penilaian.test.ts` |
| **FR-NL-03** | P0 | Selesai | `src/app/api/nilai/sts-sas/route.ts`, `src/components/guru/PenilaianManager.tsx` | `tests/integration/fase3-penilaian.test.ts` |
| **FR-NL-04** | P0 | Selesai | `src/lib/calculators/nilai.ts`, `src/app/api/nilai/rekap/route.ts` | `tests/unit/fase3-nilai.test.ts`, `tests/integration/fase3-penilaian.test.ts`, `tests/e2e/fase3-penilaian.spec.ts` |
| **FR-NL-05** | P1 | Selesai | `src/app/api/konfigurasi/bobot-nilai/route.ts`, `src/app/api/tahun-ajaran/[id]/kunci-nilai/route.ts`, `src/components/tu/BobotNilaiManager.tsx` | `tests/unit/fase3-nilai.test.ts`, `tests/integration/fase3-penilaian.test.ts` |
| **FR-KG-01** | P0 | Selesai | `src/components/keagamaan/KeagamaanManager.tsx`, `src/app/(dashboard)/keagamaan/page.tsx` | `tests/e2e/fase4-keagamaan.spec.ts` |
| **FR-KG-02** | P0 | Selesai | `src/app/api/keagamaan/saliha/setoran/route.ts`, `src/lib/keagamaan/surat-data.ts` | `tests/unit/fase4-tahfiz.test.ts`, `tests/integration/fase4-keagamaan.test.ts` |
| **FR-KG-03** | P0 | Selesai | `src/app/api/keagamaan/saliha/ujian/route.ts`, `src/lib/calculators/tahfiz.ts`, `src/app/api/konfigurasi/tahfiz/route.ts` | `tests/unit/fase4-tahfiz.test.ts`, `tests/integration/fase4-keagamaan.test.ts` |
| **FR-KG-04** | P0 | Selesai | `src/app/api/keagamaan/takhossus/pembelajaran/route.ts`, `src/lib/calculators/tahfiz.ts` | `tests/unit/fase4-tahfiz.test.ts`, `tests/integration/fase4-keagamaan.test.ts` |
| **FR-KG-05** | P0 | Selesai | `src/app/api/keagamaan/takhossus/ujian/route.ts`, `src/components/tu/KriteriaTahfizManager.tsx` | `tests/unit/fase4-tahfiz.test.ts`, `tests/integration/fase4-keagamaan.test.ts` |
| **FR-OT-01** | P0 | Selesai | `src/app/api/orang-tua/anak/route.ts`, `src/app/(dashboard)/orang-tua/page.tsx` | `tests/integration/fase5-ortu-wa.test.ts`, `tests/e2e/fase5-ortu.spec.ts` |
| **FR-OT-02** | P0 | Selesai | `src/components/orang-tua/OrangTuaDashboard.tsx`, `src/app/api/orang-tua/dashboard/route.ts` | `tests/integration/fase5-ortu-wa.test.ts`, `tests/integration/fase6-uat-security.test.ts` |
| **FR-OT-03** | P0 | Selesai | `src/app/api/orang-tua/dashboard/route.ts`, `src/components/orang-tua/OrangTuaDashboard.tsx` | `tests/integration/fase5-ortu-wa.test.ts`, `tests/e2e/fase5-ortu.spec.ts` |
| **FR-OT-04** | P1 | Selesai | `src/app/api/orang-tua/dashboard/route.ts`, `src/components/orang-tua/OrangTuaDashboard.tsx` | `tests/integration/fase5-ortu-wa.test.ts` |
| **FR-WA-01** | P0 | Selesai | `src/app/api/tugas/route.ts`, `src/lib/queue/whatsapp-queue.ts` | `tests/integration/fase5-ortu-wa.test.ts` |
| **FR-WA-02** | P0 | Selesai | `src/workers/whatsapp.worker.ts`, `src/lib/whatsapp/adapter.ts` | `tests/unit/fase5-whatsapp.test.ts`, `tests/integration/fase5-ortu-wa.test.ts` |
| **FR-WA-03** | P0 | Selesai | `src/lib/queue/whatsapp-processor.ts`, `src/app/api/notifikasi/route.ts`, `src/components/notifikasi/NotifikasiMonitor.tsx` | `tests/integration/fase5-ortu-wa.test.ts` |
| **FR-WA-04** | P0 | Selesai | `src/lib/queue/whatsapp-queue.ts`, `src/lib/queue/whatsapp-processor.ts`, `src/app/api/notifikasi/[id]/retry/route.ts` | `tests/integration/fase5-ortu-wa.test.ts` |
| **FR-WA-05** | P0 | Selesai | `src/lib/queue/whatsapp-queue.ts`, `src/lib/queue/whatsapp-processor.ts`, `src/components/tu/AkunWaliManager.tsx` | `tests/integration/fase5-ortu-wa.test.ts` |
| **FR-WA-06** | P1 | Selesai | `src/app/api/tugas/[id]/route.ts`, `src/app/api/konfigurasi/notifikasi/route.ts`, `src/components/tu/NotifikasiConfigPanel.tsx` | `tests/integration/fase5-ortu-wa.test.ts` |

---

## 7. Panduan Singkat UAT & Peluncuran Bertahap

1. **Migrasi Data Awal:** Masuk sebagai `tu_umum`, buat Tahun Ajaran & Kelas, lalu unggah daftar siswa menggunakan fitur impor CSV/Excel di `/tu-umum/siswa`.
2. **Penetapan Kebijakan Sekolah:** Atur bobot nilai di `/tu-umum/bobot-nilai` dan kriteria kelulusan Saliha/Takhossus di `/tu-umum/tahfiz-kriteria`.
3. **Peluncuran Bertahap:** Uji coba 1–2 kelas perwalian terlebih dahulu (absensi, tabungan, nilai, setoran tahfiz, dan akun Orang Tua terpilih) sebelum dibuka untuk seluruh kelas.

Lihat [CATATAN_ASUMSI.md](CATATAN_ASUMSI.md) untuk daftar lengkap asumsi teknis dan Open Questions.
