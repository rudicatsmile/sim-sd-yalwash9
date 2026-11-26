import { test, expect } from "@playwright/test";

test.describe("Fase 7 E2E - Super Admin Hub, AuditLog, dan Pemantauan Lintas Modul", () => {
  test("Login super_admin -> Hub -> AuditLog -> Pantau Lintas Modul baca-saja", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: "networkidle" });

    await page.getByLabel("Username").fill("super_admin");
    await page.getByLabel("Kata Sandi").fill("Password123!");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page).toHaveURL(/\/super-admin/, { timeout: 15000 });
    await expect(page.getByRole("heading", { name: "Hub Super Admin" })).toBeVisible();

    // Buka AuditLog Sistem melalui Hub
    await page.getByRole("link", { name: "Buka AuditLog" }).click();
    await expect(page).toHaveURL(/\/super-admin\/audit-log/, { timeout: 15000 });
    await expect(page.getByRole("heading", { name: "AuditLog Sistem" })).toBeVisible();
    await expect(page.getByText("Filter Jejak Audit")).toBeVisible();

    // Pantau TU Keuangan dalam mode baca-saja
    await page.goto("/tu-keuangan", { waitUntil: "networkidle" });
    await expect(page.getByText(/Mode Pantau Super Admin \(Baca-Saja\)/)).toBeVisible();
    await expect(page.getByText("Catat Pembayaran Baru")).toHaveCount(0);

    // Pantau Absensi Guru Kelas dalam mode baca-saja
    await page.goto("/guru-kelas/absensi", { waitUntil: "networkidle" });
    await expect(page.getByText(/Mode Pantau Super Admin \(Baca-Saja\)/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Simpan Absensi/ })).toHaveCount(0);

    // Pantau Tampilan Orang Tua
    await page.goto("/orang-tua", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/orang-tua/, { timeout: 15000 });
    await expect(page.getByText("Ahmad Fauzan").first()).toBeVisible();
  });

  test("TU Umum ditolak mengakses /super-admin & tidak bisa memilih peran Super Admin", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: "networkidle" });

    await page.getByLabel("Username").fill("tu_umum");
    await page.getByLabel("Kata Sandi").fill("Password123!");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page).toHaveURL(/\/tu-umum/, { timeout: 15000 });

    await page.goto("/super-admin/audit-log");
    await expect(page).toHaveURL(/\/tu-umum/, { timeout: 15000 });

    await page.goto("/tu-umum/akun", { waitUntil: "networkidle" });
    await expect(page.locator('option[value="SUPER_ADMIN"]')).toHaveCount(0);
  });
});
