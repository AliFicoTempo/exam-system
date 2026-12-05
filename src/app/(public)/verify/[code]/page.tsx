"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";

type Verification = {
  valid?: boolean;
  participantName?: string;
  attemptNumber?: number;
  generatedAt?: string;
  pdfHash?: string;
  error?: string;
};
export default function VerifyPage() {
  const { code } = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const resultId = searchParams.get("resultId") ?? "";
  const [verification, setVerification] = useState<Verification | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    if (!resultId || !code) return () => { active = false; };
    const query = new URLSearchParams({ resultId, code });
    fetch(`/api/public/verify?${query.toString()}`, { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json() as Verification;
        if (!response.ok) throw new Error(body.error ?? "Dokumen tidak dapat diverifikasi.");
        if (active) setVerification(body);
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Dokumen tidak dapat diverifikasi."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [code, resultId]);
  const isValid = verification?.valid === true;
  const missingParams = !resultId || !code;
  return <main className="narrow-wrap">
    <Link href="/" className="brand-mark"><span className="brand-icon" aria-hidden="true">A</span><span>Asesmen Kompetensi</span></Link>
    <section className="panel panel-pad mt-10 text-center">
      <div className={`mx-auto grid h-14 w-14 place-items-center rounded-full text-2xl ${loading && !missingParams ? "bg-slate-100 text-slate-500" : isValid ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`} aria-hidden="true">{loading && !missingParams ? "…" : isValid ? "✓" : "!"}</div>
      <p className="eyebrow mt-5">Verifikasi dokumen</p>
      <h1 className="mt-2 text-2xl font-bold">{missingParams ? "Tautan verifikasi tidak lengkap" : loading ? "Memeriksa keaslian…" : isValid ? "Dokumen terverifikasi" : "Verifikasi tidak berhasil"}</h1>
      {loading && !missingParams && <p className="muted mt-3" role="status">Memeriksa kode dengan data hasil resmi.</p>}
      {(error || missingParams) && <p className="status-box status-error mt-5 text-left" role="alert">{error || "Periksa kembali tautan pada dokumen."}</p>}
      {!loading && verification && <div className={`status-box mt-5 text-left ${isValid ? "status-success" : "status-error"}`}>
        <p className="font-bold">{isValid ? "Kode ini cocok dengan dokumen hasil asesmen resmi." : "Dokumen tidak dapat dipastikan keasliannya."}</p>
        {verification.participantName && <p className="mt-2">Peserta: <strong>{verification.participantName}</strong></p>}
        {verification.attemptNumber && <p className="mt-1">Percobaan: {verification.attemptNumber}</p>}
        {verification.generatedAt && <p className="mt-1">Tanggal terbit: {new Date(verification.generatedAt).toLocaleDateString("id-ID", { dateStyle: "long" })}</p>}
        {verification.pdfHash && <p className="mt-1 break-all text-xs">SHA-256: {verification.pdfHash}</p>}
        {verification.error && <p className="mt-2">{verification.error}</p>}
      </div>}
      <dl className="mt-5 grid gap-2 text-left text-xs text-slate-500 sm:grid-cols-2"><div><dt className="font-bold">ID hasil</dt><dd className="break-all">{resultId || "Tidak tersedia"}</dd></div><div><dt className="font-bold">Kode</dt><dd className="break-all">{code}</dd></div></dl>
      <Link href="/" className="btn btn-secondary mt-6">Kembali ke beranda</Link>
    </section>
  </main>;
}
