import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AI Customer Service & Ticket Management",
    template: "%s · AI Ticket",
  },
  description:
    "Manajemen tiket keluhan transportasi dengan klasifikasi kategori dan prioritas berbantuan IndoBERT.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
