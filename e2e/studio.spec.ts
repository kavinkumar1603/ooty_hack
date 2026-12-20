import { test, expect } from "@playwright/test";

test("Upload Studio loads and analyses sample audio", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Drop a recording from the field")).toBeVisible();

  // Load sample audio
  await page.getByRole("button", { name: "Use sample" }).first().click();
  await expect(page.getByText("SHOLA04_dawn_call.wav")).toBeVisible();

  // Click Analyse
  await page.getByRole("button", { name: /Analyse \(1\)/ }).click();
  await expect(page.getByText("Live Analysis")).toBeVisible();
});
