import { compare } from "bcryptjs";
import { NextResponse } from "next/server";

import {
  SESSION_COOKIE,
  createSessionToken,
  sessionCookieOptions,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, zodFields } from "@/lib/http";
import { checkLoginRateLimit, resetLoginRateLimit } from "@/lib/rate-limit";
import { loginRequestSchema } from "@/lib/validation";
import { isRole } from "@/types/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Body permintaan harus berupa JSON.");
  }

  const parsed = loginRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Periksa kembali email dan password.",
      zodFields(parsed.error.issues),
    );
  }

  const email = parsed.data.email.toLowerCase();
  const rateKey = `${email}|${clientIp(request)}`;
  const rate = checkLoginRateLimit(rateKey);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Terlalu banyak percobaan masuk. Coba lagi sebentar lagi.",
        },
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(rate.retryAfterSeconds),
        },
      },
    );
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      nama: true,
      peran: true,
      passwordHash: true,
      isActive: true,
    },
  });

  const genericError = () =>
    jsonError(401, "INVALID_CREDENTIALS", "Email atau password salah.");

  if (!user || !user.isActive || !isRole(user.peran)) {
    return genericError();
  }

  const passwordValid = await compare(parsed.data.password, user.passwordHash);
  if (!passwordValid) {
    return genericError();
  }

  resetLoginRateLimit(rateKey);

  const sessionUser = {
    id: user.id,
    email: user.email,
    nama: user.nama,
    peran: user.peran,
  };
  const token = createSessionToken(sessionUser);
  const response = NextResponse.json(
    { user: sessionUser },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    ...sessionCookieOptions(),
  });
  return response;
}
