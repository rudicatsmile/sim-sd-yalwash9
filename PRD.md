# PRD: Sistem Informasi Sekolah

Product Requirements Document, versi 1.0 (Draft untuk validasi kebutuhan bisnis). Sumber: flowchart sistem sekolah (8 slide) dan dokumen Rancangan Aplikasi Sistem Informasi Sekolah.

## 1. Ringkasan Eksekutif

Sistem Informasi Sekolah adalah aplikasi web terpadu yang mengelola administrasi, kegiatan kelas, penilaian, program keagamaan/tahfiz, keuangan siswa, dan pemantauan orang tua. Aplikasi melayani lima peran: Admin TU (TU Umum dan TU Keuangan), Guru Kelas, Guru Bidang, Tim Keagamaan, dan Orang Tua.

Prinsip utama: data diinput sekali oleh petugas yang berwenang di modul operasional, lalu menjadi sumber tunggal untuk rekap nilai dan dashboard Orang Tua. Notifikasi WhatsApp dipisahkan dari proses penyimpanan agar kegagalan pengiriman tidak pernah menghilangkan data.

## 2. Latar Belakang dan Masalah

Proses pencatatan di sekolah umumnya terpisah-pisah: absensi, tabungan, nilai, setoran hafalan, dan pembayaran dicatat di media berbeda. Akibatnya rekap nilai lambat, data tidak konsisten, dan orang tua sulit memantau perkembangan anak secara berkala.

Aplikasi ini menyatukan pencatatan tersebut dalam satu sistem dengan hak akses per peran, sehingga guru dan petugas bekerja pada data yang sama dan orang tua mendapat informasi yang transparan.

## 3. Tujuan dan Metrik Keberhasilan

### 3.1 Tujuan Produk

1. Menyediakan data master siswa dan mata pelajaran yang tunggal dan tervalidasi.
2. Mempercepat pencatatan harian guru (absensi, tabungan, tugas, jurnal, nilai).
3. Menghitung nilai mata pelajaran dan nilai tahfiz secara otomatis dan konsisten.
4. Memberi orang tua akses baca-saja ke perkembangan anak.
5. Mengirim notifikasi tugas lewat WhatsApp secara andal dan terlacak.

### 3.2 Metrik Keberhasilan (usulan, perlu disepakati)

- Minimal 90% guru aktif menginput absensi harian lewat aplikasi dalam 1 bulan setelah peluncuran.
- Minimal 70% orang tua aktif login minimal sekali per bulan.
- Waktu rekap nilai mata pelajaran per kelas turun dari proses manual menjadi otomatis (di bawah 1 menit setelah semua nilai diinput).
- Tingkat keberhasilan pengiriman notifikasi WhatsApp minimal 95% (setelah retry).
- Tidak ada kehilangan data akibat kegagalan notifikasi (0 insiden).

## 4. Ruang Lingkup

### 4.1 Dalam Lingkup (In Scope)

- Login, validasi akun, identifikasi peran, dan kontrol akses per peran.
- Modul Administrasi TU: data siswa, mata pelajaran dan jadwal, edit tabungan, progres pembayaran.
- Modul Guru Kelas: absensi, tabungan, tugas, jurnal mengajar.
- Modul Guru Bidang: tugas, jurnal, penilaian.
- Modul Penilaian dan rekap nilai mata pelajaran.
- Modul Tim Keagamaan: program Saliha dan Takhossus (setoran, ujian, nilai pembelajaran).
- Dashboard Orang Tua (baca-saja).
- Notifikasi WhatsApp untuk tugas, dengan antrean, status, dan retry.

### 4.2 Di Luar Lingkup (Out of Scope) Rilis Awal

- Pembayaran online (payment gateway). Pembayaran hanya dicatat dan divalidasi oleh TU Keuangan.
- Pencetakan rapor final dan template rapor resmi (hanya rekap nilai mata pelajaran).
- Aplikasi mobile native. Antarmuka web harus responsif.
- Fitur pengumuman/informasi umum (kata "Info" di diagram belum dijelaskan, lihat Open Questions).
- Penggajian guru, perpustakaan, inventaris, dan PPDB.

## 5. Peran Pengguna dan Hak Akses

### 5.1 Persona

