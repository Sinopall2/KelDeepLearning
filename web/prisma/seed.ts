import { randomBytes } from "node:crypto";

import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

import { KATEGORI_LABELS, PRIORITAS_LABELS } from "../src/types/ai";

/**
 * Seed demo Fase 7.
 *
 * Semua teks, nama akun, dan data di file ini fiktif. Tanggal dibuat relatif
 * terhadap waktu seed agar dashboard demo selalu memiliki data terbaru.
 * Jalankan dengan: npx prisma db seed
 */

const prisma = new PrismaClient();

const MODEL_VERSION = "indobert_B_kategori+indobert_A_prioritas";
const DAY_MS = 24 * 60 * 60 * 1000;
const WARGA_DEMO = [
  { nama: "Sari Wulandari", kontak: "0812-0000-0001" },
  { nama: "Budi Santoso", kontak: "0812-0000-0002" },
  { nama: "Nadia Putri", kontak: "0812-0000-0003" },
  { nama: "Rizky Pratama", kontak: "0812-0000-0004" },
  { nama: "Dewi Lestari", kontak: "0812-0000-0005" },
  { nama: "Agus Setiawan", kontak: "0812-0000-0006" },
  { nama: "Maya Anggraini", kontak: "" },
  { nama: "Fajar Nugroho", kontak: "0812-0000-0008" },
  { nama: "Intan Permata", kontak: "0812-0000-0009" },
  { nama: "Hendra Wijaya", kontak: "" },
  { nama: "Lina Marlina", kontak: "0812-0000-0011" },
  { nama: "Yusuf Ramadhan", kontak: "0812-0000-0012" },
] as const;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

type Kategori = (typeof KATEGORI_LABELS)[number];
type Prioritas = (typeof PRIORITAS_LABELS)[number];
type Status = "BARU" | "DIPROSES" | "SELESAI" | "DITOLAK";

interface CorrectionSeed {
  field: "kategori" | "prioritas";
  finalValue: string;
  alasan: string;
}

interface SeedTicket {
  teks: string;
  moda: string;
  kategoriAi: Kategori | null;
  prioritasAi: Prioritas | null;
  confidenceKategori: number | null;
  confidencePrioritas: number | null;
  status: Status;
  isReviewed: boolean;
  daysAgo: number;
  corrections?: CorrectionSeed[];
  rejectReason?: string;
}

