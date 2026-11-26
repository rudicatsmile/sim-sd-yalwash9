# Catatan Asumsi & Open Questions — Sistem Informasi Sekolah (SMP Yalwash 9)

Dokumen ini merangkum seluruh **`[ASUMSI]`**, keputusan arsitektur/teknis yang diambil selama implementasi, serta daftar **Open Questions** dari [PRD.md](PRD.md) yang dapat dikonfirmasi atau diubah sekolah melalui halaman konfigurasi tanpa mengubah kode inti.

---

## 1. Daftar `[ASUMSI]` & Konfigurasi untuk Setiap Open Question PRD

| No | Open Question PRD | `[ASUMSI]` yang Diterapkan | Konfigurabilitas (Tidak Hardcoded) |
| :--- | :--- | :--- | :--- |
| **1** | Rumus pembobotan nilai mapel & penanganan komponen kosong | **`[ASUMSI]`** Bobot default: **Formatif 25%, Sumatif Harian 25%, STS 25%, SAS 25%** (total 100%). Komponen yang belum terisi di tengah semester memakai mode **`ABAIKAN_DAN_RENORMALISASI`** (rata-rata proporsional komponen yang sudah diisi), atau dapat diubah ke `HITUNG_NOL`. | Konfigurabel di tabel `BobotNilaiConfig` melalui menu TU Umum **Bobot & Kunci Nilai** (`/tu-umum/bobot-nilai`), per semester, jenjang, atau mapel spesifik. |
| **2** | Tugas & Jurnal ada di Guru Kelas dan Guru Bidang: digabung & bagaimana pembagiannya? | **`[ASUMSI]`** Disimpan pada tabel terpadu `Tugas` dan `Jurnal` dengan `pembuatId` + `peranPembuat`. Guru Kelas mengelola kelas perwaliannya (`kelas.waliKelasId`), Guru Bidang mengelola kombinasi `(kelasId, mapelId)` sesuai `JadwalMapel`. | Otomatis mengikuti penugasan wali kelas & `JadwalMapel` oleh TU Umum. |
| **3** | Batas wewenang Tabungan antara Guru Kelas dan TU Umum | **`[ASUMSI]`** Guru Kelas hanya membuat setoran baru (nominal positif) untuk kelas perwaliannya. TU Umum berwenang mengedit nominal dan mengisi `ceklisKesesuaian` untuk validasi; setiap perubahan TU Umum tercatat di `AuditLog` (`nilaiSebelum`, `nilaiSesudah`). | Tercatat penuh di `AuditLog` (`entitas = "Tabungan"`). |
| **4** | Pemicu notifikasi WhatsApp selain tugas | **`[ASUMSI]`** Rilis awal hanya memicu WhatsApp saat Tugas dibuat atau diperbarui (`FR-WA-06`). | Disimpan pada `NotifikasiConfig` (`triggerTugasBuat`, `triggerTugasUbah`, `triggerAbsensi`, `triggerPembayaran`, `triggerJurnal`, `maxRetries`, `waTemplateName`) di menu **Notifikasi WhatsApp** (`/tu-umum/notifikasi`). |
| **5** | Maksud "Info" di dashboard Orang Tua | **`[ASUMSI]`** Fitur pengumuman umum berada **Di Luar Lingkup** rilis awal (PRD §4.2), sehingga tidak dibangun pada rilis ini. | Dapat ditambahkan pada rilis pengembangan berikutnya bila disepakati. |
| **6** | Skala nilai & kriteria kelulusan ujian tahfiz (Saliha & Takhossus) | **`[ASUMSI]`** Skala nilai 0–100. Default Saliha: `Tajwid 25% + Tahfiz 35% + Fashohah 20% + Kelancaran 20%`, lulus jika `nilaiTotal >= 75`. Default Takhossus: pembelajaran = rata-rata 3 komponen; ujian = `Hafalan Surat 34% + Hafalan Doa 33% + Materi 33%`, lulus jika `nilaiTotal >= 75`. | Konfigurabel di tabel `KriteriaTahfizConfig` melalui menu TU Umum **Kriteria Kelulusan Tahfiz** (`/tu-umum/tahfiz-kriteria`), termasuk opsi batas minimum per komponen. |
| **7** | Cara pembuatan akun Orang Tua & relasi siswa | **`[ASUMSI]`** Akun Orang Tua dibuat oleh **TU Umum** (`FR-AUTH-04`, bukan registrasi mandiri publik) demi privasi data anak, disertai pengisian nomor WA, status persetujuan (`waConsent`), dan penautan `RelasiWaliSiswa`. | Dikelola di menu **Akun & Relasi Wali** (`/tu-umum/akun`). |
| **8** | Entitas santri vs siswa | **`[ASUMSI]`** Satu entitas tunggal `Siswa`; seluruh santri Saliha & Takhossus pada rilis awal adalah siswa terdaftar sekolah agar progres otomatis tersambung ke dashboard Orang Tua. | Terhubung langsung ke `Siswa.id`. |
| **9** | Pihak berwenang mengunci nilai akhir semester & peran "Admin TU" | **`[ASUMSI]`** Peran `TU_UMUM` bertindak sebagai Admin TU operasional yang mengelola akun non-Super Admin, konfigurasi bobot/tahfiz, dan penguncian semester (`TahunAjaran.nilaiTerkunci`). Peran `SUPER_ADMIN` mengelola penuh akun (termasuk Super Admin), konfigurasi, dan `AuditLog`, serta memantau seluruh modul operasional secara baca-saja tanpa melakukan mutasi operasional. | Dikelola di `/super-admin`, `/super-admin/audit-log`, `/tu-umum/akun`, dan `/tu-umum/bobot-nilai`. |
| **10** | Fitur ekspor PDF/Excel rekap | **`[ASUMSI]`** Sesuai PRD §4.2 (pencetakan rapor di luar lingkup) dan `FR-TU-05` (hanya impor CSV/Excel yang disyaratkan), ekspor PDF/Excel tidak dimasukkan ke rilis awal. | Siap ditambahkan di fase lanjutan bila diminta. |

