import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";
import { LapoMotion } from "@/components/ui/LapoMotion";

export const metadata: Metadata = {
  title: {
    default: "LapoIN! - Portal Keluhan Transportasi",
    template: "%s · LapoIN!",
  },
  description:
    "LapoIN! membuat laporan keluhan transportasi lebih mudah ditangani dengan bantuan AI.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <LapoMotion />
        {children}
      </body>
    </html>
  );
}
