"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Badge from "@/components/ui/badge";
import RemedialLinkModal from "@/components/dashboard/remedial-link-modal";

export type ParticipantAttempt = {
  participant_id: string; full_name: string; nik: string; phone: string; email: string;
  attempt_id: string; attempt_number: number; attempt_status: string;
  started_at: string; completed_at: string | null; result_id: string | null;
  final_score: string | number | null; status_result: string | null;
  pdf_storage_key: string | null; ai_analysis_status: string | null;
};
export default function ParticipantTable({ attempts }: { attempts: ParticipantAttempt[] }) {
  const [query, setQuery] = useState("");
  const [remedial, setRemedial] = useState<ParticipantAttempt | null>(null);
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("id-ID");
    if (!term) return attempts;
    return attempts.filter((item) => [item.full_name, item.nik, item.phone, item.email, item.attempt_id].some((value) => value?.toLocaleLowerCase("id-ID").includes(term)));
  }, [attempts, query]);
  function tone(status: string) { return status === "LULUS" || status === "COMPLETED" ? "green" : status === "GAGAL" || status === "EXPIRED" ? "red" : "amber"; }
  function attemptStatusLabel(status: string) {
    return status === "IN_PROGRESS" ? "PROSES PENILAIAN" : status;
  }
  return <>
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <label className="w-full max-w-md"><span className="field-label">Cari peserta atau percobaan</span><input value={query} onChange={(event) => setQuery(event.target.value)} className="field-control" placeholder="Nama, NIK, email, telepon, atau ID percobaan" /></label>
      <span className="text-sm text-slate-500">{filtered.length} dari {attempts.length} percobaan</span>
    </div>
    <div className="data-table-wrap panel"><table className="data-table">
      <thead><tr><th>Peserta</th><th>Percobaan</th><th>Status ujian</th><th>Hasil</th><th>Skor</th><th>Aksi</th></tr></thead>
      <tbody>{filtered.map((item) => <tr key={item.attempt_id}>
        <td><strong>{item.full_name}</strong><span className="mt-1 block text-xs text-slate-500">{item.email}</span><span className="block text-xs text-slate-500">{item.phone}</span></td>
        <td>#{item.attempt_number}<span className="mt-1 block text-xs text-slate-500">{new Date(item.started_at).toLocaleDateString("id-ID")}</span></td>
        <td><Badge tone={tone(item.attempt_status)}>{attemptStatusLabel(item.attempt_status)}</Badge></td>
        <td>{item.status_result ? <Badge tone={tone(item.status_result)}>{item.status_result}</Badge> : <span className="text-slate-400">—</span>}</td>
        <td>{item.final_score === null ? "—" : Number(item.final_score).toLocaleString("id-ID", { maximumFractionDigits: 2 })}</td>
        <td><div className="flex flex-wrap gap-2"><Link className="btn btn-secondary min-h-9 px-3 py-1 text-xs" href={`/dashboard/participants/${encodeURIComponent(item.attempt_id)}`}>Detail</Link>
          {item.pdf_storage_key?.startsWith("reports/") && <a className="btn btn-secondary min-h-9 px-3 py-1 text-xs" href={`/api/results/${encodeURIComponent(item.attempt_id)}/download-pdf`}>Unduh PDF</a>}
          {item.status_result === "GAGAL" && <button className="btn min-h-9 px-3 py-1 text-xs" onClick={() => setRemedial(item)}>Buat remidi</button>}</div></td>
      </tr>)}</tbody>
    </table></div>
    {filtered.length === 0 && <p className="muted py-8 text-center">{attempts.length ? "Tidak ada peserta yang cocok dengan pencarian." : "Belum ada data percobaan dari server."}</p>}
    {remedial && <RemedialLinkModal open={Boolean(remedial)} onClose={() => setRemedial(null)} attemptId={remedial.attempt_id} participantName={remedial.full_name} />}
  </>;
}
