"use client";

import { useState } from "react";
import Modal from "@/components/ui/modal";

export default function RemedialLinkModal({ open, onClose, attemptId, participantName }: { open: boolean; onClose: () => void; attemptId: string; participantName: string }) {
  const [reason, setReason] = useState("");
  const [link, setLink] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  async function createLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError(""); setLink("");
    try {
      const response = await fetch("/api/admin/remedial/authorize", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ previous_attempt_id: attemptId, reason }),
      });
      const result = await response.json() as { link?: string; expires_at?: string; error?: string };
      if (!response.ok || !result.link) throw new Error(result.error ?? "Tautan remidi tidak dapat dibuat.");
      setLink(result.link);
      setExpiresAt(result.expires_at ?? "");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Tautan remidi tidak dapat dibuat."); }
    finally { setPending(false); }
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(link); setCopied(true); window.setTimeout(() => setCopied(false), 2000); }
    catch { setError("Gagal menyalin tautan. Pilih dan salin teks tautan secara manual."); }
  }
const whatsappMessage = [
    `Halo, *${participantName}*`,
    "Dalam Test Sebelumnya anda masih *BELUM LULUS*. Silahkan gunakan link berikut ini untuk Remidi :",
    `${link}`,
    "",
    "*Catatan :*",
    "_Link berlaku selama 24jam. Jika dalam waktu 24jam anda tidak mengerjakan test remidi, maka anda dinyatakan *GAGAL* sepenuhnya._",
  ].join("\n");

const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;
  return <Modal open={open} onClose={onClose} title="Terbitkan akses ujian remidi">
    <p className="muted text-sm">Peserta: <strong className="text-slate-800">{participantName}</strong></p>
    {!link ? <form onSubmit={createLink} className="mt-4">
      <label className="field-label" htmlFor="remedial-reason">Alasan pemberian remidi</label>
      <textarea id="remedial-reason" required minLength={1} maxLength={2000} rows={4} value={reason} onChange={(event) => setReason(event.target.value)} className="field-control" placeholder="Jelaskan alasan pemberian akses remidi" />
      {error && <p className="status-box status-error mt-3" role="alert">{error}</p>}
      <div className="mt-5 flex justify-end gap-3"><button type="button" className="btn btn-secondary" onClick={onClose}>Batal</button><button className="btn" disabled={pending || !reason.trim()}>{pending ? "Menerbitkan…" : "Terbitkan tautan"}</button></div>
    </form> : <div className="mt-4">
      <p className="status-box status-success">Tautan remidi dibuat. Berlaku 24 jam sampai {expiresAt ? new Date(expiresAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" }) : "batas waktu server"} dan hanya dapat digunakan sekali.</p>
      <label className="field-label mt-4" htmlFor="remedial-link">Tautan peserta</label>
      <input id="remedial-link" readOnly value={link} className="field-control" onFocus={(event) => event.currentTarget.select()} />
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-3"><button className="btn btn-secondary" onClick={onClose}>Tutup</button><a className="btn btn-secondary" href={whatsappUrl} target="_blank" rel="noreferrer">Kirim via WhatsApp</a><button className="btn" onClick={copyLink}>{copied ? "Tersalin ✓" : "Salin tautan"}</button></div>
    </div>}
  </Modal>;
}
