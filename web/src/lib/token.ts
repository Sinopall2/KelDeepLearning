import { randomBytes } from "node:crypto";

export function createPublicTrackingToken(): string {
  return randomBytes(24).toString("base64url");
}

export function generateTrackingToken(): string {
  return createPublicTrackingToken();
}

export function safeCompareToken(actual: string | null, expected: string | undefined): boolean {
  if (!actual || !expected) return false;
  return actual.length === expected.length && actual === expected;
}
