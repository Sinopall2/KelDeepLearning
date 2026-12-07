import { randomBytes, timingSafeEqual } from "node:crypto";

/** 24 byte acak = 192 bit; cukup untuk token cek status yang tidak bisa ditebak. */
export const TRACKING_TOKEN_BYTES = 24;

export function generateTrackingToken(): string {
  return randomBytes(TRACKING_TOKEN_BYTES).toString("base64url");
}

/** Perbandingan token konstan-waktu; token berbeda panjang langsung ditolak. */
export function safeCompareToken(expected: string, actual: string): boolean {
  const expectedBuffer = Buffer.from(expected, "utf8");
  const actualBuffer = Buffer.from(actual, "utf8");
  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, actualBuffer);
}
