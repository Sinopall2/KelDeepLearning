import type { Config } from "tailwindcss";

/**
 * Token desain — sumber: docs/design/design_tokens.md
 *
 * Catatan: file ini disiapkan pada Fase 2 sebagai referensi visual.
 * Fase 3 menyambungkannya ke PostCSS/globals.css. Bila scaffold Next.js
 * memakai Tailwind v4 (CSS-first), pindahkan nilai yang sama ke `@theme`
 * tanpa mengubah nama token atau hex.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#FFFDF6",
        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#F2F8FD",
        },
        line: "#D9E5EF",
        ink: {
          DEFAULT: "#25364A",
          muted: "#5D6B7A",
          subtle: "#7B8997",
          inverse: "#FFFFFF",
        },
        brand: {
          50: "#FFF9DF",
          100: "#FFF3BD",
          500: "#A9D6F5",
          600: "#73B4DE",
          700: "#2F78A8",
          800: "#25364A",
        },
        category: {
          fasilitas: { DEFAULT: "#075985", soft: "#E0F2FE" },
          informasi: { DEFAULT: "#3730A3", soft: "#E0E7FF" },
          keamanan: { DEFAULT: "#991B1B", soft: "#FEE2E2" },
          kenyamanan: { DEFAULT: "#065F46", soft: "#D1FAE5" },
          ketepatan: { DEFAULT: "#92400E", soft: "#FEF3C7" },
          pelayanan: { DEFAULT: "#6B21A8", soft: "#F3E8FF" },
        },
        status: {
          baru: { DEFAULT: "#1D4ED8", soft: "#DBEAFE" },
          diproses: { DEFAULT: "#4338CA", soft: "#E0E7FF" },
          selesai: { DEFAULT: "#047857", soft: "#D1FAE5" },
          ditolak: { DEFAULT: "#B91C1C", soft: "#FEE2E2" },
          review: { DEFAULT: "#92400E", soft: "#FEF3C7" },
        },
        priority: {
          high: { DEFAULT: "#B91C1C", soft: "#FEE2E2" },
          medium: { DEFAULT: "#92400E", soft: "#FEF3C7" },
          low: { DEFAULT: "#334155", soft: "#E2E8F0" },
        },
        feedback: {
          success: { DEFAULT: "#047857", soft: "#D1FAE5" },
          warning: { DEFAULT: "#92400E", soft: "#FEF3C7" },
          danger: { DEFAULT: "#B91C1C", soft: "#FEE2E2" },
          info: { DEFAULT: "#0369A1", soft: "#E0F2FE" },
        },
      },
      fontFamily: {
        sans: [
          "var(--font-plus-jakarta, ui-sans-serif)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "var(--font-jetbrains-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      fontSize: {
        display: ["1.875rem", { lineHeight: "2.25rem", fontWeight: "700" }],
        h1: ["1.5rem", { lineHeight: "2rem", fontWeight: "600" }],
        h2: ["1.25rem", { lineHeight: "1.75rem", fontWeight: "600" }],
        h3: ["1rem", { lineHeight: "1.5rem", fontWeight: "600" }],
        body: ["1rem", { lineHeight: "1.6" }],
        "body-sm": ["0.875rem", { lineHeight: "1.5" }],
        label: ["0.875rem", { lineHeight: "1.25rem", fontWeight: "500" }],
        caption: ["0.75rem", { lineHeight: "1rem" }],
        mono: ["0.8125rem", { lineHeight: "1.25rem", fontWeight: "500" }],
      },
      spacing: {
        sidebar: "16rem",
        topbar: "4rem",
        gutters: "1rem",
        "gutters-md": "1.5rem",
        "gutters-lg": "2rem",
      },
      maxWidth: {
        container: "80rem",
        prose: "72ch",
      },
      borderRadius: {
        sm: "6px",
        md: "8px",
        lg: "12px",
        xl: "16px",
        full: "9999px",
      },
      boxShadow: {
        xs: "0 1px 2px rgba(15,23,42,.06)",
        sm: "0 1px 3px rgba(15,23,42,.10), 0 1px 2px rgba(15,23,42,.06)",
        md: "0 4px 12px rgba(15,23,42,.10)",
        lg: "0 12px 32px rgba(15,23,42,.16)",
        focus: "0 0 0 2px #FFFFFF, 0 0 0 4px #0F766E",
      },
      transitionTimingFunction: {
        standard: "cubic-bezier(0.2, 0, 0, 1)",
      },
      transitionDuration: {
        150: "150ms",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(2px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
      },
      animation: {
        shimmer: "shimmer 1.6s linear infinite",
        "fade-in": "fade-in 150ms cubic-bezier(0.2, 0, 0, 1)",
        "pulse-soft": "pulse-soft 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
