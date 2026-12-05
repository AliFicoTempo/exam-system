"use client";

import { useRef, useState } from "react";
import Image from "next/image";

export default function MediaDropzone({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) { setError("Pilih berkas gambar."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("Ukuran gambar maksimal 8 MB."); return; }
    setPending(true);
    try {
      const body = new FormData(); body.append("file", file);
      const response = await fetch("/api/admin/upload-media", { method: "POST", body });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error ?? "Unggah gambar gagal.");
      onChange(result.url);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unggah gambar gagal."); }
    finally { setPending(false); if (inputRef.current) inputRef.current.value = ""; }
  }
  return <div>
    <span className="field-label">{label}</span>
    <div
      className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        void upload(event.dataTransfer.files[0]);
      }}
    >
      {value && <Image src={value} alt={`Pratinjau ${label.toLowerCase()}`} width={600} height={400} unoptimized className="mb-3 max-h-40 w-auto max-w-full rounded object-contain" />}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-secondary min-h-9 px-3 py-1 text-sm" onClick={() => inputRef.current?.click()} disabled={pending}>{pending ? "Mengunggah…" : value ? "Ganti gambar" : "Pilih gambar"}</button>
        {value && <button type="button" className="text-sm text-red-700 underline" onClick={() => onChange("")}>Hapus</button>}
        <span className="text-xs text-slate-500">JPG, PNG, GIF atau WebP · maks. 8 MB</span>
      </div>
      <p className="mt-2 text-xs text-slate-500">Seret dan lepaskan gambar di area ini, atau pilih berkas.</p>
      <input ref={inputRef} type="file" accept="image/*" className="sr-only" aria-label={`Unggah ${label}`} onChange={(event) => void upload(event.currentTarget.files?.[0])} />
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  </div>;
}
