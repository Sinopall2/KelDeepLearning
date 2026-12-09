import { prisma } from "@/lib/db";
import { getConfidenceThreshold } from "@/lib/rules";

/**
 * Ambang confidence aktif: nilai dari tabel Setting (key: confidenceThreshold)
 * jika valid, lalu env CONFIDENCE_THRESHOLD, lalu default 0.7.
 *
 * Modul ini hanya boleh diimpor dari server (route handler / server component)
 * karena mengakses Prisma. `lib/rules.ts` tetap bebas dependensi agar aman
 * dipakai komponen client.
 */
export async function getActiveConfidenceThreshold(): Promise<number> {
  const setting = await prisma.setting.findUnique({ where: { key: "confidenceThreshold" } });
  const fromSetting = setting ? Number.parseFloat(setting.value) : Number.NaN;
  if (Number.isFinite(fromSetting) && fromSetting >= 0 && fromSetting <= 1) {
    return fromSetting;
  }
  return getConfidenceThreshold();
}
