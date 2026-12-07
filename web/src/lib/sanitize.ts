const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const ZERO_WIDTH_CHARS = /[\u200B-\u200D\uFEFF]/g;

/**
 * Membersihkan input teks bebas: normalisasi Unicode, hapus karakter kontrol
 * dan zero-width, rapikan spasi, serta pertahankan baris baru untuk paragraf.
 * Escaping HTML tetap dilakukan React saat render.
 */
export function sanitizeText(value: string): string {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS, " ")
    .replace(ZERO_WIDTH_CHARS, "")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Pembersihan untuk field satu baris (nama, kontak). */
export function sanitizeSingleLine(value: string): string {
  return sanitizeText(value)
    .replace(/[\r\n]+/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
