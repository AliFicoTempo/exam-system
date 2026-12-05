"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

interface Participant {
  participant_id: string; full_name: string; nik: string; birth_place: string;
  date_of_birth: string; full_address: string; phone: string; email: string;
}

export default function RemedialPage() {
  const { token } = useParams<{ token: string }>();
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch(`/api/public/remedial/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json() as { participant?: Participant; error?: string };
        if (!response.ok || !body.participant) throw new Error(body.error ?? "Link remidi tidak valid.");
        if (active) {
          sessionStorage.setItem("remedial-token", token);
          sessionStorage.removeItem("exam-registration");
          setParticipant(body.participant);
        }
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Link remidi tidak valid."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);
  return <main className="narrow-wrap">
    <Link href="/" className="text-sm font-semibold text-emerald-800 hover:underline">← Beranda</Link>
    <header className="mb-7 mt-7"><p className="eyebrow">Ujian lanjutan</p><h1 className="page-title">Pendaftaran ujian remidi</h1><p className="page-lead">Tautan ini memuat data peserta terverifikasi untuk ujian remidi. Periksa informasi berikut sebelum melanjutkan.</p></header>
    {loading && <div className="panel panel-pad" role="status">Memverifikasi tautan remidi…</div>}
    {error && <div role="alert" className="status-box status-error">{error}<p className="mt-2 text-sm">Tautan mungkin telah digunakan atau kedaluwarsa. Hubungi administrator jika Anda memerlukan bantuan.</p></div>}
    {participant && <section className="panel panel-pad">
      <div className="flex items-start gap-3"><span className="step-number" aria-hidden="true">✓</span><div><h2 className="text-lg font-bold">Data peserta terverifikasi</h2><p className="muted mt-1 text-sm">Data otomatis terisi dari pendaftaran sebelumnya.</p></div></div>
      <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><dt className="text-xs font-bold uppercase text-slate-500">ID peserta</dt><dd className="mt-1 break-all font-semibold">{participant.participant_id}</dd></div>
        <div><dt className="text-xs font-bold uppercase text-slate-500">Nama lengkap</dt><dd className="mt-1 font-semibold">{participant.full_name}</dd></div>
        <div><dt className="text-xs font-bold uppercase text-slate-500">NIK</dt><dd className="mt-1 font-semibold">{participant.nik}</dd></div>
        <div><dt className="text-xs font-bold uppercase text-slate-500">Tempat lahir</dt><dd className="mt-1 font-semibold">{participant.birth_place}</dd></div>
        <div><dt className="text-xs font-bold uppercase text-slate-500">Tanggal lahir</dt><dd className="mt-1 font-semibold">{new Date(participant.date_of_birth).toLocaleDateString("id-ID", { dateStyle: "long" })}</dd></div>
        <div><dt className="text-xs font-bold uppercase text-slate-500">Nomor WhatsApp</dt><dd className="mt-1 font-semibold">{participant.phone}</dd></div>
        <div><dt className="text-xs font-bold uppercase text-slate-500">Email</dt><dd className="mt-1 break-all font-semibold">{participant.email}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs font-bold uppercase text-slate-500">Alamat lengkap</dt><dd className="mt-1 whitespace-pre-wrap font-semibold">{participant.full_address}</dd></div>
      </dl>
      <Link href="/instructions" className="btn mt-7 w-full">Lanjutkan ke instruksi ujian</Link>
    </section>}
  </main>;
}
