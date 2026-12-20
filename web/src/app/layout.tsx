import type { Metadata } from "next";
import { Instrument_Sans, Red_Hat_Display, Spline_Sans_Mono } from "next/font/google";
import type { ReactNode } from "react";

import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const redHatDisplay = Red_Hat_Display({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-red-hat-display",
  display: "swap",
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-spline-sans-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "laporIN! — Laporan keluhan transportasi publik",
    template: "%s · laporIN!",
  },
  description:
    "laporIN! menghubungkan keluhan warga tentang transportasi publik dengan petugas posko, dibantu klasifikasi kategori dan saran prioritas berbasis IndoBERT.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="id"
      className={`${instrumentSans.variable} ${redHatDisplay.variable} ${splineSansMono.variable}`}
    >
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
