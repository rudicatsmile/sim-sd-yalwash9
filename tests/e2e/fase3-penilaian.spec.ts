import { test, expect } from "@playwright/test";

test.describe("Fase 3 E2E - Guru Bidang Penilaian & Rekap Nilai", () => {
  test("Guru Bidang membuka penilaian dan melihat rekap nilai otomatis", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByLabel("Username").fill("guru_bidang_mtk");
    await page.getByLabel("Kata Sandi").fill("Password123!");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page).toHaveURL(/\/guru-bidang/, { timeout: 15000 });
    await page.getByRole("link", { name: "Input Penilaian & Rekap" }).click();

    await expect(page).toHaveURL(/\/guru-bidang\/penilaian/, { timeout: 15000 });
    await expect(page.getByText("Ahmad Fauzan").first()).toBeVisible();
    await expect(page.getByText("Rekap Nilai Mata Pelajaran Otomatis")).toBeVisible();
  });
});
