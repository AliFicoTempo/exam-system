"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Input, Textarea } from "@/components/ui/input";
import DuplicateWarningCard from "@/components/exams/duplicate-warning-card";

type Registration = {
  full_name: string; nik: string; birth_place: string; date_of_birth: string;
  phone: string; email: string; full_address: string;
};

export default function RegistrationForm({ initialValues = {} }: { initialValues?: Partial<Registration> }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [latestPdfUrl, setLatestPdfUrl] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    setWhatsappUrl("");
    setLatestPdfUrl("");
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    data.phone = `62${data.phone}`;
    try {
      const response = await fetch("/api/public/validate-registration", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data),
      });
      const result = await response.json() as { valid?: boolean; message?: string; whatsappUrl?: string; latestPdfUrl?: string; error?: string };
      if (!response.ok && response.status !== 409) throw new Error(result.error ?? "Data pendaftaran tidak valid.");
      if (!result.valid) {
        setMessage(result.message ?? result.error ?? "Data telah terdaftar.");
        setWhatsappUrl(result.whatsappUrl ?? "");
        setLatestPdfUrl(result.latestPdfUrl ?? "");
        return;
      }
      sessionStorage.setItem("exam-registration", JSON.stringify(data));
      sessionStorage.removeItem("remedial-token");
      router.push("/instructions");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Validasi pendaftaran gagal.");
    } finally { setPending(false); }
  }
  return <form onSubmit={submit} className="panel panel-pad grid gap-5 sm:grid-cols-2" aria-label="Formulir pendaftaran peserta">
    <div className="sm:col-span-2"><p className="eyebrow">Data peserta</p><p className="muted mt-1 text-sm">Semua data wajib diisi dan akan digunakan untuk verifikasi peserta.</p></div>
    <Input label="Nama lengkap" name="full_name" autoComplete="name" required maxLength={160} defaultValue={initialValues.full_name} placeholder="Sesuai identitas resmi" />
    <Input label="NIK" name="nik" inputMode="numeric" autoComplete="off" required minLength={16} maxLength={16} pattern="[0-9]{16}" title="Masukkan tepat 16 digit angka" placeholder="16 digit" defaultValue={initialValues.nik} />
    <Input label="Tempat lahir" name="birth_place" required maxLength={120} defaultValue={initialValues.birth_place} />
    <Input label="Tanggal lahir" name="date_of_birth" type="date" required max={new Date().toISOString().slice(0, 10)} defaultValue={initialValues.date_of_birth?.slice(0, 10)} />
    <div>
      <label className="field-label" htmlFor="phone">Nomor WhatsApp</label>
      <div className="flex">
        <span aria-hidden="true" className="flex items-center rounded-l-[.55rem] border border-r-0 border-[#cbd5e1] bg-white px-3 text-slate-600">62</span>
        <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={12} pattern="[0-9]{9,12}" title="Masukkan nomor ponsel tanpa awalan 62" className="field-control min-w-0 flex-1 !rounded-l-none" defaultValue={initialValues.phone?.replace(/^62/, "")} />
      </div>
    </div>
    <Input label="Email aktif" name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={initialValues.email} />
    <div className="sm:col-span-2"><Textarea label="Alamat lengkap" name="full_address" autoComplete="street-address" rows={3} required minLength={4} defaultValue={initialValues.full_address} /></div>
    {message && <div className="sm:col-span-2"><DuplicateWarningCard message={message} whatsappUrl={whatsappUrl} latestPdfUrl={latestPdfUrl} /></div>}
    <button className="btn sm:col-span-2" disabled={pending}>{pending ? "Memverifikasi data…" : "Verifikasi & lanjutkan"}</button>
    <p className="sm:col-span-2 text-center text-xs text-slate-500">Dengan melanjutkan, Anda menyatakan data yang diberikan benar.</p>
  </form>;
}