- **Super Admin:** administrator aplikasi yang memiliki akses pantau baca-saja ke seluruh fitur operasional (seluruh kelas, mapel, dan siswa) serta pengelola penuh akun pengguna (termasuk Super Admin lain), konfigurasi sistem, dan log audit (`AuditLog`).
- **TU Umum:** mengelola data master siswa, mata pelajaran, jadwal, akun non-Super Admin, konfigurasi bobot/tahfiz/notifikasi, dan koreksi tabungan.
- **TU Keuangan:** mencatat dan memvalidasi progres pembayaran SPP dan daftar ulang.
- **Guru Kelas:** wali kelas yang mencatat absensi, tabungan, tugas, dan jurnal.
- **Guru Bidang:** guru mata pelajaran yang mengelola tugas, jurnal, dan penilaian.
- **Tim Keagamaan:** pengelola program Saliha dan Takhossus (musyrif, penguji, pengajar).
- **Orang Tua/Wali:** pemantau data anak, baca-saja.

### 5.2 Matriks Hak Akses

| Modul / Data              | Super Admin | TU Umum       | TU Keuangan | Guru Kelas | Guru Bidang | Tim Keagamaan | Orang Tua            |
| ------------------------- | ----------- | ------------- | ----------- | ---------- | ----------- | ------------- | -------------------- |
| Data siswa                | Lihat       | Kelola        | Lihat       | Lihat      | Lihat       | Lihat         | Lihat (anak sendiri) |
| Mata pelajaran dan jadwal | Lihat       | Kelola        | -           | Lihat      | Lihat       | -             | -                    |
| Tabungan                  | Lihat       | Edit/validasi | -           | Input      | -           | -             | Lihat (anak sendiri) |
| Pembayaran                | Lihat       | -             | Kelola      | -          | -           | -             | Lihat (anak sendiri) |
| Absensi                   | Lihat       | -             | -           | Kelola     | -           | -             | Lihat (anak sendiri) |
| Tugas dan jurnal          | Lihat       | -             | -           | Kelola     | Kelola      | -             | Lihat (anak sendiri) |
| Penilaian mapel           | Lihat       | -             | -           | -          | Kelola      | -             | Lihat (anak sendiri) |
| Setoran dan ujian tahfiz  | Lihat       | -             | -           | -          | -           | Kelola        | Lihat (anak sendiri) |
| Akun, konfigurasi & audit | Kelola      | Kelola*       | -           | -          | -           | -             | -                    |

*\*TU Umum hanya mengelola akun non-Super Admin serta konfigurasi bobot nilai, kriteria tahfiz, dan notifikasi; hanya Super Admin yang mengelola akun Super Admin dan membaca AuditLog.*

## 6. Asumsi dan Dependensi

- Sekolah menyediakan data awal siswa, kelas, dan mata pelajaran untuk migrasi (CSV/Excel).
- Nomor WhatsApp orang tua dikumpulkan bersama persetujuan penerima notifikasi.
- Sekolah memiliki atau akan mendaftarkan akun WhatsApp Business Platform/API resmi.
- Aturan pembobotan nilai dan kriteria kelulusan tahfiz akan ditetapkan sekolah sebelum modul terkait diselesaikan.
- Satu orang tua dapat terhubung ke lebih dari satu siswa (kakak-adik).

## 7. Kebutuhan Fungsional

Setiap kebutuhan diberi ID (FR) dan kriteria penerimaan (AC) ringkas. Prioritas: P0 wajib untuk rilis awal, P1 penting, P2 pengembangan lanjutan.

### 7.1 Autentikasi dan Otorisasi

**FR-AUTH-01 (P0) Login.** Pengguna login dengan kredensial akun. AC: akun valid diarahkan ke dashboard sesuai peran; akun tidak valid ditolak dengan pesan jelas; percobaan gagal berulang dibatasi.

**FR-AUTH-02 (P0) Kontrol akses berbasis peran (RBAC).** Setiap halaman dan endpoint memeriksa peran. AC: pengguna tidak dapat membuka modul di luar haknya, baik lewat menu maupun URL langsung.

**FR-AUTH-03 (P0) Relasi wali-siswa.** Akun Orang Tua terhubung ke satu atau lebih siswa. AC: Orang Tua hanya melihat data siswa yang terhubung; akun tanpa relasi valid tidak dapat melihat data.

**FR-AUTH-04 (P1) Manajemen akun.** Admin TU dan Super Admin membuat, menonaktifkan, dan mereset kata sandi akun. AC: akun nonaktif tidak dapat login; TU Umum tidak dapat membuat atau mengubah akun Super Admin.

