import { test, expect } from "@playwright/test";

test.describe("Fase 2 E2E - Operasional Guru Kelas & TU Keuangan", () => {
  test("Guru Kelas input absensi massal dan TU Keuangan validasi pembayaran", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByLabel("Username").fill("guru_kelas_7a");
    await page.getByLabel("Kata Sandi").fill("Password123!");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page).toHaveURL(/\/guru-kelas/, { timeout: 15000 });
    await expect(page.getByText("Kelas 7A")).toBeVisible();

    const mobileMenuBtn = page.getByRole("button", { name: "Buka menu navigasi" });
    if (await mobileMenuBtn.isVisible()) {
      await mobileMenuBtn.click();
    }
    await page.getByRole("link", { name: "Absensi Harian" }).click();
    await expect(page).toHaveURL(/\/guru-kelas\/absensi/, { timeout: 15000 });
    await expect(page.getByText("Ahmad Fauzan")).toBeVisible();
    await page.getByRole("button", { name: "Simpan Absensi Kelas" }).click();
    await expect(page.getByText(/berhasil disimpan/i)).toBeVisible();

    if (await mobileMenuBtn.isVisible()) {
      await mobileMenuBtn.click();
    }
    await page.getByRole("button", { name: "Keluar" }).click();
    await expect(page).toHaveURL(/\/login/, { timeout: 15000 });

    await page.getByLabel("Username").fill("tu_keuangan");
    await page.getByLabel("Kata Sandi").fill("Password123!");
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/tu-keuangan/, { timeout: 15000 });
    await expect(page.getByText("TERVALIDASI").first()).toBeVisible();
  });
});
