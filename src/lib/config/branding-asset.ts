import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

/**
 * Melayani aset branding (logo atau favicon) secara publik dari DB SystemConfig,
 * dengan fallback otomatis ke logo bawaan di public/images/logo-default.png.
 */
export async function serveBrandingAsset(kind: "logo" | "favicon"): Promise<NextResponse> {
  try {
    const cfg = await prisma.systemConfig.findFirst({
      select: {
        logoData: true,
        logoMime: true,
        faviconData: true,
        faviconMime: true,
      },
    });

    let base64: string | null = null;
    let mime: string | null = null;

    if (kind === "logo") {
      base64 = cfg?.logoData ?? null;
      mime = cfg?.logoMime ?? null;
    } else {
      base64 = cfg?.faviconData ?? cfg?.logoData ?? null;
      mime = cfg?.faviconMime ?? cfg?.logoMime ?? null;
    }

    if (base64 && mime) {
      const bytes = Buffer.from(base64, "base64");
      return new NextResponse(new Uint8Array(bytes), {
        status: 200,
        headers: {
          "Content-Type": mime,
          "Content-Length": String(bytes.length),
          "Cache-Control": "public, max-age=300, must-revalidate",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  } catch {
    // Fallback ke gambar bawaan apabila DB belum siap atau tabel belum ada
  }

  try {
    const fallbackPath = path.resolve(process.cwd(), "public", "images", "logo-default.png");
    const fallbackBytes = await readFile(fallbackPath);
    return new NextResponse(new Uint8Array(fallbackBytes), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(fallbackBytes.length),
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Aset logo tidak ditemukan." }, { status: 404 });
  }
}