**FR-AUTH-05 (P1) Super Admin & Pemantauan Lintas Modul.** Super Admin dapat mengakses seluruh modul operasional dalam mode baca-saja serta mengelola akun Super Admin, konfigurasi sistem, dan log audit (`AuditLog`). AC: seluruh endpoint baca semua modul dan `/api/admin/audit-log` dapat diakses Super Admin; endpoint mutasi operasional tetap menolak Super Admin (`403`); peran lain ditolak pada `/super-admin` dan `/api/admin/audit-log`.

### 7.2 Modul Administrasi TU

**FR-TU-01 (P0) Input data siswa.** Field: NIS/NISN, nama, jenis kelamin, tempat dan tanggal lahir, alamat, nama ayah, nama ibu. AC: validasi kelengkapan field wajib sebelum simpan; NIS/NISN unik; data tersimpan menjadi data master yang tersedia di modul lain.

**FR-TU-02 (P0) Input mata pelajaran dan jadwal.** Field: nama mapel, jenjang, jadwal mapel per kelas. AC: validasi mapel dan jadwal (tidak bentrok pada kelas yang sama); data tersimpan dan dapat dipilih guru.

**FR-TU-03 (P0) Edit tabungan.** TU Umum mengedit nominal dan mengisi ceklis kesesuaian. AC: sistem memvalidasi tabungan sebelum simpan; setiap perubahan tercatat (siapa, kapan, nilai sebelum dan sesudah).

**FR-TU-04 (P0) Progres pembayaran.** TU Keuangan menginput progres SPP dan daftar ulang per siswa, lalu memvalidasinya. AC: status pembayaran (belum, sebagian, lunas, tervalidasi) tersimpan; hanya pembayaran tervalidasi yang tampil di dashboard Orang Tua.

**FR-TU-05 (P1) Impor data.** Impor data siswa dari CSV/Excel dengan laporan baris gagal. AC: baris valid tersimpan, baris tidak valid dilaporkan beserta alasannya.

### 7.3 Modul Guru Kelas

**FR-GK-01 (P0) Dashboard kelas.** Pintu masuk ke absensi, tabungan, tugas, dan jurnal untuk kelas yang diampu.

**FR-GK-02 (P0) Absensi.** Guru memilih tanggal dan menetapkan status tiap siswa: Hadir, Izin, atau Sakit. AC: satu status per siswa per tanggal; sistem menghitung jumlah kehadiran; data dapat diedit oleh guru kelas yang sama dengan jejak perubahan.

**FR-GK-03 (P0) Tabungan.** Guru menginput tanggal dan nominal per siswa. AC: nominal positif; riwayat tersimpan kronologis; tampil di dashboard Orang Tua.

**FR-GK-04 (P0) Tugas.** Guru menginput judul, mapel, tenggat, instruksi, dan media/dokumen. AC: validasi field wajib; tugas tersimpan lebih dulu, lalu notifikasi WhatsApp masuk antrean (lihat FR-WA).

**FR-GK-05 (P0) Jurnal mengajar.** Guru menginput tanggal, mapel, bab, kegiatan, dan kejadian luar biasa. AC: jurnal tersimpan dan tampil sebagai jurnal hari ini di dashboard Orang Tua.

### 7.4 Modul Guru Bidang

**FR-GB-01 (P0) Dashboard Guru Bidang.** Menampilkan mapel dan kelas yang diampu.

**FR-GB-02 (P0) Tugas dan jurnal.** Sama dengan FR-GK-04 dan FR-GK-05, terbatas pada mapel dan kelas yang diampu.

**FR-GB-03 (P0) Pemilihan jenis nilai.** Guru memilih Formatif atau Sumatif. Formatif mengarah ke input nilai formatif harian; Sumatif mengarah ke Sumatif Harian dan/atau STS dan SAS.

### 7.5 Modul Penilaian dan Rekap Nilai

**FR-NL-01 (P0) Nilai formatif.** Input tanggal, bab, subbab, dan nilai. AC: skala nilai valid (mis. 0-100); rata-rata formatif dihitung otomatis.

**FR-NL-02 (P0) Nilai sumatif harian.** Input tanggal, bab, dan nilai. AC: rata-rata sumatif harian dihitung otomatis.

**FR-NL-03 (P0) Nilai STS dan SAS.** Input nilai Sumatif Tengah Semester dan Sumatif Akhir Semester per siswa per mapel.

