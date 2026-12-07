export interface TugasJurnalDeleteCheckInput {
  userId?: string;
  userRole?: string;
  pembuatId?: string | null;
  kelasWaliId?: string | null;
  readOnly?: boolean;
}

/**
 * Menentukan apakah pengguna berwenang menghapus item Tugas atau Jurnal Mengajar:
 * - Diizinkan bila pengguna adalah pembuat asli (pembuatId === userId), atau
 * - Pengguna adalah GURU_KELAS yang menjadi wali kelas pada kelas terkait.
 */
export function canUserDeleteTugasOrJurnal({
  userId,
  userRole,
  pembuatId,
  kelasWaliId,
  readOnly = false,
}: TugasJurnalDeleteCheckInput): boolean {
  if (readOnly || !userId || !userRole) return false;
  if (userRole !== "GURU_KELAS" && userRole !== "GURU_BIDANG") return false;
  if (pembuatId && pembuatId === userId) return true;
  if (userRole === "GURU_KELAS" && kelasWaliId && kelasWaliId === userId) {
    return true;
  }
  return false;
}
