import type { NextRequest } from "next/server";

export function getRequestIp(request: NextRequest | Request): string {
  const headers = request.headers;
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "local"
  );
}

export function clientIp(request: NextRequest | Request): string {
  return getRequestIp(request);
}