---

## 2. Keputusan Teknis Utama

1. **Sesi & Keamanan:** Sesi cookie `HttpOnly`, `SameSite=Lax` bertanda tangan HMAC-SHA256 (`src/lib/auth/session.ts`) dengan pengecekan `statusAktif` ke MariaDB pada setiap permintaan API/halaman, hash kata sandi `bcryptjs` (cost 12), pembatasan percobaan login (5x gagal → kunci 15 menit via tabel `LoginAttempt`), dan validasi CSRF `Origin/Referer`. Flag cookie `Secure` aktif otomatis bila `NEXT_PUBLIC_APP_URL` menggunakan `https://`.
2. **Penyimpanan Berkas (`STORAGE_DRIVER`):** Abstraksi `FileStorage` (`src/lib/storage/storage.ts`) menggunakan `LocalFileStorage` (`./storage/uploads`) saat dev dan siap `S3CompatibleFileStorage` untuk production tanpa mengubah route `/api/tugas` atau `/api/files/[key]`.
3. **Antrean & Adaptor WhatsApp (`WHATSAPP_DRIVER`):** Tugas selalu disimpan ke MariaDB terlebih dahulu sebelum pembuatan antrean BullMQ/Redis (`src/lib/queue/whatsapp-queue.ts`). Produser Redis bersifat *fail-fast* (`connectTimeout: 800ms`) sehingga bila Redis tidak aktif, penyimpanan guru tidak pernah terblokir atau dibatalkan. Adaptor `WhatsAppAdapter` (`src/lib/whatsapp/adapter.ts`) memakai `MockWhatsAppAdapter` di development dan `MetaWhatsAppAdapter` untuk WhatsApp Business Cloud API resmi.

---

## 3. Open Questions yang Menunggu Konfirmasi Sekolah Sebelum Peluncuran Produksi

1. Penetapan resmi bobot komponen nilai per jenjang/mapel (`Formatif`, `Sumatif Harian`, `STS`, `SAS`) dan aturan komponen kosong (`ABAIKAN_DAN_RENORMALISASI` vs `HITUNG_NOL`).
2. Penetapan resmi KKM dan batas minimum per komponen ujian **Saliha** & **Takhossus**.
3. Konfirmasi apakah modul selain **Tugas** (mis. absensi tidak hadir/sakit atau validasi pembayaran) perlu diaktifkan di `NotifikasiConfig`.
4. Penyediaan kredensial **WhatsApp Business Platform** resmi (`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`) dan nama template pesan terdaftar (`waTemplateName`).
5. Daftar awal data siswa, kelas, mapel, dan jadwal dalam format `.csv`/`.xlsx` untuk migrasi data riil pada Fase 6 peluncuran bertahap.
