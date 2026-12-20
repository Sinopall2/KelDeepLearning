"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Icon } from "@/components/ui/Icon";
import { buttonClass, helpTextClass, inputClass, labelClass } from "@/lib/ui";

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
    <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
      {error ? (
        <p role="alert" className="rounded-md border border-feedback-danger/30 bg-feedback-danger-soft px-3 py-2 text-body-sm text-feedback-danger">
          {error}
        </p>
      ) : null}

      <div>
        <label htmlFor="login-email" className={labelClass}>
          Email
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass}
          placeholder="nama@instansi.go.id"
          aria-invalid={error ? true : undefined}
        />
      </div>

      <div>
        <label htmlFor="login-password" className={labelClass}>
          Password
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={inputClass}
          placeholder="Masukkan password"
          aria-invalid={error ? true : undefined}
        />
      </div>

      <button
        type="submit"
        disabled={loading || email.trim().length === 0 || password.length === 0}
        className={buttonClass({ size: "lg", fullWidth: true })}
        aria-busy={loading}
      >
        {loading ? (
          "Memproses…"
        ) : (
          <>
            Masuk
            <Icon name="arrowRight" size={18} />
          </>
        )}
      </button>

      <p className={helpTextClass}>
        Tidak ada registrasi publik. Hubungi admin bila akun belum tersedia.
      </p>
    </form>
  );
}
