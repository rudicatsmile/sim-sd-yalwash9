export interface DeleteDependencyCount {
  count: number;
  label: string;
}

/**
 * Bangun pesan 409 terstruktur saat entitas master masih memiliki relasi aktif di database.
 * Mengembalikan null bila seluruh jumlah relasi bernilai 0.
 */
export function formatDeleteBlockingReasons(
  entityLabel: string,
  dependencies: DeleteDependencyCount[]
): string | null {
  const active = dependencies.filter((d) => d.count > 0);
  if (active.length === 0) return null;

  const parts = active.map((d) => `${d.count} ${d.label}`);
  const summary =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")} dan ${parts[parts.length - 1]}`;

  return `${entityLabel} tidak dapat dihapus karena masih digunakan pada ${summary}. Hapus atau pindahkan data terkait terlebih dahulu.`;
}
