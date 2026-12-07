export interface KelasOptionItem {
  id: string;
  nama: string;
  jenjang: string;
  jenjangNama?: string;
  jenjangUrutan?: number;
  isLegacyInactive?: boolean;
}

export interface JenjangMetaItem {
  kode: string;
  nama: string;
  urutan: number;
  isAktif: boolean;
}

/**
 * Format label singkat nama kelas tanpa awalan "Kelas " ganda.
 */
export function formatKelasShortLabel(nama: string): string {
  const trimmed = nama.trim();
  if (!trimmed) return "-";
  if (/^kelas\b/i.test(trimmed)) return trimmed;
  return `Kelas ${trimmed}`;
}

/**
 * Format label tampil untuk opsi dropdown kelas beserta nama jenjang atau penanda legacy nonaktif.
 */
export function formatKelasOptionLabel(k: KelasOptionItem): string {
  const base = formatKelasShortLabel(k.nama);
  if (k.isLegacyInactive) {
    return `${base} (Jenjang Nonaktif)`;
  }
  const jenjangLabel = k.jenjangNama?.trim();
  if (jenjangLabel) {
    if (
      jenjangLabel.toLowerCase() === base.toLowerCase() ||
      jenjangLabel.toLowerCase() === k.nama.trim().toLowerCase()
    ) {
      return base;
    }
    return `${base} (${jenjangLabel})`;
  }
  return `${base} (Jenjang ${k.jenjang})`;
}

/**
 * Saring daftar kelas agar hanya menyertakan kelas dengan jenjang berstatus aktif,
 * lalu urutkan sesuai urutan Master Data Jenjang dan nama kelas secara numerik.
 */
export function filterAndMapActiveKelas<T extends { id: string; nama: string; jenjang: string }>(
  kelasList: T[],
  jenjangList: JenjangMetaItem[]
): Array<T & { jenjangNama: string; jenjangUrutan: number }> {
  const activeMap = new Map<string, JenjangMetaItem>();
  for (const j of jenjangList) {
    if (j.isAktif) {
      activeMap.set(j.kode.trim(), j);
    }
  }

  return kelasList
    .filter((k) => activeMap.has(k.jenjang.trim()))
    .map((k) => {
      const jenjang = activeMap.get(k.jenjang.trim())!;
      return {
        ...k,
        jenjangNama: jenjang.nama,
        jenjangUrutan: jenjang.urutan,
      };
    })
    .sort((a, b) => {
      if (a.jenjangUrutan !== b.jenjangUrutan) {
        return a.jenjangUrutan - b.jenjangUrutan;
      }
      const jenjangCmp = a.jenjang.localeCompare(b.jenjang, "id", { numeric: true });
      if (jenjangCmp !== 0) return jenjangCmp;
      return a.nama.localeCompare(b.nama, "id", { numeric: true });
    });
}

/**
 * Bangun daftar opsi kelas untuk modal Edit Siswa: kelas berjenjang aktif
 * plus kelas lama milik siswa tersebut jika jenjangnya sudah dinonaktifkan.
 */
export function buildEditKelasOptions(
  activeKelasList: KelasOptionItem[],
  currentKelas: { id: string; nama: string; jenjang: string } | null | undefined
): KelasOptionItem[] {
  if (!currentKelas) return activeKelasList;
  if (activeKelasList.some((k) => k.id === currentKelas.id)) {
    return activeKelasList;
  }
  return [
    {
      id: currentKelas.id,
      nama: currentKelas.nama,
      jenjang: currentKelas.jenjang,
      isLegacyInactive: true,
    },
    ...activeKelasList,
  ];
}
