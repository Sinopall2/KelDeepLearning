import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser, zodFields } from "@/lib/http";
import { createTicket, listTickets, parseTicketFilters, saveTicketPrediction, type TicketAiSnapshot } from "@/lib/tickets";
import { createTicketSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard.response;
  }

  const searchParams = new URL(request.url).searchParams;
  const filters = parseTicketFilters(Object.fromEntries(searchParams.entries()));
  const result = await listTickets(filters);
  return jsonData(result);
}

export async function POST(request: Request): Promise<NextResponse> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Body permintaan harus berupa JSON.");
  }

  const parsed = createTicketSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Periksa kembali data tiket.",
      zodFields(parsed.error.issues),
    );
  }

  try {
    const ticket = await createTicket({
      teks: parsed.data.teks,
      moda: parsed.data.moda,
      pelaporNama: parsed.data.pelaporNama,
      actorId: guard.user.id,
    });

    // Pembuatan tiket baru otomatis menjalankan analisis AI dan menyimpan hasilnya
    // sebagai nilai asli AI. Gagal AI tidak menahan penyimpanan tiket (jalur manual).
    let ai: TicketAiSnapshot | null = null;
    try {
      ai = await saveTicketPrediction({
        ticketId: ticket.id,
        teks: parsed.data.teks,
        transportMode: parsed.data.moda,
      });
    } catch (error) {
      console.error("Auto analisis AI pada tiket baru gagal:", error);
    }

    return jsonData({ ticket, ai }, 201);
  } catch (error) {
    console.error("Gagal membuat tiket:", error);
    return jsonError(
      500,
      "TICKET_CREATE_FAILED",
      "Tiket gagal disimpan. Silakan coba lagi tanpa menghapus teks keluhan.",
    );
  }
}
