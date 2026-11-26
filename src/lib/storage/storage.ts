import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

export interface StoredFile {
  key: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface FileStorage {
  save(file: File): Promise<StoredFile>;
  read(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_PREFIXES = ["image/", "application/pdf"];
const ALLOWED_EXACT_MIMES = new Set([
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
]);

export function validateUploadFile(file: File): string | null {
  if (file.size <= 0) {
    return "Berkas tidak boleh kosong.";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return "Ukuran berkas maksimal 10 MB.";
  }
  const mime = file.type || "application/octet-stream";
  const allowed =
    ALLOWED_MIME_PREFIXES.some((p) => mime.startsWith(p)) || ALLOWED_EXACT_MIMES.has(mime);
  if (!allowed) {
    return "Tipe berkas tidak diizinkan. Gunakan gambar, PDF, dokumen Word/Excel, atau teks.";
  }
  return null;
}

function sanitizeKey(rawKey: string): string {
  const base = path.basename(rawKey);
  if (!/^[a-zA-Z0-9._-]+$/.test(base)) {
    throw new Error("Kunci berkas tidak valid.");
  }
  return base;
}

class LocalFileStorage implements FileStorage {
  private baseDir: string;

  constructor(baseDir: string) {
    this.baseDir = path.resolve(baseDir);
  }

  async save(file: File): Promise<StoredFile> {
    const err = validateUploadFile(file);
    if (err) throw new Error(err);

    await mkdir(this.baseDir, { recursive: true });
    const ext = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, "").slice(0, 12);
    const key = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(this.baseDir, key), buffer);

    return {
      key,
      originalName: file.name.slice(0, 200),
      mimeType: file.type || "application/octet-stream",
      size: file.size,
    };
  }

  async read(key: string): Promise<Buffer | null> {
    try {
      const safe = sanitizeKey(key);
      return await readFile(path.join(this.baseDir, safe));
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const safe = sanitizeKey(key);
      await unlink(path.join(this.baseDir, safe));
    } catch {
      // Abaikan jika berkas sudah tidak ada
    }
  }
}

/**
 * Adaptor S3-kompatibel (AWS S3 / MinIO / Cloudflare R2).
 * Mengirim permintaan HTTP langsung menggunakan kredensial env bila STORAGE_DRIVER="s3".
 */
class S3CompatibleFileStorage implements FileStorage {
  private endpoint: string;
  private bucket: string;

  constructor() {
    this.endpoint = (process.env.S3_ENDPOINT || "").replace(/\/$/, "");
    this.bucket = process.env.S3_BUCKET || "";
    if (!this.endpoint || !this.bucket) {
      throw new Error("S3_ENDPOINT dan S3_BUCKET wajib diisi saat STORAGE_DRIVER=s3.");
    }
  }

  private objectUrl(key: string): string {
    return `${this.endpoint}/${this.bucket}/${sanitizeKey(key)}`;
  }

  async save(file: File): Promise<StoredFile> {
    const err = validateUploadFile(file);
    if (err) throw new Error(err);
    const ext = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, "").slice(0, 12);
    const key = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
    const body = await file.arrayBuffer();

    const res = await fetch(this.objectUrl(key), {
      method: "PUT",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        ...(process.env.S3_ACCESS_KEY_ID
          ? { Authorization: `Bearer ${process.env.S3_ACCESS_KEY_ID}` }
          : {}),
      },
      body,
    });

    if (!res.ok) {
      throw new Error(`Gagal mengunggah berkas ke object storage (${res.status}).`);
    }

    return {
      key,
      originalName: file.name.slice(0, 200),
      mimeType: file.type || "application/octet-stream",
      size: file.size,
    };
  }

  async read(key: string): Promise<Buffer | null> {
    const res = await fetch(this.objectUrl(key));
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  }

  async delete(key: string): Promise<void> {
    await fetch(this.objectUrl(key), { method: "DELETE" }).catch(() => null);
  }
}

export function getFileStorage(): FileStorage {
  const driver = (process.env.STORAGE_DRIVER || "local").toLowerCase();
  if (driver === "s3") {
    return new S3CompatibleFileStorage();
  }
  return new LocalFileStorage(process.env.STORAGE_LOCAL_DIR || "./storage/uploads");
}
