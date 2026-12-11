import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { requireApiAuth } from "@/lib/rbac/guard";
import { getActiveKelasOptionsForActiveTahun } from "@/lib/config/jenjang";
import { formatKelasShortLabel } from "@/lib/config/kelas-label";
import { SISWA_IMPORT_COLUMNS } from "@/lib/validators/siswa-import";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const format = req.nextUrl.searchParams.get("format")?.toLowerCase() === "csv" ? "csv" : "xlsx";
  const activeKelas = await getActiveKelasOptionsForActiveTahun({ sync: true });

  if (format === "csv") {
    const headerLine = SISWA_IMPORT_COLUMNS.map((c) => `"${c.header}"`).join(",");
    const exampleRow = SISWA_IMPORT_COLUMNS.map((c) => {
      if (c.key === "kelas" && activeKelas[0]) {
        return `"${activeKelas[0].nama}"`;
      }
      return `"${c.example}"`;
    }).join(",");
    const csvContent = `\uFEFF${headerLine}\r\n${exampleRow}\r\n`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="template-impor-siswa.csv"',
      },
    });
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Sistem Informasi Sekolah";
  workbook.created = new Date();

  const sheetData = workbook.addWorksheet("Data Siswa", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheetData.columns = SISWA_IMPORT_COLUMNS.map((col) => ({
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

  // Format kolom angka berawalan 0 & tanggal sebagai Text agar tidak berubah otomatis di Excel
  SISWA_IMPORT_COLUMNS.forEach((col, idx) => {
    if (col.isText) {
      sheetData.getColumn(idx + 1).numFmt = "@";
    }
  });

  const sheetGuide = workbook.addWorksheet("Panduan Pengisian");
  sheetGuide.columns = [
    { header: "Nama Kolom", key: "header", width: 20 },
    { header: "Status", key: "status", width: 14 },
    { header: "Contoh", key: "example", width: 24 },
    { header: "Keterangan Pengisian", key: "desc", width: 58 },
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

  for (const col of SISWA_IMPORT_COLUMNS) {
    const exampleVal =
      col.key === "kelas" && activeKelas[0] ? activeKelas[0].nama : col.example;
    sheetGuide.addRow({
      header: col.header,
      status: col.required ? "Wajib" : "Opsional",
      example: exampleVal,
      desc: col.description,
    });
  }

  sheetGuide.addRow({});
  const kelasTitleRow = sheetGuide.addRow({
    header: "Daftar Kelas Aktif",
    status: "Referensi",
    example: activeKelas[0]?.nama ?? "-",
    desc: "Gunakan salah satu nama kelas berikut pada kolom Kelas di sheet 'Data Siswa':",
  });
  kelasTitleRow.font = { bold: true };

  if (activeKelas.length === 0) {
    sheetGuide.addRow({
      header: "-",
      status: "Kosong",
      example: "-",
      desc: "Belum ada kelas aktif. Atur terlebih dahulu di menu Kelas, Mapel & Jadwal.",
    });
  } else {
    for (const k of activeKelas) {
      sheetGuide.addRow({
        header: k.nama,
        status: "Aktif",
        example: formatKelasShortLabel(k.nama),
        desc: `Jenjang ${k.jenjangNama ?? k.jenjang}`,
      });
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="template-impor-siswa.xlsx"',
    },
  });
}
