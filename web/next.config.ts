import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // CSV evaluasi dibaca dengan fs saat runtime; pastikan ikut ke fungsi serverless.
  outputFileTracingIncludes: {
    "/api/laporan/evaluasi": ["src/data/tabel_perbandingan_model.csv"],
  },
};

export default nextConfig;
