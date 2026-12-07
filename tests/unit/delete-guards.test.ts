import { describe, expect, it } from "vitest";
import { formatDeleteBlockingReasons } from "@/lib/validators/delete-guards";
import { canUserDeleteTugasOrJurnal } from "@/lib/rbac/tugas-jurnal-auth";
import { updateUserSchema } from "@/lib/validators/fase1";

describe("delete-guards helper", () => {
  it("mengembalikan null ketika seluruh relasi bernilai nol", () => {
    const msg = formatDeleteBlockingReasons('Mata pelajaran "IPS"', [
      { count: 0, label: "jadwal pelajaran" },
      { count: 0, label: "tugas siswa" },
      { count: 0, label: "jurnal mengajar" },
    ]);
    expect(msg).toBeNull();
  });

  it("memformat satu alasan relasi penghalang dengan rapi", () => {
    const msg = formatDeleteBlockingReasons('Mata pelajaran "Matematika"', [
      { count: 0, label: "jadwal pelajaran" },
      { count: 2, label: "tugas siswa" },
      { count: 0, label: "jurnal mengajar" },
    ]);
    expect(msg).toBe(
      'Mata pelajaran "Matematika" tidak dapat dihapus karena masih digunakan pada 2 tugas siswa. Hapus atau pindahkan data terkait terlebih dahulu.'
    );
  });

  it("memformat beberapa alasan relasi penghalang dengan kata hubung 'dan'", () => {
    const msg = formatDeleteBlockingReasons('Kelas "7A"', [
      { count: 3, label: "siswa terdaftar" },
      { count: 1, label: "jadwal pelajaran" },
      { count: 0, label: "catatan absensi" },
      { count: 2, label: "jurnal mengajar" },
    ]);
    expect(msg).toBe(
      'Kelas "7A" tidak dapat dihapus karena masih digunakan pada 3 siswa terdaftar, 1 jadwal pelajaran dan 2 jurnal mengajar. Hapus atau pindahkan data terkait terlebih dahulu.'
    );
  });

  it("mengatur izin hapus tugas dan jurnal untuk pembuat asli dan wali kelas", () => {
    expect(
      canUserDeleteTugasOrJurnal({
        userId: "gk-1",
        userRole: "GURU_KELAS",
        pembuatId: "gb-1",
        kelasWaliId: "gk-1",
      })
    ).toBe(true);

    expect(
      canUserDeleteTugasOrJurnal({
        userId: "gk-1",
        userRole: "GURU_KELAS",
        pembuatId: "gb-1",
        kelasWaliId: "gk-2",
      })
    ).toBe(false);

    expect(
      canUserDeleteTugasOrJurnal({
        userId: "gb-1",
        userRole: "GURU_BIDANG",
        pembuatId: "gb-1",
        kelasWaliId: "gk-1",
      })
    ).toBe(true);

    expect(
      canUserDeleteTugasOrJurnal({
        userId: "gb-2",
        userRole: "GURU_BIDANG",
        pembuatId: "gb-1",
        kelasWaliId: "gk-1",
      })
    ).toBe(false);

    expect(
      canUserDeleteTugasOrJurnal({
        userId: "gk-1",
        userRole: "GURU_KELAS",
        pembuatId: "gk-1",
        kelasWaliId: "gk-1",
        readOnly: true,
      })
    ).toBe(false);
  });

  it("memvalidasi pembaruan akun pengguna dan pesan penolakan hapus akun yang berelasi", () => {
    const validUpdate = updateUserSchema.safeParse({
      nama: "Budi Santoso",
      kontak: "081234567890",
      peran: "GURU_KELAS",
      statusAktif: true,
      waConsent: true,
    });
    expect(validUpdate.success).toBe(true);

    const invalidPeran = updateUserSchema.safeParse({ peran: "ADMIN_PALSU" });
    expect(invalidPeran.success).toBe(false);

    const blockUser = formatDeleteBlockingReasons('Akun "Budi" (guru_budi)', [
      { count: 2, label: "jadwal pelajaran" },
      { count: 0, label: "catatan absensi" },
      { count: 5, label: "data nilai siswa" },
    ]);
    expect(blockUser).toContain("2 jadwal pelajaran dan 5 data nilai siswa");
  });
});