**FR-NL-04 (P0) Rekap nilai mapel.** Sistem menggabungkan rata-rata formatif, rata-rata sumatif harian, STS, dan SAS sesuai bobot, lalu menyimpan Nilai Mata Pelajaran. AC: bobot dapat dikonfigurasi oleh admin; komponen yang belum terisi ditangani sesuai aturan yang disepakati; hasil dihitung ulang otomatis saat nilai berubah.

**FR-NL-05 (P1) Konfigurasi pembobotan.** Admin mengatur bobot per komponen, per jenjang atau mapel. AC: total bobot 100%; perubahan bobot tidak mengubah hasil periode yang sudah dikunci.

### 7.6 Modul Tim Keagamaan / Tahfiz

**FR-KG-01 (P0) Pilih program.** Dashboard Keagamaan meminta pengguna memilih Saliha atau Takhossus, lalu memilih Setoran atau Ujian.

**Program Saliha**

**FR-KG-02 (P0) Input setoran Saliha.** Field: tanggal, nama santri, juz, surat, ayat mulai, ayat berhenti, musyrif, catatan. AC: ayat berhenti tidak kurang dari ayat mulai dan sesuai jumlah ayat surat; setoran tersimpan dan memperbarui progres hafalan.

**FR-KG-03 (P0) Ujian tahfiz Saliha.** Field: tanggal, santri, penguji, juz, serta nilai tajwid, tahfiz, fashohah, dan kelancaran. AC: sistem menghitung nilai total, menetapkan status lulus atau tidak lulus berdasarkan kriteria yang dikonfigurasi, lalu menyimpan hasil.

**Program Takhossus**

**FR-KG-04 (P0) Nilai pembelajaran Takhossus.** Field: tanggal, formatif harian, sumatif harian, progres bacaan. AC: data tersimpan dan terhitung dalam nilai total.

**FR-KG-05 (P0) Ujian Takhossus.** Field: tanggal, hafalan surat, hafalan doa, materi takhossus. AC: sistem menghitung nilai total dan menyimpan hasil.

### 7.7 Dashboard Orang Tua

**FR-OT-01 (P0) Login dan validasi relasi.** Lihat FR-AUTH-01 dan FR-AUTH-03.

**FR-OT-02 (P0) Tampilan baca-saja.** Tidak ada aksi ubah data di dashboard ini.

**FR-OT-03 (P0) Konten dashboard.** Menampilkan nilai siswa dan nilai mapel, progres hafalan dan surat, tugas hari ini, jurnal hari ini, riwayat tabungan, dan riwayat pembayaran. AC: data selalu bersumber dari data operasional yang sudah tersimpan; jika orang tua punya lebih dari satu anak, tersedia pemilih anak.

**FR-OT-04 (P1) Kehadiran.** Menampilkan rekap absensi anak (hasil absensi menjadi data yang dapat ditampilkan menurut diagram modul Guru Kelas).

### 7.8 Notifikasi WhatsApp

**FR-WA-01 (P0) Pemisahan simpan dan kirim.** Data disimpan ke database terlebih dahulu; pembuatan antrean notifikasi terjadi sesudahnya. AC: kegagalan pengiriman tidak membatalkan atau menghapus data yang tersimpan.

**FR-WA-02 (P0) Antrean dan pengiriman.** Notifikasi dikirim lewat WhatsApp Business Platform/API resmi secara asinkron (background job). AC: pengiriman tidak memblokir proses simpan di layar guru.

**FR-WA-03 (P0) Pencatatan status.** Sistem mencatat message ID, waktu, dan status (menunggu, terkirim, gagal) per pesan.

**FR-WA-04 (P0) Retry.** Pengiriman gagal diulang otomatis dengan jeda bertahap dan batas maksimum percobaan; setelah batas, status akhir menjadi gagal dan dapat dilihat guru atau admin.

**FR-WA-05 (P0) Persetujuan dan nomor tujuan.** Sistem menyimpan nomor tujuan dan persetujuan penerima; pesan hanya dikirim ke penerima yang sudah setuju.

**FR-WA-06 (P1) Template pesan.** Gunakan template pesan terdaftar bila diwajibkan platform. Rilis awal hanya memicu notifikasi saat tugas dibuat atau diperbarui.

## 8. Aturan Bisnis

