import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { requireApiAuth } from "@/lib/rbac/guard";
import { PERAN_VALUES } from "@/lib/validators/fase1";
import {
  DEFAULT_IMPORT_USER_PASSWORD,
  USER_IMPORT_COLUMNS,
} from "@/lib/validators/user-import";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const format = req.nextUrl.searchParams.get("format")?.toLowerCase() === "csv" ? "csv" : "xlsx";

  if (format === "csv") {
    const headerLine = USER_IMPORT_COLUMNS.map((c) => `"${c.header}"`).join(",");
    const exampleRow = USER_IMPORT_COLUMNS.map((c) => `"${c.example}"`).join(",");
    const csvContent = `\uFEFF${headerLine}\r\n${exampleRow}\r\n`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="template-impor-akun.csv"',
      },
    });
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Sistem Informasi Sekolah";
  workbook.created = new Date();

  const sheetData = workbook.addWorksheet("Data Akun", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheetData.columns = USER_IMPORT_COLUMNS.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width,
  }));

  const headerRow = sheetData.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF047857" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = {
      top: { style: "thin", color: { argb: "FFD1D5DB" } },
      bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
      left: { style: "thin", color: { argb: "FFD1D5DB" } },
      right: { style: "thin", color: { argb: "FFD1D5DB" } },
    };
  });

  USER_IMPORT_COLUMNS.forEach((col, idx) => {
    if (col.isText) {
      sheetData.getColumn(idx + 1).numFmt = "@";
    }
  });

  const sheetGuide = workbook.addWorksheet("Panduan Pengisian");
  sheetGuide.columns = [
    { header: "Nama Kolom", key: "header", width: 20 },
    { header: "Status", key: "status", width: 14 },
    { header: "Contoh", key: "example", width: 24 },
    { header: "Keterangan Pengisian", key: "desc", width: 64 },
  ];

  const guideHeader = sheetGuide.getRow(1);
  guideHeader.height = 22;
  guideHeader.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E40AF" },
    };
    cell.alignment = { vertical: "middle" };
  });

  for (const col of USER_IMPORT_COLUMNS) {
    sheetGuide.addRow({
      header: col.header,
      status: col.required ? "Wajib" : "Opsional",
      example: col.example,
      desc: col.description,
    });
  }

  sheetGuide.addRow({});
  const noteRow = sheetGuide.addRow({
    header: "Catatan Default",
    status: "Info",
    example: `ORANG_TUA / ${DEFAULT_IMPORT_USER_PASSWORD}`,
    desc: `Jika kolom Peran kosong otomatis menjadi ORANG_TUA. Jika kolom Kata Sandi kosong otomatis memakai ${DEFAULT_IMPORT_USER_PASSWORD}.`,
  });
  noteRow.font = { bold: true };

  const allowedRoles = PERAN_VALUES.filter(
    (p) => auth.user.peran === "SUPER_ADMIN" || p !== "SUPER_ADMIN"
  );
  sheetGuide.addRow({
    header: "Nilai Peran Valid",
    status: "Referensi",
    example: "ORANG_TUA",
    desc: allowedRoles.join(", "),
  });
  sheetGuide.addRow({
    header: "Nilai Hubungan Valid",
    status: "Referensi",
    example: "AYAH / IBU / WALI",
    desc: "Digunakan bila kolom NIS Siswa diisi (default WALI jika dikosongkan).",
  });

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="template-impor-akun.xlsx"',
    },
  });
}
