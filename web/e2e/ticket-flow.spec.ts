import { expect, test, type Locator } from "@playwright/test";

/**
 * Next.js merender form di server lalu menghidrasi di klien. Bila `fill` berjalan
 * sebelum hidrasi selesai, React akan mengembalikan nilai input ke state awal.
 * Helper ini mengulang pengisian sampai nilainya benar-benar menempel.
 */
async function fillStable(locator: Locator, value: string): Promise<void> {
  await expect(async () => {
    await locator.fill(value);
    await expect(locator).toHaveValue(value, { timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

async function selectStable(locator: Locator, value: string): Promise<void> {
  await expect(async () => {
    await locator.selectOption(value);
    await expect(locator).toHaveValue(value, { timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

test("login, analisis pesan, buat tiket, koreksi, lalu lihat perubahan di dashboard dan laporan", async ({
  page,
}) => {
  const marker = Date.now();
  const teks = `Bus terlambat lebih dari satu jam tanpa penjelasan. Catatan uji E2E ${marker}.`;

  await page.goto("/login");
  await fillStable(page.locator("#login-email"), "admin@demo.local");
  await fillStable(page.locator("#login-password"), "Admin#2026");

  const masuk = page.getByRole("button", { name: "Masuk" });
  await expect(masuk).toBeEnabled();
  await masuk.click();
  await page.waitForURL("**/tickets");

  const summaryBefore = await (await page.request.get("/api/dashboard/summary")).json();
  const kualitasBefore = await (await page.request.get("/api/laporan/kualitas")).json();

  // 1. Analisis pesan pada halaman /analisis.
  await page.goto("/analisis");
  await fillStable(page.locator("#analisis-teks"), teks);
  await selectStable(page.locator("#analisis-moda"), "BUS");
  await page.getByRole("button", { name: "Analisis", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Hasil AI", exact: true })).toBeVisible();
  await expect(page.getByText(/Prioritas hanya saran AI/)).toBeVisible();

  // 2. Buat tiket dari hasil analisis (teks terisi otomatis).
  await page.getByRole("button", { name: "Buat tiket dari analisis ini" }).click();
  await page.waitForURL("**/tickets/new?**");
  await expect(page.locator("#ticket-teks")).toHaveValue(teks);
  await fillStable(page.locator("#ticket-pelaporNama"), "Pelapor E2E");
  await page.getByRole("button", { name: "Simpan tiket" }).click();
  await page.waitForURL(/\/tickets\/[a-z0-9]+$/);

  const kode = (await page.locator("h1").innerText()).match(/TKT-\d{8}-\d{4}/)?.[0];
  expect(kode).toBeTruthy();

  // 3. Koreksi hasil AI: kategori Keamanan, prioritas High.
  await selectStable(page.locator("#koreksi-kategori"), "KEAMANAN");
  await selectStable(page.locator("#koreksi-prioritas"), "HIGH");
  await fillStable(
    page.locator("#koreksi-alasan"),
    "Uji E2E: koreksi kategori dan prioritas.",
  );
  await page.getByRole("button", { name: "Simpan koreksi" }).click();
  await expect(page.getByRole("status")).toContainText("Nilai final disimpan");
  await expect(page.getByText("Sudah direview").first()).toBeVisible();

  // 4. Perubahan terlihat di dashboard: tiket HIGH terbaru memuat kode tiket.
  await page.goto("/dashboard");
  await expect(page.getByText(kode as string)).toBeVisible();
  await expect(page.getByText("Tiket Prioritas HIGH Terbaru")).toBeVisible();

  // 5. Perubahan terlihat di laporan: total tiket dan koreksi kategori bertambah.
  await page.goto("/laporan");
  await expect(
    page.getByRole("heading", { name: "Kualitas AI di Produksi" }),
  ).toBeVisible();

  const totalLaporan = page
    .locator("dt", { hasText: "Total tiket" })
    .locator("xpath=following-sibling::dd");
  await expect(totalLaporan).toHaveText(String(summaryBefore.total + 1));

  const koreksiKategori = page
    .locator("dt", { hasText: "Koreksi kategori" })
    .locator("xpath=following-sibling::dd");
  await expect(koreksiKategori).toHaveText(String(kualitasBefore.koreksiKategori + 1));
});
