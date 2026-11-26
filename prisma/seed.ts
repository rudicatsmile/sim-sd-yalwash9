import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DAFTAR_114_SURAT } from "../src/lib/keagamaan/surat-data";

const prisma = new PrismaClient();

async function main() {
  const defaultPasswordHash = await bcrypt.hash("Password123!", 12);

  const superAdmin = await prisma.user.upsert({
    where: { username: "super_admin" },
    update: { nama: "Super Admin Aplikasi", peran: "SUPER_ADMIN", statusAktif: true },
    create: {
      username: "super_admin",
      passwordHash: defaultPasswordHash,
      nama: "Super Admin Aplikasi",
      peran: "SUPER_ADMIN",
      statusAktif: true,
    },
  });

  const tuUmum = await prisma.user.upsert({
    where: { username: "tu_umum" },
    update: {},
    create: {
      username: "tu_umum",
      nama: "Siti Aminah (TU Umum)",
      kontak: "081200000001",
      passwordHash: defaultPasswordHash,
      peran: "TU_UMUM",
      statusAktif: true,
    },
  });

  await prisma.user.upsert({
    where: { username: "tu_keuangan" },
    update: {},
    create: {
      username: "tu_keuangan",
      nama: "Rahmat Hidayat (TU Keuangan)",
      kontak: "081200000002",
      passwordHash: defaultPasswordHash,
      peran: "TU_KEUANGAN",
      statusAktif: true,
    },
  });

  const guruKelas = await prisma.user.upsert({
    where: { username: "guru_kelas_7a" },
    update: {},
    create: {
      username: "guru_kelas_7a",
      nama: "Ustadzah Nurul (Wali 7A)",
      kontak: "081200000003",
      passwordHash: defaultPasswordHash,
      peran: "GURU_KELAS",
      statusAktif: true,
    },
  });

  const guruBidang = await prisma.user.upsert({
    where: { username: "guru_bidang_mtk" },
    update: {},
    create: {
      username: "guru_bidang_mtk",
      nama: "Bapak Hendra (Guru MTK)",
      kontak: "081200000004",
      passwordHash: defaultPasswordHash,
      peran: "GURU_BIDANG",
      statusAktif: true,
    },
  });

  await prisma.user.upsert({
    where: { username: "tim_keagamaan" },
    update: {},
    create: {
      username: "tim_keagamaan",
      nama: "Ustadz Farhan (Tim Keagamaan)",
      kontak: "081200000005",
      passwordHash: defaultPasswordHash,
      peran: "TIM_KEAGAMAAN",
      statusAktif: true,
    },
  });

  const ortuAhmad = await prisma.user.upsert({
    where: { username: "ortu_ahmad" },
    update: {},
    create: {
      username: "ortu_ahmad",
      nama: "Bapak Abdullah (Wali Ahmad)",
      kontak: "6281200000006",
      passwordHash: defaultPasswordHash,
      peran: "ORANG_TUA",
      statusAktif: true,
      waConsent: true,
      waConsentAt: new Date(),
    },
  });

  const ortuBudi = await prisma.user.upsert({
    where: { username: "ortu_budi" },
    update: {},
    create: {
      username: "ortu_budi",
      nama: "Ibu Rina (Wali Budi)",
      kontak: "6281200000007",
      passwordHash: defaultPasswordHash,
      peran: "ORANG_TUA",
      statusAktif: true,
      waConsent: true,
      waConsentAt: new Date(),
    },
  });

  const tahunAktif = await prisma.tahunAjaran.upsert({
    where: { nama_semester: { nama: "2026/2027", semester: "GANJIL" } },
    update: { isAktif: true },
    create: {
      nama: "2026/2027",
      semester: "GANJIL",
      isAktif: true,
    },
  });

  const kelas7A = await prisma.kelas.upsert({
    where: { nama_tahunAjaranId: { nama: "7A", tahunAjaranId: tahunAktif.id } },
    update: { waliKelasId: guruKelas.id },
    create: {
      nama: "7A",
      jenjang: "7",
      tahunAjaranId: tahunAktif.id,
      waliKelasId: guruKelas.id,
    },
  });

  const kelas7B = await prisma.kelas.upsert({
    where: { nama_tahunAjaranId: { nama: "7B", tahunAjaranId: tahunAktif.id } },
    update: {},
    create: {
      nama: "7B",
      jenjang: "7",
      tahunAjaranId: tahunAktif.id,
    },
  });

  const siswaAhmad = await prisma.siswa.upsert({
    where: { nis: "2026001" },
    update: { kelasId: kelas7A.id },
    create: {
      nis: "2026001",
      nisn: "0091000001",
      nama: "Ahmad Fauzan",
      jenisKelamin: "L",
      tempatLahir: "Bandung",
      tanggalLahir: new Date("2013-05-12"),
      alamat: "Jl. Pesantren No. 10, Bandung",
      namaAyah: "Abdullah",
      namaIbu: "Khadijah",
      kelasId: kelas7A.id,
    },
  });

  const siswaFatimah = await prisma.siswa.upsert({
    where: { nis: "2026002" },
    update: { kelasId: kelas7A.id },
    create: {
      nis: "2026002",
      nisn: "0091000002",
      nama: "Fatimah Az-Zahra",
      jenisKelamin: "P",
      tempatLahir: "Bandung",
      tanggalLahir: new Date("2013-08-21"),
      alamat: "Jl. Pesantren No. 10, Bandung",
      namaAyah: "Abdullah",
      namaIbu: "Khadijah",
      kelasId: kelas7A.id,
    },
  });

  const siswaBudi = await prisma.siswa.upsert({
    where: { nis: "2026003" },
    update: { kelasId: kelas7B.id },
    create: {
      nis: "2026003",
      nisn: "0091000003",
      nama: "Budi Santoso",
      jenisKelamin: "L",
      tempatLahir: "Garut",
      tanggalLahir: new Date("2013-02-14"),
      alamat: "Jl. Merdeka No. 45",
      namaAyah: "Susilo",
      namaIbu: "Rina",
      kelasId: kelas7B.id,
    },
  });

  await prisma.relasiWaliSiswa.upsert({
    where: { userId_siswaId: { userId: ortuAhmad.id, siswaId: siswaAhmad.id } },
    update: {},
    create: { userId: ortuAhmad.id, siswaId: siswaAhmad.id, hubungan: "AYAH" },
  });

  await prisma.relasiWaliSiswa.upsert({
    where: { userId_siswaId: { userId: ortuAhmad.id, siswaId: siswaFatimah.id } },
    update: {},
    create: { userId: ortuAhmad.id, siswaId: siswaFatimah.id, hubungan: "AYAH" },
  });

  await prisma.relasiWaliSiswa.upsert({
    where: { userId_siswaId: { userId: ortuBudi.id, siswaId: siswaBudi.id } },
    update: {},
    create: { userId: ortuBudi.id, siswaId: siswaBudi.id, hubungan: "IBU" },
  });

  const mapelMtk = await prisma.mataPelajaran.upsert({
    where: { kode: "MTK-7" },
    update: {},
    create: { kode: "MTK-7", nama: "Matematika", jenjang: "7" },
  });

  await prisma.mataPelajaran.upsert({
    where: { kode: "BIN-7" },
    update: {},
    create: { kode: "BIN-7", nama: "Bahasa Indonesia", jenjang: "7" },
  });

  const existingJadwal = await prisma.jadwalMapel.findFirst({
    where: {
      mapelId: mapelMtk.id,
      kelasId: kelas7A.id,
      tahunAjaranId: tahunAktif.id,
      hari: "SENIN",
    },
  });

  if (!existingJadwal) {
    await prisma.jadwalMapel.create({
      data: {
        mapelId: mapelMtk.id,
        kelasId: kelas7A.id,
        tahunAjaranId: tahunAktif.id,
        guruId: guruBidang.id,
        hari: "SENIN",
        jamMulai: "07:30",
        jamSelesai: "08:50",
      },
    });
  }

  // Seed contoh Fase 2 (idempoten)
  const todayDate = new Date(new Date().toISOString().slice(0, 10));
  await prisma.absensi.upsert({
    where: { siswaId_tanggal: { siswaId: siswaAhmad.id, tanggal: todayDate } },
    update: {},
    create: {
      siswaId: siswaAhmad.id,
      kelasId: kelas7A.id,
      tanggal: todayDate,
      status: "HADIR",
      dicatatOlehId: guruKelas.id,
    },
  });

  const existingTabungan = await prisma.tabungan.findFirst({
    where: { siswaId: siswaAhmad.id },
  });
  if (!existingTabungan) {
    await prisma.tabungan.create({
      data: {
        siswaId: siswaAhmad.id,
        tanggal: todayDate,
        nominal: 25000,
        ceklisKesesuaian: true,
        catatan: "Setoran awal semester",
        dicatatOlehId: guruKelas.id,
        divalidasiOlehId: tuUmum.id,
        divalidasiPada: new Date(),
      },
    });
  }

  const existingTugas = await prisma.tugas.findFirst({
    where: { kelasId: kelas7A.id, mapelId: mapelMtk.id },
  });
  if (!existingTugas) {
    await prisma.tugas.create({
      data: {
        judul: "Latihan Bilangan Bulat",
        mapelId: mapelMtk.id,
        kelasId: kelas7A.id,
        tenggat: new Date(Date.now() + 2 * 86400000),
        instruksi: "Kerjakan soal halaman 12 nomor 1 sampai 5 di buku tulis.",
        pembuatId: guruBidang.id,
        peranPembuat: "GURU_BIDANG",
      },
    });
  }

  const existingJurnal = await prisma.jurnal.findFirst({
    where: { kelasId: kelas7A.id, tanggal: todayDate },
  });
  if (!existingJurnal) {
    await prisma.jurnal.create({
      data: {
        tanggal: todayDate,
        mapelId: mapelMtk.id,
        kelasId: kelas7A.id,
        bab: "Bab 1: Bilangan Bulat",
        kegiatan: "Penjelasan operasi penjumlahan dan pengurangan bilangan bulat.",
        pembuatId: guruBidang.id,
        peranPembuat: "GURU_BIDANG",
      },
    });
  }

  const tuKeuangan = await prisma.user.findUnique({ where: { username: "tu_keuangan" } });
  if (tuKeuangan) {
    const existingBayar = await prisma.pembayaran.findFirst({
      where: { siswaId: siswaAhmad.id, periode: "Juli 2026" },
    });
    if (!existingBayar) {
      await prisma.pembayaran.create({
        data: {
          siswaId: siswaAhmad.id,
          tahunAjaranId: tahunAktif.id,
          jenis: "SPP",
          periode: "Juli 2026",
          nominal: 350000,
          nominalTerbayar: 350000,
          status: "TERVALIDASI",
          dicatatOlehId: tuKeuangan.id,
          tervalidasiOlehId: tuKeuangan.id,
          tervalidasiPada: new Date(),
        },
      });
    }
  }

  console.log("Seed Fase 1 & 2 selesai. Admin TU:", tuUmum.username);

  // Seed Fase 3: Default BobotNilaiConfig & contoh nilai Matematika Ahmad Fauzan
  const existingBobot = await prisma.bobotNilaiConfig.findFirst({
    where: { tahunAjaranId: tahunAktif.id, jenjang: null, mapelId: null },
  });
  if (!existingBobot) {
    await prisma.bobotNilaiConfig.create({
      data: {
        tahunAjaranId: tahunAktif.id,
        bobotFormatif: 25,
        bobotSumatifHarian: 25,
        bobotSTS: 25,
        bobotSAS: 25,
        modeKomponenKosong: "ABAIKAN_DAN_RENORMALISASI",
        updatedById: tuUmum.id,
      },
    });
  }

  const existingFormatif = await prisma.nilaiFormatif.findFirst({
    where: { siswaId: siswaAhmad.id, mapelId: mapelMtk.id, tahunAjaranId: tahunAktif.id },
  });
  if (!existingFormatif) {
    await prisma.nilaiFormatif.create({
      data: {
        siswaId: siswaAhmad.id,
        mapelId: mapelMtk.id,
        tahunAjaranId: tahunAktif.id,
        tanggal: todayDate,
        bab: "Bab 1",
        subbab: "Bilangan Bulat",
        nilai: 88,
        guruId: guruBidang.id,
      },
    });
    await prisma.nilaiSumatifHarian.create({
      data: {
        siswaId: siswaAhmad.id,
        mapelId: mapelMtk.id,
        tahunAjaranId: tahunAktif.id,
        tanggal: todayDate,
        bab: "Bab 1",
        nilai: 90,
        guruId: guruBidang.id,
      },
    });
    await prisma.nilaiSTS.upsert({
      where: {
        siswaId_mapelId_tahunAjaranId: {
          siswaId: siswaAhmad.id,
          mapelId: mapelMtk.id,
          tahunAjaranId: tahunAktif.id,
        },
      },
      update: {},
      create: {
        siswaId: siswaAhmad.id,
        mapelId: mapelMtk.id,
        tahunAjaranId: tahunAktif.id,
        nilai: 86,
        guruId: guruBidang.id,
      },
    });
    await prisma.nilaiSAS.upsert({
      where: {
        siswaId_mapelId_tahunAjaranId: {
          siswaId: siswaAhmad.id,
          mapelId: mapelMtk.id,
          tahunAjaranId: tahunAktif.id,
        },
      },
      update: {},
      create: {
        siswaId: siswaAhmad.id,
        mapelId: mapelMtk.id,
        tahunAjaranId: tahunAktif.id,
        nilai: 92,
        guruId: guruBidang.id,
      },
    });
    await prisma.nilaiMapel.upsert({
      where: {
        siswaId_mapelId_tahunAjaranId: {
          siswaId: siswaAhmad.id,
          mapelId: mapelMtk.id,
          tahunAjaranId: tahunAktif.id,
        },
      },
      update: {},
      create: {
        siswaId: siswaAhmad.id,
        mapelId: mapelMtk.id,
        tahunAjaranId: tahunAktif.id,
        rataFormatif: 88,
        rataSumatifHarian: 90,
        nilaiSTS: 86,
        nilaiSAS: 92,
        nilaiAkhir: 89,
        bobotDipakaiJson: {
          bobotFormatif: 25,
          bobotSumatifHarian: 25,
          bobotSTS: 25,
          bobotSAS: 25,
          modeKomponenKosong: "ABAIKAN_DAN_RENORMALISASI",
        },
      },
    });
  }

  console.log("Seed Fase 3 selesai.");

  // Seed Fase 4: 114 Surat Al-Qur'an, Kriteria Tahfiz, dan contoh Setoran & Ujian
  for (const sr of DAFTAR_114_SURAT) {
    await prisma.referensiSurat.upsert({
      where: { nomorSurat: sr.nomorSurat },
      update: { namaSurat: sr.namaSurat, jumlahAyat: sr.jumlahAyat, juzTerkait: sr.juzTerkait },
      create: sr,
    });
  }

  await prisma.kriteriaTahfizConfig.upsert({
    where: { program: "SALIHA" },
    update: {},
    create: {
      program: "SALIHA",
      bobotKomponenJson: {
        bobotTajwid: 25,
        bobotTahfiz: 35,
        bobotFashohah: 20,
        bobotKelancaran: 20,
      },
      nilaiMinimumLulus: 75,
      updatedById: tuUmum.id,
    },
  });

  await prisma.kriteriaTahfizConfig.upsert({
    where: { program: "TAKHOSSUS" },
    update: {},
    create: {
      program: "TAKHOSSUS",
      bobotKomponenJson: {
        bobotHafalanSurat: 34,
        bobotHafalanDoa: 33,
        bobotMateriTakhossus: 33,
      },
      nilaiMinimumLulus: 75,
      updatedById: tuUmum.id,
    },
  });

  const timKeagamaan = await prisma.user.findUnique({ where: { username: "tim_keagamaan" } });
  const suratAnNaba = await prisma.referensiSurat.findUnique({ where: { nomorSurat: 78 } });
  if (timKeagamaan && suratAnNaba) {
    const existingSetoran = await prisma.setoranSaliha.findFirst({
      where: { siswaId: siswaAhmad.id },
    });
    if (!existingSetoran) {
      await prisma.setoranSaliha.create({
        data: {
          siswaId: siswaAhmad.id,
          tanggal: todayDate,
          juz: 30,
          suratId: suratAnNaba.id,
          ayatMulai: 1,
          ayatBerhenti: 20,
          musyrifId: timKeagamaan.id,
          musyrifNama: timKeagamaan.nama,
          catatan: "Lancar dengan perbaikan mad wajib",
        },
      });
    }

    const existingUjianSaliha = await prisma.ujianTahfizSaliha.findFirst({
      where: { siswaId: siswaAhmad.id },
    });
    if (!existingUjianSaliha) {
      await prisma.ujianTahfizSaliha.create({
        data: {
          siswaId: siswaAhmad.id,
          tanggal: todayDate,
          juz: 30,
          pengujiId: timKeagamaan.id,
          pengujiNama: timKeagamaan.nama,
          tajwid: 84,
          tahfiz: 88,
          fashohah: 82,
          kelancaran: 86,
          nilaiTotal: 85.4,
          statusLulus: "LULUS",
          kriteriaDipakaiJson: {
            bobotTajwid: 25,
            bobotTahfiz: 35,
            bobotFashohah: 20,
            bobotKelancaran: 20,
            nilaiMinimumLulus: 75,
          },
        },
      });
    }
  }

  console.log("Seed Fase 4 selesai (114 surat & kriteria tahfiz).");

  // Seed Fase 5: NotifikasiConfig, contoh pembayaran belum tervalidasi, dan contoh log notifikasi
  const existingNotifCfg = await prisma.notifikasiConfig.findFirst();
  if (!existingNotifCfg) {
    await prisma.notifikasiConfig.create({
      data: {
        triggerTugasBuat: true,
        triggerTugasUbah: true,
        triggerAbsensi: false,
        triggerPembayaran: false,
        triggerJurnal: false,
        waTemplateName: "info_tugas_siswa",
        maxRetries: 3,
        updatedById: tuUmum.id,
      },
    });
  }

  if (tuKeuangan) {
    const existingPendingBayar = await prisma.pembayaran.findFirst({
      where: { siswaId: siswaAhmad.id, periode: "Agustus 2026" },
    });
    if (!existingPendingBayar) {
      await prisma.pembayaran.create({
        data: {
          siswaId: siswaAhmad.id,
          tahunAjaranId: tahunAktif.id,
          jenis: "SPP",
          periode: "Agustus 2026",
          nominal: 350000,
          nominalTerbayar: 350000,
          status: "LUNAS",
          catatan: "Menunggu validasi TU Keuangan (belum tampil ke Orang Tua)",
          dicatatOlehId: tuKeuangan.id,
        },
      });
    }
  }

  const seededTugas = await prisma.tugas.findFirst({
    where: { kelasId: kelas7A.id, mapelId: mapelMtk.id },
  });
  if (seededTugas) {
    const existingNotif = await prisma.notifikasi.findFirst({
      where: { tugasId: seededTugas.id, penerimaUserId: ortuAhmad.id },
    });
    if (!existingNotif) {
      await prisma.notifikasi.create({
        data: {
          tipe: "TUGAS",
          tugasId: seededTugas.id,
          siswaId: siswaAhmad.id,
          penerimaUserId: ortuAhmad.id,
          nomorTujuan: "6281200000006",
          persetujuanSnapshot: true,
          payloadJson: {
            templateName: "info_tugas_siswa",
            parameters: ["Ahmad Fauzan", "Matematika", seededTugas.judul],
          },
          messageId: "wamid.mock_seed_001",
          status: "TERKIRIM",
          jumlahPercobaan: 1,
          dikirimPada: new Date(),
        },
      });
    }
  }

  console.log("Seed Fase 5 selesai.");
}

main()
  .catch((e) => {
    console.error("Seed gagal:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
