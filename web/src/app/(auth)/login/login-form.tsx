"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { motion } from "motion/react";

import { labelClass } from "@/lib/ui";

interface LoginErrorResponse {
  error?: {
    message?: string;
    fields?: Array<{ path: string; message: string }>;
  };
}

export function LoginForm({ nextPath }: { nextPath: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as LoginErrorResponse | null;
        setError(payload?.error?.message ?? "Email atau password salah.");
        setLoading(false);
        return;
      }

      const target = nextPath ?? "/tickets";
      router.replace(target);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <motion.form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-xl border border-[#D1E0EE] bg-white p-5 shadow-sm sm:p-6"
        noValidate
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      >
        {error ? (
          <p role="alert" className="rounded-md border border-feedback-danger/30 bg-feedback-danger-soft px-3 py-2 text-body-sm text-feedback-danger">
            {error}
          </p>
        ) : null}

        <div>
          <label htmlFor="login-email" className={`${labelClass} font-semibold`}>
            Email
          </label>
          <div className="relative">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#707881]" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m4 7 8 6 8-6" />
            </svg>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              inputMode="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="min-h-11 w-full rounded-md border border-[#C0C7D1] bg-[#EEF4F9] py-2.5 pl-10 pr-3.5 text-sm text-[#25364A] outline-none placeholder:text-[#707881] focus:border-[#00507D] focus:ring-2 focus:ring-[#A9D6F5]"
              placeholder="nama@instansi.go.id"
              aria-invalid={error ? true : undefined}
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className={`${labelClass} font-semibold`}>
            Password
          </label>
          <div className="relative">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#707881]" aria-hidden="true">
              <rect x="4" y="10" width="16" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" strokeLinecap="round" />
            </svg>
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="min-h-11 w-full rounded-md border border-[#C0C7D1] bg-[#EEF4F9] py-2.5 pl-10 pr-11 text-sm text-[#25364A] outline-none placeholder:text-[#707881] focus:border-[#00507D] focus:ring-2 focus:ring-[#A9D6F5]"
              placeholder="Masukkan kata sandi"
              aria-invalid={error ? true : undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={showPassword}
              title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md bg-white text-[#25364A] hover:bg-[#E7F2FF] hover:text-[#00507D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00507D]"
            >
              {showPassword ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
                  <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                  <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.5 0 9 7 9 7a15.4 15.4 0 0 1-3.1 3.8M6.2 6.2C3.9 7.7 3 12 3 12s3.5 7 9 7a9.7 9.7 0 0 0 3-.5" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
                  <path d="M3 12s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7Z" />
                  <circle cx="12" cy="12" r="2.5" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || email.trim().length === 0 || password.length === 0}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#00507D] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0369A1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00507D] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          aria-busy={loading}
        >
          {loading ? "Memproses…" : "Masuk"}
          <span aria-hidden="true">→</span>
        </button>

        <p className="text-xs leading-5 text-[#7F1D1D]">
          Tidak ada registrasi publik. Hubungi admin bila akun belum tersedia.
        </p>
      </motion.form>

    </div>
  );
}
