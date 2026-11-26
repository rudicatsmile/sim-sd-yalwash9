import { test, expect } from "@playwright/test";

test.describe("Fase 4 E2E - Tim Keagamaan Saliha & Takhossus", () => {
  test("Tim Keagamaan memilih Saliha dan Takhossus serta melihat data setoran/ujian", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByLabel("Username").fill("tim_keagamaan");
    await page.getByLabel("Kata Sandi").fill("Password123!");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page).toHaveURL(/\/keagamaan/, { timeout: 15000 });
    await expect(page.getByRole("button", { name: "Program Saliha" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Ahmad Fauzan" }).first()).toBeVisible();

    await page.getByRole("button", { name: "Ujian Tahfiz Saliha" }).click();
    await expect(page.getByText("LULUS").first()).toBeVisible();

    await page.getByRole("button", { name: "Program Takhossus" }).click();
    await expect(page.getByText(/Takhossus/i).first()).toBeVisible();
  });
});