1. NIS/NISN siswa bersifat unik.
2. Satu siswa hanya memiliki satu status absensi per tanggal.
3. Orang Tua hanya dapat melihat data siswa yang terhubung dengan akunnya.
4. Pembayaran hanya tampil ke Orang Tua setelah divalidasi TU Keuangan.
5. Perubahan tabungan oleh TU Umum harus meninggalkan jejak audit.
6. Nilai mata pelajaran = gabungan rata-rata formatif, rata-rata sumatif harian, STS, dan SAS menurut bobot yang dikonfigurasi sekolah.
7. Nilai total ujian tahfiz dan kelulusan mengikuti kriteria yang dikonfigurasi (belum ditetapkan).
8. Kegagalan notifikasi WhatsApp tidak boleh memengaruhi data operasional.
9. Guru hanya mengelola kelas dan mapel yang ditugaskan kepadanya.

## 9. Model Data (Entitas Utama)

- **User:** id, nama, kontak, peran, status aktif.
- **Siswa:** NIS, NISN, nama, jenis kelamin, tempat lahir, tanggal lahir, alamat, nama ayah, nama ibu, kelas.
- **RelasiWaliSiswa:** user (orang tua), siswa, hubungan.
- **Kelas** dan **TahunAjaran/Semester**.
- **MataPelajaran:** nama, jenjang. **JadwalMapel:** mapel, kelas, hari, jam, guru.
- **Absensi:** siswa, tanggal, status (Hadir/Izin/Sakit), dicatat oleh.
- **Tabungan:** siswa, tanggal, nominal, ceklis kesesuaian, dicatat/diubah oleh.
- **Pembayaran:** siswa, jenis (SPP/Daftar Ulang), nominal, status, tervalidasi oleh.
- **Tugas:** judul, mapel, kelas, tenggat, instruksi, media, pembuat.
- **Jurnal:** tanggal, mapel, kelas, bab, kegiatan, kejadian luar biasa, pembuat.
- **NilaiFormatif, NilaiSumatifHarian, NilaiSTS, NilaiSAS:** siswa, mapel, tanggal/bab, nilai.
- **NilaiMapel:** siswa, mapel, semester, nilai akhir, bobot yang dipakai.
- **Program** (Saliha/Takhossus), **Setoran**, **UjianTahfiz**, **NilaiPembelajaranTakhossus**, **UjianTakhossus**.
- **Notifikasi:** tipe, referensi tugas, nomor tujuan, persetujuan, message ID, status, jumlah percobaan, waktu.
- **AuditLog:** pengguna, aksi, entitas, nilai sebelum/sesudah, waktu.

## 10. Kebutuhan Non-Fungsional

- **Keamanan:** kata sandi di-hash, HTTPS wajib, proteksi CSRF/XSS/SQL injection, pembatasan percobaan login, RBAC di sisi server.
- **Privasi:** data siswa adalah data anak; akses dibatasi per peran dan relasi, nomor telepon dan persetujuan disimpan aman, serta ada jejak audit untuk perubahan data sensitif.
- **Kinerja:** halaman utama termuat di bawah 3 detik pada jaringan seluler normal; rekap nilai satu kelas dihitung di bawah 5 detik.
- **Ketersediaan:** target 99% pada jam sekolah; backup basis data harian dengan uji pemulihan berkala.
- **Skalabilitas:** mendukung minimal 1.000 siswa dan 3.000 pengguna terdaftar pada rilis awal, dengan arsitektur yang dapat ditingkatkan.
- **Kegunaan:** antarmuka responsif (ponsel, tablet, desktop), bahasa Indonesia, alur input guru dioptimalkan untuk ponsel.
- **Keandalan:** transaksi basis data untuk simpan nilai dan rekap; antrean notifikasi tahan restart server.
- **Observabilitas:** log aplikasi, pelacakan galat, dan dashboard status antrean notifikasi.

## 11. Kebutuhan UI/UX

- Setelah login, setiap peran melihat dashboard sendiri dengan menu terbatas pada modulnya.
- Form input memakai validasi langsung (inline) dan pesan galat berbahasa Indonesia.
- Input absensi dan nilai berbentuk tabel massal per kelas agar cepat diisi.
- Dashboard Orang Tua berupa kartu ringkas (nilai, hafalan, tugas hari ini, jurnal hari ini, tabungan, pembayaran) dengan pemilih anak.
- Setelah simpan tugas, tampil status notifikasi (menunggu, terkirim, gagal) dengan opsi kirim ulang manual untuk status gagal.
- Konfirmasi sebelum menghapus atau mengubah data penting.

