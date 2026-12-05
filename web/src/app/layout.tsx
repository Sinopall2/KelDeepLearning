import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "AI Customer Service & Ticket Management",
  description:
    "Manajemen tiket keluhan transportasi dengan klasifikasi kategori dan prioritas berbantuan IndoBERT.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
