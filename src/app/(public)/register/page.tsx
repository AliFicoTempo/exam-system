import Link from "next/link";
import RegistrationForm from "@/components/exams/registration-form";

export default function RegistrationPage() {
  return <main className="narrow-wrap">
    <Link href="/" className="text-sm font-semibold text-emerald-800 hover:underline">← Beranda</Link>
    <header className="mb-7 mt-7"><p className="eyebrow">Langkah 1 dari 3</p><h1 className="page-title">Pendaftaran peserta</h1><p className="page-lead">Lengkapi seluruh data di bawah. Informasi ini dipakai untuk memvalidasi pendaftaran sebelum ujian.</p></header>
    <RegistrationForm />
    <p className="mt-5 text-center text-sm text-slate-500">Sudah pernah mengikuti ujian? Hubungi administrator untuk bantuan.</p>
  </main>;
}
