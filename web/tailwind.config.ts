import type { Config } from "tailwindcss";

/**
 * Token desain laporIN! — sumber:
 * docs/design/stitch_laporin_citizen_portal_ui/stitch_laporin_citizen_portal_ui/laporin_design_system.md
 *
 * Nama token lama (canvas, surface, line, ink, brand, feedback, status, priority,
 * category) dipertahankan agar seluruh komponen ikut berubah; nilainya diganti
 * ke palet Stitch. Token Stitch tambahan: sunbeam, sky-tint, skala tipografi
 * display/headline/title/body/label/mono-sm, dan durasi/easing gerak.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F4FAFF",
        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#EEF4F9",
          tint: "#E7F2FF",
          high: "#DCE8F5",
          highest: "#D1E0EE",
        },
        line: {
          DEFAULT: "#DCE3ED",
          strong: "#C0C7D1",
        },
        ink: {
          DEFAULT: "#161C20",
          muted: "#40474F",
          subtle: "#5F6770",
          inverse: "#FFFFFF",
        },
        brand: {
          50: "#E7F2FF",
          100: "#DCE8F5",
          200: "#94CCFF",
          500: "#0369A1",
          600: "#0369A1",
          700: "#00507D",
          800: "#003352",
        },
        sunbeam: {
          DEFAULT: "#FCDF46",
          soft: "#FFF1B9",
          ink: "#393000",
          deep: "#6D5E00",
        },
        "sky-tint": {
          DEFAULT: "#E7F2FF",
          ink: "#003352",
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
          baru: { DEFAULT: "#00507D", soft: "#E7F2FF" },
          diproses: { DEFAULT: "#78350F", soft: "#FFF1B9" },
          selesai: { DEFAULT: "#14532D", soft: "#DCFCE7" },
          ditolak: { DEFAULT: "#93000A", soft: "#FFDAD6" },
          review: { DEFAULT: "#78350F", soft: "#FEF3C7" },
        },
        priority: {
          high: { DEFAULT: "#93000A", soft: "#FFDAD6" },
          medium: { DEFAULT: "#78350F", soft: "#FEF3C7" },
          low: { DEFAULT: "#40474F", soft: "#DCE3ED" },
        },
        feedback: {
          success: { DEFAULT: "#15803D", soft: "#DCFCE7" },
          warning: { DEFAULT: "#B45309", soft: "#FEF3C7" },
          danger: { DEFAULT: "#BA1A1A", soft: "#FFDAD6" },
          info: { DEFAULT: "#00507D", soft: "#E7F2FF" },
        },
      },
      fontFamily: {
        sans: [
          "var(--font-instrument-sans)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Arial",
          "sans-serif",
        ],
        display: [
          "var(--font-red-hat-display)",
          "var(--font-instrument-sans)",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "var(--font-spline-sans-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      fontSize: {
        // Skala Stitch
        "display-lg": ["3rem", { lineHeight: "3.375rem", letterSpacing: "-1px", fontWeight: "800" }],
        "display-lg-mobile": ["2rem", { lineHeight: "2.375rem", letterSpacing: "-0.5px", fontWeight: "800" }],
        "headline-lg": ["2rem", { lineHeight: "2.375rem", letterSpacing: "-0.5px", fontWeight: "700" }],
        "headline-md": ["1.5rem", { lineHeight: "1.875rem", letterSpacing: "-0.25px", fontWeight: "700" }],
        "headline-sm": ["1.125rem", { lineHeight: "1.5rem", fontWeight: "700" }],
        "title-md": ["1rem", { lineHeight: "1.375rem", fontWeight: "600" }],
        "body-lg": ["1rem", { lineHeight: "1.5rem" }],
        "body-md": ["0.875rem", { lineHeight: "1.25rem" }],
        "label-lg": ["0.875rem", { lineHeight: "1.25rem", letterSpacing: "0.1px", fontWeight: "600" }],
        "label-sm": ["0.75rem", { lineHeight: "1rem", letterSpacing: "0.2px", fontWeight: "600" }],
        "mono-sm": ["0.75rem", { lineHeight: "1rem", fontWeight: "500" }],
        // Nama lama, dipetakan ke skala Stitch
        display: ["2rem", { lineHeight: "2.375rem", letterSpacing: "-0.5px", fontWeight: "800" }],
        h1: ["1.5rem", { lineHeight: "1.875rem", letterSpacing: "-0.25px", fontWeight: "700" }],
        h2: ["1.25rem", { lineHeight: "1.625rem", fontWeight: "700" }],
        h3: ["1.125rem", { lineHeight: "1.5rem", fontWeight: "700" }],
        body: ["1rem", { lineHeight: "1.5rem" }],
        "body-sm": ["0.875rem", { lineHeight: "1.25rem" }],
        label: ["0.875rem", { lineHeight: "1.25rem", letterSpacing: "0.1px", fontWeight: "600" }],
        caption: ["0.75rem", { lineHeight: "1rem", letterSpacing: "0.2px" }],
        mono: ["0.8125rem", { lineHeight: "1.25rem", fontWeight: "500" }],
      },
      spacing: {
        sidebar: "16.25rem",
        topbar: "4rem",
        gutters: "1rem",
        "gutters-md": "1.5rem",
        "gutters-lg": "2rem",
        section: "3rem",
      },
      maxWidth: {
        container: "80rem",
        prose: "72ch",
      },
      borderRadius: {
        sm: "6px",
        DEFAULT: "12px",
        md: "12px",
        lg: "16px",
        xl: "24px",
        full: "9999px",
      },
      boxShadow: {
        xs: "0 1px 2px rgba(0,51,82,.05)",
        sm: "0 1px 3px rgba(0,51,82,.08), 0 1px 2px rgba(0,51,82,.04)",
        md: "0 6px 16px -4px rgba(0,51,82,.12)",
        lg: "0 16px 40px -12px rgba(0,51,82,.20)",
        focus: "0 0 0 2px #FFFFFF, 0 0 0 4px #00507D",
        sticker: "3px 3px 0 0 #161C20",
      },
      transitionTimingFunction: {
        standard: "cubic-bezier(0.2, 0, 0, 1)",
        enter: "cubic-bezier(0.16, 1, 0.3, 1)",
        exit: "cubic-bezier(0.3, 0, 1, 1)",
      },
      transitionDuration: {
        140: "140ms",
        150: "150ms",
        200: "200ms",
        380: "380ms",
      },
      backgroundImage: {
        "grid-sky":
          "linear-gradient(rgba(0,80,125,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(0,80,125,.07) 1px, transparent 1px)",
      },
      backgroundSize: {
        "grid-24": "24px 24px",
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
        "rise-in": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "dash-flow": {
          "0%": { strokeDashoffset: "0" },
          "100%": { strokeDashoffset: "-36" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
      },
      animation: {
        shimmer: "shimmer 1.6s linear infinite",
        "fade-in": "fade-in 140ms cubic-bezier(0.2, 0, 0, 1)",
        "rise-in": "rise-in 380ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "pulse-soft": "pulse-soft 1.8s ease-in-out infinite",
        "dash-flow": "dash-flow 1.4s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
