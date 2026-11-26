import { test, expect } from "@playwright/test";

test.describe("Fase 5 E2E - Dashboard Baca-Saja Orang Tua & Pemilih Anak", () => {
  test("Orang Tua login, melihat nilai/hafalan/tabungan/pembayaran tervalidasi, dan mengganti anak", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByLabel("Username").fill("ortu_ahmad");
    await page.getByLabel("Kata Sandi").fill("Password123!");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page).toHaveURL(/\/orang-tua/, { timeout: 15000 });
    await expect(page.getByText(/Ahmad Fauzan/).first()).toBeVisible();
    await expect(page.getByText("Matematika").first()).toBeVisible();
    await expect(page.getByText("Juli 2026")).toBeVisible();
    await expect(page.getByText("Agustus 2026")).toHaveCount(0);

    // Ganti anak melalui pemilih anak ke Fatimah Az-Zahra
    await page.getByLabel("Pilih Anak").selectOption({ label: "Fatimah Az-Zahra (7A)" });
    await expect(page.getByRole("heading", { name: /Fatimah Az-Zahra/ })).toBeVisible({
      timeout: 10000,
    });
  });
});