const tickets: SeedTicket[] = [
  {
    teks: "Toilet di terminal lantai dua sangat kotor dan berbau menyengat sejak pagi.",
    moda: "BUS",
    kategoriAi: "KENYAMANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.88,
    confidencePrioritas: 0.58,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 14,
    corrections: [
      {
        field: "prioritas",
        finalValue: "HIGH",
        alasan: "Kebersihan toilet menjadi prioritas karena menyangkut kesehatan banyak penumpang.",
      },
    ],
  },
  {
    teks: "AC di ruang tunggu keberangkatan mati, ruangan panas dan pengap.",
    moda: "BUS",
    kategoriAi: "FASILITAS",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.91,
    confidencePrioritas: 0.54,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 13,
  },
  {
    teks: "Lampu koridor menuju peron padam dan tangga kurang terlihat.",
    moda: "KERETA",
    kategoriAi: "FASILITAS",
    prioritasAi: "HIGH",
    confidenceKategori: 0.84,
    confidencePrioritas: 0.71,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 12,
  },
  {
    teks: "Lift di stasiun tidak berfungsi sehingga penumpang lansia kesulitan.",
    moda: "KERETA",
    kategoriAi: "FASILITAS",
    prioritasAi: "HIGH",
    confidenceKategori: 0.86,
    confidencePrioritas: 0.76,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 12,
  },
  {
    teks: "Papan jadwal keberangkatan menampilkan informasi yang berbeda dengan aplikasi.",
    moda: "BUS",
    kategoriAi: "INFORMASI_LAYANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.64,
    confidencePrioritas: 0.51,
    status: "BARU",
    isReviewed: false,
    daysAgo: 10,
  },
  {
    teks: "Petugas call center tidak menjawab telepon meskipun sudah menunggu lama.",
    moda: "PESAWAT",
    kategoriAi: "INFORMASI_LAYANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.72,
    confidencePrioritas: 0.49,
    status: "BARU",
    isReviewed: false,
    daysAgo: 9,
  },
  {
    teks: "Aplikasi pemesanan tiket error saat pembayaran dan saldo terpotong.",
    moda: "KERETA",
    kategoriAi: "INFORMASI_LAYANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.82,
    confidencePrioritas: 0.66,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 9,
  },
  {
    teks: "Informasi rute di loket tidak jelas dan petugas terkesan terburu-buru.",
    moda: "ANGKOT",
    kategoriAi: "INFORMASI_LAYANAN",
    prioritasAi: "LOW",
    confidenceKategori: 0.68,
    confidencePrioritas: 0.47,
    status: "DITOLAK",
    isReviewed: true,
    daysAgo: 8,
    rejectReason: "Informasi rute sudah tersedia di aplikasi resmi dan papan pengumuman.",
  },
  {
    teks: "Tarif yang dikenakan tidak sesuai dengan informasi di papan resmi.",
    moda: "ANGKOT",
    kategoriAi: "INFORMASI_LAYANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.76,
    confidencePrioritas: 0.55,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 8,
  },
  {
    teks: "Bagasi saya rusak setelah tiba di terminal keberangkatan.",
    moda: "PESAWAT",
    kategoriAi: "KETEPATAN_WAKTU",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.62,
    confidencePrioritas: 0.61,
    status: "BARU",
    isReviewed: true,
    daysAgo: 7,
    corrections: [
      {
        field: "kategori",
        finalValue: "KEAMANAN",
        alasan: "Kerusakan bagasi termasuk kategori keamanan, bukan keterlambatan.",
      },
      {
        field: "prioritas",
        finalValue: "HIGH",
        alasan: "Ada potensi klaim dan kerugian penumpang.",
      },
    ],
  },
  {
    teks: "Koper saya hilang dari area pengambilan bagasi.",
    moda: "PESAWAT",
    kategoriAi: "KEAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.93,
    confidencePrioritas: 0.82,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 7,
  },
  {
    teks: "Ada penumpang yang mencoba mencopet di dalam bus.",
    moda: "BUS",
    kategoriAi: "KEAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.95,
    confidencePrioritas: 0.88,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 6,
  },
  {
    teks: "Pintu darurat bus sulit dibuka dan tidak ada petunjuk keselamatan.",
    moda: "BUS",
    kategoriAi: "KEAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.89,
    confidencePrioritas: 0.79,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 6,
  },
  {
    teks: "Rem bus berbunyi tidak normal saat menurunkan penumpang.",
    moda: "BUS",
    kategoriAi: "KEAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.87,
    confidencePrioritas: 0.84,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 5,
  },
  {
    teks: "Saya melihat petugas tidak memeriksa barang bawaan penumpang.",
    moda: "KERETA",
    kategoriAi: null,
    prioritasAi: null,
    confidenceKategori: null,
    confidencePrioritas: null,
    status: "BARU",
    isReviewed: false,
    daysAgo: 5,
  },
  {
    teks: "Ada penumpang yang meminta uang tambahan dengan cara mengancam.",
    moda: "ANGKOT",
    kategoriAi: "KEAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.9,
    confidencePrioritas: 0.86,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 4,
  },
  {
    teks: "Toilet umum di halte bau dan tidak ada sabun.",
    moda: "ANGKOT",
    kategoriAi: "KENYAMANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.85,
    confidencePrioritas: 0.52,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 4,
  },
  {
    teks: "Ruang tunggu berdesakan dan kursi tidak mencukupi.",
    moda: "KERETA",
    kategoriAi: "KENYAMANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.8,
    confidencePrioritas: 0.57,
    status: "BARU",
    isReviewed: false,
    daysAgo: 3,
  },
  {
    teks: "Suara pengumuman terlalu berisik dan mengganggu.",
    moda: "BUS",
    kategoriAi: "KENYAMANAN",
    prioritasAi: "LOW",
    confidenceKategori: 0.73,
    confidencePrioritas: 0.42,
    status: "DITOLAK",
    isReviewed: true,
    daysAgo: 3,
    rejectReason: "Pengumuman merupakan prosedur keselamatan dan tidak dapat dimatikan.",
  },
  {
    teks: "Ventilasi di dalam angkot sangat buruk dan penumpang sesak.",
    moda: "ANGKOT",
    kategoriAi: "KENYAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.83,
    confidencePrioritas: 0.69,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 2,
  },
  {
    teks: "Kursi penumpang kotor dan ada sampah di bawah bangku.",
    moda: "KERETA",
    kategoriAi: "KENYAMANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.87,
    confidencePrioritas: 0.53,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 2,
  },
  {
    teks: "Bus terlambat lebih dari satu jam tanpa penjelasan.",
    moda: "BUS",
    kategoriAi: "KETEPATAN_WAKTU",
    prioritasAi: "HIGH",
    confidenceKategori: 0.92,
    confidencePrioritas: 0.78,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 1,
  },
  {
    teks: "Jadwal keberangkatan kereta berubah mendadak dan pengumuman terlambat.",
    moda: "KERETA",
    kategoriAi: "KETEPATAN_WAKTU",
    prioritasAi: "HIGH",
    confidenceKategori: 0.9,
    confidencePrioritas: 0.75,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 1,
  },
  {
    teks: "Proses boarding lambat sehingga penerbangan tertunda.",
    moda: "PESAWAT",
    kategoriAi: "KEAMANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.66,
    confidencePrioritas: 0.59,
    status: "BARU",
    isReviewed: true,
    daysAgo: 0,
    corrections: [
      {
        field: "kategori",
        finalValue: "KETEPATAN_WAKTU",
        alasan: "Boarding lambat adalah masalah ketepatan waktu, bukan keamanan.",
      },
    ],
  },
  {
    teks: "Saya menunggu bus di halte lebih dari 45 menit.",
    moda: "BUS",
    kategoriAi: "KETEPATAN_WAKTU",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.81,
    confidencePrioritas: 0.61,
    status: "BARU",
    isReviewed: false,
    daysAgo: 0,
  },
  {
    teks: "Antrean tiket di loket sangat panjang dan hanya satu petugas.",
    moda: "KERETA",
    kategoriAi: "KETEPATAN_WAKTU",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.78,
    confidencePrioritas: 0.56,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 13,
  },
  {
    teks: "Perjalanan macet parah dan sopir tidak mencari jalur alternatif.",
    moda: "ANGKOT",
    kategoriAi: "KETEPATAN_WAKTU",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.77,
    confidencePrioritas: 0.6,
    status: "DITOLAK",
    isReviewed: true,
    daysAgo: 11,
    rejectReason: "Kondisi lalu lintas di luar kendali operator.",
  },
  {
    teks: "Penerbangan dibatalkan tanpa informasi pengganti yang jelas.",
    moda: "PESAWAT",
    kategoriAi: "KETEPATAN_WAKTU",
    prioritasAi: "HIGH",
    confidenceKategori: 0.88,
    confidencePrioritas: 0.8,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 10,
  },
  {
    teks: "Petugas loket tidak ramah saat saya bertanya.",
    moda: "KERETA",
    kategoriAi: "PELAYANAN_PETUGAS",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.84,
    confidencePrioritas: 0.5,
    status: "BARU",
    isReviewed: true,
    daysAgo: 9,
  },
  {
    teks: "Pengemudi menolak mengangkut penumpang karena tujuan terlalu dekat.",
    moda: "ANGKOT",
    kategoriAi: "INFORMASI_LAYANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.69,
    confidencePrioritas: 0.64,
    status: "BARU",
    isReviewed: true,
    daysAgo: 8,
    corrections: [
      {
        field: "kategori",
        finalValue: "PELAYANAN_PETUGAS",
        alasan: "Penolakan penumpang termasuk masalah pelayanan petugas.",
      },
    ],
  },
  {
    teks: "Kondektur berbicara kasar kepada penumpang.",
    moda: "BUS",
    kategoriAi: "PELAYANAN_PETUGAS",
    prioritasAi: "HIGH",
    confidenceKategori: 0.86,
    confidencePrioritas: 0.72,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 7,
  },
  {
    teks: "Sopir merokok di dalam angkutan umum.",
    moda: "ANGKOT",
    kategoriAi: "PELAYANAN_PETUGAS",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.9,
    confidencePrioritas: 0.58,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 6,
  },
  {
    teks: "Petugas keamanan tidak membantu saat saya meminta arahan.",
    moda: "KERETA",
    kategoriAi: "PELAYANAN_PETUGAS",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.72,
    confidencePrioritas: 0.48,
    status: "DITOLAK",
    isReviewed: true,
    daysAgo: 5,
    rejectReason: "Laporan kurang detail dan lokasi kejadian tidak dapat diverifikasi.",
  },
  {
    teks: "Masinis tidak memberikan informasi saat kereta berhenti lama.",
    moda: "KERETA",
    kategoriAi: "PELAYANAN_PETUGAS",
    prioritasAi: "LOW",
    confidenceKategori: 0.76,
    confidencePrioritas: 0.45,
    status: "BARU",
    isReviewed: true,
    daysAgo: 4,
  },
  {
    teks: "Petugas boarding membentak penumpang yang terlambat.",
    moda: "PESAWAT",
    kategoriAi: "PELAYANAN_PETUGAS",
    prioritasAi: "HIGH",
    confidenceKategori: 0.81,
    confidencePrioritas: 0.67,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 3,
  },
  {
    teks: "Pengemudi bus menurunkan penumpang di tempat yang tidak seharusnya.",
    moda: "BUS",
    kategoriAi: "PELAYANAN_PETUGAS",
    prioritasAi: "HIGH",
    confidenceKategori: 0.79,
    confidencePrioritas: 0.7,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 3,
  },
  {
    teks: "Petugas tiket menolak membantu penumpang difabel.",
    moda: "KERETA",
    kategoriAi: "KEAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.83,
    confidencePrioritas: 0.73,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 2,
    corrections: [
      {
        field: "kategori",
        finalValue: "PELAYANAN_PETUGAS",
        alasan: "Petugas menolak membantu; ini masalah pelayanan, bukan keamanan.",
      },
    ],
  },
  {
    teks: "Wifi di stasiun tidak dapat terhubung sejak pagi.",
    moda: "KERETA",
    kategoriAi: null,
    prioritasAi: null,
    confidenceKategori: null,
    confidencePrioritas: null,
    status: "BARU",
    isReviewed: false,
    daysAgo: 2,
  },
  {
    teks: "Eskalator menuju lantai keberangkatan berhenti mendadak.",
    moda: "KERETA",
    kategoriAi: "FASILITAS",
    prioritasAi: "HIGH",
    confidenceKategori: 0.85,
    confidencePrioritas: 0.68,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 1,
  },
  {
    teks: "Kursi di ruang tunggu banyak yang rusak.",
    moda: "BUS",
    kategoriAi: "FASILITAS",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.89,
    confidencePrioritas: 0.53,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 1,
  },
  {
    teks: "Papan informasi di halte tidak menyala sejak kemarin.",
    moda: "ANGKOT",
    kategoriAi: "INFORMASI_LAYANAN",
    prioritasAi: "LOW",
    confidenceKategori: 0.82,
    confidencePrioritas: 0.44,
    status: "BARU",
    isReviewed: false,
    daysAgo: 0,
  },
  {
    teks: "Saya tidak menemukan petunjuk arah menuju peron di stasiun.",
    moda: "KERETA",
    kategoriAi: "INFORMASI_LAYANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.75,
    confidencePrioritas: 0.5,
    status: "DITOLAK",
    isReviewed: true,
    daysAgo: 1,
    rejectReason: "Petunjuk arah sudah tersedia di beberapa titik dan akan ditambah bertahap.",
  },
  {
    teks: "Petugas bandara tidak menjelaskan alasan pemeriksaan bagasi tambahan.",
    moda: "PESAWAT",
    kategoriAi: "INFORMASI_LAYANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.67,
    confidencePrioritas: 0.46,
    status: "BARU",
    isReviewed: false,
    daysAgo: 13,
  },
  {
    teks: "Pengumuman perubahan gerbang tidak terdengar jelas.",
    moda: "PESAWAT",
    kategoriAi: "INFORMASI_LAYANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.8,
    confidencePrioritas: 0.49,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 12,
  },
  {
    teks: "Ada bau bahan bakar di dalam bus dan penumpang merasa pusing.",
    moda: "BUS",
    kategoriAi: "KEAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.84,
    confidencePrioritas: 0.81,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 11,
  },
  {
    teks: "Pintu bus tidak tertutup rapat saat perjalanan.",
    moda: "BUS",
    kategoriAi: "KEAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.9,
    confidencePrioritas: 0.83,
    status: "DIPROSES",
    isReviewed: true,
    daysAgo: 10,
  },
  {
    teks: "Saya merasa tidak aman karena lampu di area parkir mati.",
    moda: "KERETA",
    kategoriAi: "KEAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.7,
    confidencePrioritas: 0.65,
    status: "BARU",
    isReviewed: false,
    daysAgo: 9,
  },
  {
    teks: "Kebersihan lantai bus sangat buruk dan ada sisa makanan.",
    moda: "BUS",
    kategoriAi: "KENYAMANAN",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.86,
    confidencePrioritas: 0.51,
    status: "SELESAI",
    isReviewed: true,
    daysAgo: 8,
  },
  {
    teks: "Pengemudi mengendarai angkot terlalu cepat di jalan sempit.",
    moda: "ANGKOT",
    kategoriAi: "KEAMANAN",
    prioritasAi: "HIGH",
    confidenceKategori: 0.73,
    confidencePrioritas: 0.74,
    status: "BARU",
    isReviewed: false,
    daysAgo: 7,
  },
  {
    teks: "Petugas layanan pelanggan tidak merespons keluhan saya melalui email.",
    moda: "PESAWAT",
    kategoriAi: null,
    prioritasAi: null,
    confidenceKategori: null,
    confidencePrioritas: null,
    status: "BARU",
    isReviewed: false,
    daysAgo: 6,
  },
];

