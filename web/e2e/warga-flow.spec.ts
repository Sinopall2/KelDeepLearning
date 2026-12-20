import { expect, test, type Locator } from "@playwright/test";

/**
 * Sama seperti alur admin: tunggu hidrasi React sebelum mengisi form, agar nilai
 * tidak dikembalikan ke state awal.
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

test("warga mengirim keluhan tanpa login, cek status, lalu admin menemukan tiketnya", async ({
  page,
}) => {
  const marker = Date.now();
  const nama = `Warga E2E ${marker}`;
  const teks = `Bus yang saya tunggu di halte terlambat lebih dari satu jam tanpa penjelasan. Catatan uji warga ${marker}.`;

  // 1. Beranda publik dapat dibuka tanpa sesi.
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Suarakan kendala transportasi publik/ }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Lapor sekarang" }).first()).toBeVisible();

  // 2. Kirim keluhan lewat portal publik.
  await page.goto("/keluhan");
  await fillStable(page.locator("#keluhan-nama"), nama);
  await fillStable(page.locator("#keluhan-kontak"), "081200000099");
  await selectStable(page.locator("#keluhan-moda"), "BUS");
  await fillStable(page.locator("#keluhan-teks"), teks);
  await page.getByRole("button", { name: "Kirim laporan" }).click();

  await expect(
    page.getByRole("heading", { name: "Keluhan berhasil dikirim" }),
  ).toBeVisible();

  const kode = (await page.locator("dd code").nth(0).innerText()).trim();
  const token = (await page.locator("dd code").nth(1).innerText()).trim();
  expect(kode).toMatch(/^TKT-\d{8}-\d{4}$/);
  expect(token.length).toBeGreaterThanOrEqual(20);

  // Token tidak boleh ikut di URL tautan cek status.
  const cekLink = page.getByRole("link", { name: "Cek status tiket" });
  await expect(cekLink).toHaveAttribute("href", `/cek-status?kode=${kode}`);
  await cekLink.click();
  await page.waitForURL(`**/cek-status?kode=${kode}`);
  expect(page.url()).not.toContain(token);

  // 3. Cek status dengan kode + token: hanya status dan catatan publik.
  await fillStable(page.locator("#status-token"), token);
  await page.getByRole("button", { name: "Cek status" }).click();
  await expect(page.getByRole("status").filter({ hasText: kode })).toBeVisible();
  await expect(page.getByText("Baru", { exact: true })).toBeVisible();
  await expect(page.getByText(/sudah diterima/)).toBeVisible();
  await expect(page.getByText(nama)).toHaveCount(0);
  await expect(page.getByText("081200000099")).toHaveCount(0);

  // 4. Login admin, lalu temukan tiket warga di daftar tiket.
  await page.goto("/login");
  await fillStable(page.locator("#login-email"), "admin@demo.local");
  await fillStable(page.locator("#login-password"), "Admin#2026");
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL("**/tickets");

  await page.goto(`/tickets?q=${encodeURIComponent(kode)}`);
  const baris = page.locator("tbody tr", { hasText: kode });
  await expect(baris).toBeVisible();
  await expect(baris.getByText("Warga", { exact: true })).toBeVisible();
  await expect(baris.getByText(nama)).toBeVisible();

  // 5. Detail tiket menampilkan sumber, pelapor, dan kontak khusus admin.
  await baris.getByRole("link", { name: kode }).click();
  await page.waitForURL(/\/tickets\/[a-z0-9]+$/);
  await expect(page.getByText("Warga (tanpa akun)")).toBeVisible();
  await expect(page.getByText(nama).first()).toBeVisible();
  await expect(page.getByText("081200000099")).toBeVisible();
});
