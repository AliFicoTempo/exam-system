"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          username: form.get("username"),
          password: form.get("password"),
        }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Login gagal.");
      router.replace("/dashboard");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Login gagal.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-6">
      <form onSubmit={submit} className="w-full rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">Administrator</p>
        <h1 className="mt-2 text-2xl font-bold">Masuk ke dashboard</h1>
        <label className="mt-6 block text-sm font-medium" htmlFor="username">Username</label>
        <input id="username" name="username" autoComplete="username" required maxLength={80}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
        <label className="mt-4 block text-sm font-medium" htmlFor="password">Password</label>
        <div className="relative mt-1">
          <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required
            className="w-full rounded-md border border-slate-300 px-3 py-2 pr-28" />
          <button type="button" className="absolute inset-y-0 right-0 px-3 text-lg text-slate-600 hover:text-slate-900"
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"} title={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
            <span aria-hidden="true">{showPassword ? "🔓" : "🔒"}</span>
          </button>
        </div>
        {message && <p role="alert" className="mt-4 text-sm text-red-700">{message}</p>}
        <button disabled={pending} className="mt-6 w-full rounded-md bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-60">
          {pending ? "Memeriksa..." : "Masuk"}
        </button>
        <a href="/it-unlock" className="mt-4 block text-sm text-blue-700 underline">IT Unlock</a>
      </form>
    </main>
  );
}