function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * HOUR_MS);
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * MINUTE_MS);
}

function formatTanggalWib(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${value("year")}${value("month")}${value("day")}`;
}

function buildProbabilities(
  labels: readonly string[],
  selected: string | null,
  confidence: number | null,
): Record<string, number> | null {
  if (!selected || confidence === null) {
    return null;
  }
  const others = labels.filter((label) => label !== selected);
  const remaining = Math.max(0, 1 - confidence);
  const otherValue = others.length > 0 ? remaining / others.length : 0;
  const raw = labels.map((label) => [label, label === selected ? confidence : otherValue] as const);
  const total = raw.reduce((sum, [, probability]) => sum + probability, 0);
  return Object.fromEntries(
    raw.map(([label, probability]) => [label, Number((probability / total).toFixed(6))]),
  );
}

function finalValue(ticket: SeedTicket, field: "kategori" | "prioritas"): string | null {
  const correction = ticket.corrections?.find((item) => item.field === field);
  if (correction) {
    return correction.finalValue;
  }
  return field === "kategori" ? ticket.kategoriAi : ticket.prioritasAi;
}

async function main(): Promise<void> {
  const now = new Date();

  await prisma.ticketEvent.deleteMany();
  await prisma.correction.deleteMany();
  await prisma.predictionLog.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      email: "admin@demo.local",
      nama: "Admin Demo",
      passwordHash: await hash("Admin#2026", 10),
      peran: "admin",
    },
  });

  let eventCount = 0;
  let predictionCount = 0;
  let correctionCount = 0;

  for (const [index, ticketSeed] of tickets.entries()) {
    const createdAt = new Date(
      now.getTime() - ticketSeed.daysAgo * DAY_MS - ((index % 8) + 1) * HOUR_MS,
    );
    const kode = `TKT-${formatTanggalWib(createdAt)}-${String(index + 1).padStart(4, "0")}`;
    const warga = index < WARGA_DEMO.length ? WARGA_DEMO[index] : null;
    const isWarga = warga !== null;
    const createdById = isWarga ? null : admin.id;
    const reviewerId = admin.id;
    const trackingToken = isWarga ? randomBytes(24).toString("base64url") : null;
    const pelaporNama = warga?.nama ?? null;
    const pelaporKontak = warga?.kontak ? warga.kontak : null;

    const startedAt =
      ticketSeed.status === "DIPROSES" || ticketSeed.status === "SELESAI"
        ? addHours(createdAt, 1 + (index % 5))
        : null;
    const resolvedAt =
      ticketSeed.status === "SELESAI"
        ? addHours(startedAt ?? createdAt, 2 + (index % 15))
        : null;
    const rejectedAt =
      ticketSeed.status === "DITOLAK"
        ? addHours(createdAt, 2 + (index % 6))
        : null;

    const kategoriFinal = finalValue(ticketSeed, "kategori");
    const prioritasFinal = finalValue(ticketSeed, "prioritas");
    const corrections = ticketSeed.corrections ?? [];
    const isAiSuccess = ticketSeed.kategoriAi !== null && ticketSeed.prioritasAi !== null;

    const probabilityKategori = buildProbabilities(
      KATEGORI_LABELS,
      ticketSeed.kategoriAi,
      ticketSeed.confidenceKategori,
    );
    const probabilityPrioritas = buildProbabilities(
      PRIORITAS_LABELS,
      ticketSeed.prioritasAi,
      ticketSeed.confidencePrioritas,
    );
    const latencyMs = isAiSuccess ? 92 + ((index * 17) % 118) : null;

    const outputJson =
      isAiSuccess && probabilityKategori && probabilityPrioritas
        ? JSON.stringify({
            kategori: {
              label: ticketSeed.kategoriAi,
              confidence: ticketSeed.confidenceKategori,
              probabilities: probabilityKategori,
            },
            prioritas: {
              label: ticketSeed.prioritasAi,
              confidence: ticketSeed.confidencePrioritas,
              probabilities: probabilityPrioritas,
            },
            model_version: MODEL_VERSION,
            is_mock: false,
            latency_ms: latencyMs,
          })
        : null;

    const events: Array<{
      tipe: string;
      actorId: string | null;
      nilaiLama?: string | null;
      nilaiBaru?: string | null;
      catatan?: string;
      metadata?: string;
      createdAt: Date;
    }> = [
      {
        tipe: "DIBUAT",
        actorId: createdById,
        catatan: isWarga
          ? "Tiket dibuat oleh warga melalui halaman publik."
          : "Tiket demo dibuat melalui seed.",
        metadata: JSON.stringify({
          sumber: isWarga ? "warga" : "admin",
          urutan: index + 1,
        }),
        createdAt,
      },
    ];

    if (ticketSeed.isReviewed) {
      events.push({
        tipe: "REVIEW",
        actorId: reviewerId,
        catatan:
          corrections.length > 0
            ? "Admin mengoreksi hasil AI."
            : "Admin menyetujui hasil AI.",
        createdAt: addMinutes(createdAt, 30 + (index % 20)),
      });
    }

    for (const correction of corrections) {
      events.push({
        tipe: "KOREKSI",
        actorId: reviewerId,
        nilaiLama:
          correction.field === "kategori" ? ticketSeed.kategoriAi : ticketSeed.prioritasAi,
        nilaiBaru: correction.finalValue,
        catatan: correction.alasan,
        createdAt: addMinutes(createdAt, 45 + (index % 10)),
      });
    }

    if (startedAt) {
      events.push({
        tipe: "STATUS",
        actorId: reviewerId,
        nilaiLama: "BARU",
        nilaiBaru: "DIPROSES",
        catatan: "Tiket mulai ditangani.",
        createdAt: startedAt,
      });
    }

    if (resolvedAt) {
      events.push({
        tipe: "STATUS",
        actorId: reviewerId,
        nilaiLama: "DIPROSES",
        nilaiBaru: "SELESAI",
        catatan: "Penanganan selesai.",
        createdAt: resolvedAt,
      });
    }

    if (rejectedAt) {
      events.push({
        tipe: "STATUS",
        actorId: reviewerId,
        nilaiLama: "BARU",
        nilaiBaru: "DITOLAK",
        catatan: ticketSeed.rejectReason ?? "Tiket ditolak.",
        createdAt: rejectedAt,
      });
    }

    const predictionLog = isAiSuccess
      ? {
          inputTeks: ticketSeed.teks,
          outputJson,
          kategoriLabel: ticketSeed.kategoriAi,
          kategoriConfidence: ticketSeed.confidenceKategori,
          prioritasLabel: ticketSeed.prioritasAi,
          prioritasConfidence: ticketSeed.confidencePrioritas,
          probabilitasKategori: JSON.stringify(probabilityKategori),
          probabilitasPrioritas: JSON.stringify(probabilityPrioritas),
          modelVersion: MODEL_VERSION,
          latencyMs,
          isMock: false,
          createdAt: addMinutes(createdAt, 1),
        }
      : {
          inputTeks: ticketSeed.teks,
          isMock: false,
          errorCode: "AI_UNAVAILABLE",
          errorMessage: "Layanan AI tidak merespons saat tiket dibuat.",
          createdAt: addMinutes(createdAt, 1),
        };

    await prisma.ticket.create({
      data: {
        kode,
        teks: ticketSeed.teks,
        moda: ticketSeed.moda,
        pelaporNama,
        pelaporKontak,
        sumber: isWarga ? "WARGA" : "ADMIN",
        trackingToken,
        status: ticketSeed.status,
        kategoriAi: ticketSeed.kategoriAi,
        prioritasAi: ticketSeed.prioritasAi,
        confidenceKategori: ticketSeed.confidenceKategori,
        confidencePrioritas: ticketSeed.confidencePrioritas,
        kategoriFinal,
        prioritasFinal,
        modelVersion: isAiSuccess ? MODEL_VERSION : null,
        isReviewed: ticketSeed.isReviewed,
        createdAt,
        startedAt,
        resolvedAt,
        rejectedAt,
        createdById,
        updatedById: ticketSeed.isReviewed ? reviewerId : createdById,
        events: { create: events },
        predictionLogs: { create: predictionLog },
        corrections: {
          create: corrections.map((correction) => ({
            field: correction.field,
            nilaiAi:
              correction.field === "kategori" ? ticketSeed.kategoriAi : ticketSeed.prioritasAi,
            nilaiFinal: correction.finalValue,
            alasan: correction.alasan,
            actorId: reviewerId,
            createdAt: addMinutes(createdAt, 45 + (index % 10)),
          })),
        },
      },
    });

    eventCount += events.length;
    predictionCount += 1;
    correctionCount += corrections.length;
  }

  await prisma.setting.createMany({
    data: [
      {
        key: "confidenceThreshold",
        value: "0.70",
        deskripsi: "Ambang confidence kategori untuk menandai tiket perlu review.",
        updatedById: admin.id,
      },
      {
        key: "riskPatternHint",
        value: "true",
        deskripsi: "Tampilkan petunjuk pola rawan salah klasifikasi di UI.",
        updatedById: admin.id,
      },
      {
        key: "priorityDisclaimer",
        value: "Prioritas AI hanya saran; admin menetapkan nilai final.",
        deskripsi: "Teks disclaimer prioritas di UI.",
        updatedById: admin.id,
      },
    ],
  });

  console.log("Seed selesai:");
  console.log(`- ${tickets.length} tiket demo`);
  console.log(`- ${eventCount} TicketEvent`);
  console.log(`- ${predictionCount} PredictionLog`);
  console.log(`- ${correctionCount} Correction`);
  console.log(`- ${WARGA_DEMO.length} tiket warga dengan token status`);
  console.log("- 1 user demo (admin), 3 Setting");
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
