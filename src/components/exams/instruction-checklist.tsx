"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const instructions = [
  "Saya memahami ujian awal hanya dapat diikuti satu kali dan setiap jawaban yang dikirim akan dikunci.",
  "Saya akan mengerjakan ujian secara mandiri tanpa bantuan orang lain atau sumber yang tidak diizinkan.",
  "Saya memahami perpindahan tab dapat tercatat sebagai pelanggaran dan dapat memengaruhi ujian.",
  "Saya telah menyiapkan waktu dan koneksi internet yang stabil sebelum memulai ujian.",
];

export default function InstructionChecklist() {
  const [accepted, setAccepted] = useState<boolean[]>(instructions.map(() => false));
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();
  const allAccepted = accepted.every(Boolean);
  async function startExam() {
    setPending(true); setMessage("");
    try {
      const remedialToken = sessionStorage.getItem("remedial-token");
      const registrationText = sessionStorage.getItem("exam-registration");
      if (!remedialToken && !registrationText) throw new Error("Data pendaftaran tidak ditemukan. Silakan kembali ke halaman pendaftaran.");
      const endpoint = remedialToken ? "/api/exam/start-remedial" : "/api/exam/start";
      const data = remedialToken
        ? { token: remedialToken, instructionsAccepted: allAccepted }
        : { ...JSON.parse(registrationText ?? "{}"), instructionsAccepted: allAccepted };
      const response = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json() as { attemptId?: string; error?: string };
      if (!response.ok || !result.attemptId) throw new Error(result.error ?? "Ujian tidak dapat dimulai.");
      sessionStorage.removeItem("exam-registration");
      sessionStorage.removeItem("remedial-token");
      router.replace(`/exam/${encodeURIComponent(result.attemptId)}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ujian tidak dapat dimulai.");
    } finally { setPending(false); }
  }
  return <section className="panel panel-pad">
    <h2 className="text-xl font-bold">Pernyataan persetujuan</h2>
    <p className="muted mt-2 text-sm">Centang setiap pernyataan untuk memastikan Anda siap mengikuti ujian.</p>
    <div className="mt-5 space-y-3">
      {instructions.map((item, index) => <label key={item} data-sound-effect="toggle" className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50">
        <input type="checkbox" checked={accepted[index]} onChange={(event) => setAccepted((current) => current.map((value, i) => i === index ? event.target.checked : value))} className="mt-1 h-4 w-4 accent-emerald-800" />
        <span className="text-sm leading-6">{item}</span>
      </label>)}
    </div>
    {message && <p role="alert" className="status-box status-error mt-4">{message}</p>}
    <button className="btn mt-6 w-full" disabled={!allAccepted || pending} onClick={startExam}>{pending ? "Menyiapkan ujian…" : "Saya setuju — mulai ujian"}</button>
    <p className="mt-3 text-center text-xs text-slate-500">Tombol aktif setelah seluruh pernyataan disetujui.</p>
  </section>;
}
