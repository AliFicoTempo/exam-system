"use client";

import { useState, type FormEvent } from "react";

export default function ItUnlockPage() {
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);
  const [showCode, setShowCode] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    setSuccess(false);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/auth/it-unlock", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: form.get("code") }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Pembukaan kunci gagal.");
      setMessage("Kunci admin berhasil direset. Silakan kembali ke halaman login.");
      setSuccess(true);
      formElement.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Pembukaan kunci gagal.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-6">
      <form onSubmit={submit} className="w-full rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">IT Unlock</p>
        <h1 className="mt-2 text-2xl font-bold">Buka kunci admin</h1>
        <p className="mt-2 text-sm text-slate-600">Masukkan kode UNLOCK untuk mereset status kunci admin.</p>
        <label className="mt-6 block text-sm font-medium" htmlFor="code">Kode UNLOCK</label>
        <div className="relative mt-1">
          <input id="code" name="code" type={showCode ? "text" : "password"} autoComplete="off" required maxLength={256}
            className="w-full rounded-md border border-slate-300 px-3 py-2 pr-28" />
          <button type="button" className="absolute inset-y-0 right-0 px-3 text-lg text-slate-600 hover:text-slate-900"
            aria-label={showCode ? "Sembunyikan kode UNLOCK" : "Tampilkan kode UNLOCK"} title={showCode ? "Sembunyikan kode UNLOCK" : "Tampilkan kode UNLOCK"}
            aria-pressed={showCode} onClick={() => setShowCode((visible) => !visible)}>
            <span aria-hidden="true">{showCode ? "🔓" : "🔒"}</span>
          </button>
        </div>
        {message && <p role="status" className={`mt-4 text-sm ${success ? "text-emerald-700" : "text-red-700"}`}>{message}</p>}
        <button disabled={pending} className="mt-6 w-full rounded-md bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-60">
          {pending ? "Memverifikasi..." : "Reset kunci"}
        </button>
        <a href="/admin" className="mt-4 block text-sm text-blue-700 underline">Kembali ke login</a>
      </form>
    </main>
  );
}
