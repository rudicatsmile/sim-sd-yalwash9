import { test, expect } from "@playwright/test";

test.describe("Fase 1 E2E - Login, RBAC, dan Master TU", () => {
  test("Login TU Umum, akses menu siswa, dan cek RBAC Orang Tua", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });

    await page.getByLabel("Username").fill("tu_umum");
    await page.getByLabel("Kata Sandi").fill("Password123!");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page).toHaveURL(/\/tu-umum/, { timeout: 15000 });
    await expect(page.getByRole("heading", { name: "Dashboard TU Umum" })).toBeVisible();

    const mobileMenuBtn = page.getByRole("button", { name: "Buka menu navigasi" });
    if (await mobileMenuBtn.isVisible()) {
      await mobileMenuBtn.click();
    }

    await page.getByRole("link", { name: "Data Siswa & Impor" }).click();
    await expect(page).toHaveURL(/\/tu-umum\/siswa/, { timeout: 15000 });
    await expect(page.getByText("Ahmad Fauzan")).toBeVisible();

    if (await mobileMenuBtn.isVisible()) {
      await mobileMenuBtn.click();
    }

    // Logout lalu login sebagai Orang Tua dan uji proteksi URL /tu-umum
    await page.getByRole("button", { name: "Keluar" }).click();
    await expect(page).toHaveURL(/\/login/, { timeout: 15000 });

    await page.getByLabel("Username").fill("ortu_ahmad");
    await page.getByLabel("Kata Sandi").fill("Password123!");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page).toHaveURL(/\/orang-tua/, { timeout: 15000 });
    await expect(page.getByRole("heading", { name: /Ahmad Fauzan/ })).toBeVisible();

    // Akses langsung URL /tu-umum harus ditolak dan diarahkan kembali ke /orang-tua
    await page.goto("/tu-umum/siswa");
    await expect(page).toHaveURL(/\/orang-tua/, { timeout: 15000 });
  });
});