## 12. Rekomendasi Arsitektur dan Teknologi

Bagian ini adalah usulan awal untuk dikonfirmasi tim pengembang.

- **Pola:** aplikasi web monolit modular dengan satu modul per domain (TU, kelas, penilaian, tahfiz, orang tua, notifikasi).
- **Frontend:** web responsif berbasis framework Next.JS, shadcn/ui, NextAuth.js, React Hook Form, Zod, TanStack Table.
- **Backend:** REST API Next.JS dengan otorisasi berbasis peran.
- **Basis data:** relasional database MariaDB dengan migrasi skema dan kunci asing.
- **Antrean dan job:** queue worker (mis. Redis) untuk pengiriman WhatsApp dan retry.
- **Penyimpanan berkas:** object storage untuk media tugas.
- **Integrasi:** WhatsApp Business Platform/API resmi lewat layanan adaptor terpisah di dalam backend.

## 13. Rencana Rilis Bertahap

**Fase 1 (fondasi):** autentikasi, RBAC, data siswa, mata pelajaran dan jadwal, relasi wali-siswa, impor data.

**Fase 2 (operasional kelas):** absensi, tabungan, tugas, jurnal, edit tabungan, progres pembayaran.

**Fase 3 (penilaian):** nilai formatif, sumatif harian, STS, SAS, konfigurasi bobot, dan rekap nilai mapel.

**Fase 4 (keagamaan):** program Saliha dan Takhossus, setoran, ujian, dan nilai total.

**Fase 5 (orang tua dan notifikasi):** dashboard Orang Tua, antrean dan pengiriman WhatsApp, pencatatan status, retry.

**Fase 6 (stabilisasi):** uji penerimaan pengguna (UAT), pelatihan guru dan TU, migrasi data, peluncuran bertahap per kelas.

## 14. Risiko dan Mitigasi

| Risiko                                           | Dampak                          | Mitigasi                                                                                    |
| ------------------------------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------- |
| Aturan pembobotan dan kelulusan belum ditetapkan | Rekap nilai tertunda atau salah | Bobot dan kriteria dibuat konfigurabel; tetapkan keputusan sekolah sebelum Fase 3 dan 4     |
| Persetujuan WhatsApp dan template belum siap     | Notifikasi tidak dapat dikirim  | Daftarkan akun WhatsApp Business lebih awal; sediakan fallback notifikasi di dalam aplikasi |
| Guru kesulitan mengadopsi aplikasi               | Data tidak lengkap              | Form input cepat, pelatihan, dan peluncuran bertahap                                        |
| Data awal siswa tidak bersih                     | Duplikasi dan data salah        | Impor dengan validasi dan laporan galat                                                     |
| Tumpang tindih peran (tugas, jurnal, tabungan)   | Konflik data                    | Tetapkan batas wewenang di Open Questions sebelum desain final                              |
| Kebocoran data anak                              | Risiko privasi dan reputasi     | RBAC ketat, audit log, HTTPS, dan pembatasan akses orang tua                                |

## 15. Open Questions

1. Rumus pembobotan nilai mata pelajaran (bobot formatif, sumatif harian, STS, SAS) dan penanganan komponen yang kosong.
2. Tugas dan jurnal ada di Guru Kelas dan Guru Bidang: apakah data digabung, dan bagaimana pembagian kelas dan mapelnya?
3. Tabungan diinput Guru Kelas tetapi diedit dan divalidasi TU Umum: apa batas wewenang masing-masing?
4. Selain tugas, apakah absensi, pembayaran, atau jurnal juga memicu notifikasi WhatsApp?
5. Apa maksud "Info" di dashboard Orang Tua pada diagram utama? Apakah perlu fitur pengumuman?
6. Skala nilai dan kriteria kelulusan ujian tahfiz (Saliha) dan ujian Takhossus.
7. Bagaimana akun Orang Tua dibuat dan dihubungkan ke siswa (dibuat TU, atau registrasi mandiri dengan verifikasi)?
8. Apakah santri dan siswa adalah entitas yang sama, atau ada santri yang bukan siswa sekolah?
9. Siapa yang berwenang mengunci nilai pada akhir semester?
10. Apakah dibutuhkan fitur ekspor (PDF/Excel) untuk rekap nilai, absensi, dan pembayaran?

## 15. Akses ke database 
user : root
password :
database : smp_yalwash9_db
