import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/auth";
import type { SessionUser } from "@/types/auth";

export interface ApiFieldError {
  path: string;
  message: string;
}

const NO_STORE = { "Cache-Control": "no-store" } as const;

export function jsonError(
  status: number,
  code: string,
  message: string,
  fields?: ApiFieldError[],
): NextResponse {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(fields && fields.length > 0 ? { fields } : {}),
      },
    },
    { status, headers: NO_STORE },
  );
}

export function jsonData(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

export type ApiGuard =
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse };

export async function requireApiUser(): Promise<ApiGuard> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: jsonError(401, "UNAUTHENTICATED", "Sesi tidak valid. Silakan masuk kembali."),
    };
  }
  return { ok: true, user };
}

export async function requireApiAdmin(): Promise<ApiGuard> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard;
  }
  if (guard.user.peran !== "admin") {
    return {
      ok: false,
      response: jsonError(403, "FORBIDDEN", "Aksi ini hanya dapat dilakukan admin."),
    };
  }
  return guard;
}

export function zodFields(issues: Array<{ path: PropertyKey[]; message: string }>): ApiFieldError[] {
  return issues.map((issue) => ({
    path: issue.path.map(String).join(".") || "body",
    message: issue.message,
  }));
}
