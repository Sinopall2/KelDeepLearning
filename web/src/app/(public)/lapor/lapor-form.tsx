"use client";

import { useState, type FormEvent } from "react";

import { KATEGORI_LABELS } from "@/types/ai";
import { KATEGORI_TAMPILAN, MODA_LABELS, MODA_TAMPILAN } from "@/types/ticket";

interface FieldError {
  path: string;
  message: string;
}

export function LaporForm() {
  const [teks, setTeks] = useState("");
  const [nama, setNama] = useState("");
  const [moda, setModa] = useState("");
  const [kategori, setKategori] = useState("Ketepatan Waktu");
  const [lokasi, setLokasi] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [error, setError] = useState("");
  const [kode, setKode] = useState("");

  function fieldError(path: string) {
    return errors.find((item) => item.path === path)?.message;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setErrors([]);

    if (teks.trim().length < 10) {
      setErrors([{ path: "teks", message: "Cerita keluhan minimal 10 karakter." }]);
      document.getElementById("lapor-teks")?.focus();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/public/keluhan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teks,
          lokasi: lokasi.trim() || undefined,
          kategoriWarga: KATEGORI_LABELS.find(
            (label) => KATEGORI_TAMPILAN[label] === kategori,
          ),
          moda: moda || undefined,
          pelaporNama: nama.trim() || undefined,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error?.message ?? "Laporan gagal dikirim.");
        setErrors(payload?.error?.fields ?? []);
        return;
      }
      setKode(payload.ticket.kode);
      window.dispatchEvent(new Event("lapoin:ticket-created"));
    } catch {
      setError("Tidak dapat menghubungi server. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  if (kode) {
    return (
      <div className="rounded-2xl border border-[#C0C7D1] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFD84D] text-2xl font-black text-[#25364A]">
          ✓
        </div>
        <p className="mt-6 text-sm font-bold uppercase tracking-[0.16em] text-[#2F78A8]">
          Laporan terkirim
        </p>
        <h2 className="mt-2 text-3xl font-black tracking-tight text-[#25364A]">
          Terima kasih sudah lapor!
        </h2>
        <p className="mt-3 leading-7 text-[#5D6B7A]">
          Simpan kode ini sebagai referensi laporan Anda.
        </p>
        <div className="mt-5 rounded-2xl border border-[#25364A]/15 bg-[#FFF3BD] px-5 py-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#5D6B7A]">Kode laporan</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#25364A]">{kode}</p>
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              setKode("");
              setTeks("");
              setNama("");
              setModa("");
            }}
            className="min-h-11 rounded-xl border border-[#25364A]/20 bg-white px-5 py-3 text-sm font-bold text-[#25364A]"
          >
            Buat laporan baru
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-[#C0C7D1] bg-white p-5 shadow-sm sm:p-7"
      noValidate
    >
      {error ? (
        <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      <div className="mb-5">
        <p className="text-xl font-black">Buat laporan keluhan</p>
        <p className="mt-1 text-sm text-[#707881]">Langsung masuk ke antrean triase posko transportasi.</p>
      </div>

      <div className="mb-5">
        <p className="mb-2 text-sm font-bold">Pilih kategori keluhan</p>
        <div className="flex flex-wrap gap-2">
          {["Ketepatan Waktu", "Fasilitas", "Kenyamanan", "Pelayanan Petugas", "Keamanan"].map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setKategori(item)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                kategori === item
                  ? "bg-[#00507D] text-white"
                  : "border border-[#C0C7D1] bg-[#EEF4F9] text-[#161C20]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5">
        <label htmlFor="lapor-lokasi" className="mb-2 block text-sm font-bold text-[#25364A]">
          Lokasi, rute, atau nomor kendaraan
        </label>
        <input
          id="lapor-lokasi"
          value={lokasi}
          onChange={(event) => setLokasi(event.target.value)}
          placeholder="Contoh: Eskalator Stasiun Manggarai"
          className="min-h-11 w-full rounded-lg border border-[#C0C7D1] bg-[#EEF4F9] px-3 text-sm text-[#25364A] outline-none"
        />
      </div>

      <div>
        <label htmlFor="lapor-teks" className="mb-2 block text-sm font-bold text-[#25364A]">
          Cerita keluhan <span className="text-red-600">*</span>
        </label>
        <textarea
          id="lapor-teks"
          value={teks}
          maxLength={2000}
          onChange={(event) => setTeks(event.target.value)}
          placeholder="Contoh: Bus datang terlambat satu jam di halte Harmoni tanpa pemberitahuan."
          className="min-h-36 w-full resize-y rounded-xl border border-[#D9E5EF] bg-[#FFFDF8] px-4 py-3 text-base text-[#25364A] outline-none placeholder:text-[#7B8997] focus:border-[#2F78A8] focus:ring-4 focus:ring-[#A9D6F5]/45"
          aria-invalid={Boolean(fieldError("teks"))}
        />
        <div className="mt-2 flex justify-between gap-3 text-xs text-[#7B8997]">
          <span>{fieldError("teks") ?? "Minimal 10 karakter"}</span>
          <span className="tabular-nums">{teks.length}/2000</span>
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="lapor-moda" className="mb-2 block text-sm font-bold text-[#25364A]">
            Moda transportasi
          </label>
          <select
            id="lapor-moda"
            value={moda}
            onChange={(event) => setModa(event.target.value)}
            className="min-h-11 w-full rounded-xl border border-[#D9E5EF] bg-white px-3 text-[#25364A] outline-none focus:border-[#2F78A8] focus:ring-4 focus:ring-[#A9D6F5]/45"
          >
            <option value="">Pilih moda (opsional)</option>
            {MODA_LABELS.map((item) => (
              <option key={item} value={item}>
                {MODA_TAMPILAN[item]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="lapor-nama" className="mb-2 block text-sm font-bold text-[#25364A]">
            Nama panggilan
          </label>
          <input
            id="lapor-nama"
            value={nama}
            maxLength={80}
            onChange={(event) => setNama(event.target.value)}
            placeholder="Opsional"
            className="min-h-11 w-full rounded-xl border border-[#D9E5EF] bg-white px-3 text-[#25364A] outline-none placeholder:text-[#7B8997] focus:border-[#2F78A8] focus:ring-4 focus:ring-[#A9D6F5]/45"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-6 flex min-h-12 w-full items-center justify-center rounded-xl bg-[#FFD84D] px-5 py-3 text-sm font-black text-[#25364A] shadow-[4px_4px_0_#25364A] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Mengirim laporan…" : "Kirim laporan"}
      </button>
    </form>
  );
}
