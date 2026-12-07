"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

type Template = {
  template_id: string; version_number: number; template_name: string; template_status: string;
  created_at: string; published_at: string | null; html_template: string; css_template: string;
};
const starterHtml = `<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><title>Laporan - {{nama_lengkap}}</title><style>{{CSS_TEMPLATE}}</style></head>
<body>
<header class="report-header">
  <img src="{{logo_perusahaan}}" alt="Logo perusahaan">
  <p class="eyebrow">CONFIDENTIAL ASSESSMENT DOSSIER • ATTEMPT #{{attempt_number}}</p>
  <h1>Laporan Evaluasi Kompetensi &amp; Profil Kepribadian</h1>
  <p>ID: {{participant_id}} · REF: {{verification_code}}</p>
</header>
<main>
  <section><h2>Profil peserta</h2><p>{{nama_lengkap}} · {{nik_ktp}}</p><p>{{tempat_lahir}}, {{tanggal_lahir}}</p><p>{{completed_at}}</p></section>
  <section class="score {{status_class}}"><h2>Skor kompetensi</h2><strong>{{final_score}}</strong><span>{{status_result}}</span></section>
  <section><h2>Pilar capaian kategori</h2><div class="columns">{{CATEGORY_CHART_COLUMNS}}</div></section>
  <section><h2>Spektrum indikator subkategori</h2>{{SUBCATEGORY_CHART_ROWS}}</section>
  <section><h2>Profil DISC</h2><p>D {{dominance}}% · I {{influence}}% · S {{steadiness}}% · C {{conscientiousness}}%</p>
    <div class="compass"><i class="petal" style="width:{{disc_left_pct}}%;height:{{disc_top_pct}}%"></i>
    <i class="petal" style="width:{{disc_right_pct}}%;height:{{disc_bottom_pct}}%"></i></div></section>
  <section><h2>Ringkasan DISC</h2><p>{{ai_disc_summary}}</p><ul>{{ai_disc_pros_html}}</ul><ul>{{ai_disc_cons_html}}</ul></section>
  <section><h2>{{ai_strength_tagline}}</h2><p>{{ai_strength_text}}</p>
    <h2>{{ai_weakness_tagline}}</h2><p>{{ai_weakness_text}}</p>
    <h2>{{ai_development_tagline}}</h2><p>{{ai_development_text}}</p></section>
  <section class="disclaimer-alert" role="alert"><strong>DISCLAIMER &amp; BATASAN TANGGUNG JAWAB HUKUM</strong>
    <p>Hasil tes ini HANYA merepresentasikan kompetensi, karakter, dan kondisi peserta pada saat ujian. Penggunaan di luar keperluan penilaian wajib berdasarkan persetujuan tertulis dan ketentuan hukum yang berlaku.</p></section>
</main>
<footer>Verifikasi: {{verification_link}} · Portal: {{verification_url}} · Dicetak {{created_at}}</footer>
</body></html>`;
const starterCss = `@page { size: A4 portrait; margin: 14mm; }
* { box-sizing: border-box; }
body { font: 14px Arial, sans-serif; color: #172033; padding: 24px; }
.report-header { border-bottom: 4px solid #d97706; padding-bottom: 20px; }
.report-header img { max-height: 34px; max-width: 180px; }
.eyebrow { color: #174e43; letter-spacing: .16em; font-size: 11px; }
h1 { font-size: 28px; } section { border-bottom: 1px solid #e2e8f0; min-height: 72px; padding: 10px 0; }
h2 { font-size: 16px; } footer { color: #64748b; font-size: 11px; margin-top: 30px; }
.columns { display: flex; gap: 18px; } .score { background: #f8fafc; padding: 16px; }
.compass { width: 180px; height: 180px; border: 1px solid #cbd5e1; position: relative; }
.petal { display: block; position: absolute; background: #2563eb55; left: 0; top: 0; }
.disclaimer-alert { color: #991b1b; background: #fef2f2; border: 3px solid #dc2626; padding: 14px; }`;

export default function TemplateEditorPane() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [name, setName] = useState("");
  const [htmlTemplate, setHtmlTemplate] = useState("");
  const [cssTemplate, setCssTemplate] = useState("");
  const [previewHtml, setPreviewHtml] = useState("");
  const [listError, setListError] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveNotice, setSaveNotice] = useState("");
  const [savedDraftId, setSavedDraftId] = useState("");
  const [pendingSave, setPendingSave] = useState(false);
  const [previewState, setPreviewState] = useState("Tambahkan markup untuk memulai pratinjau.");
  const [publishing, setPublishing] = useState("");
  const editorRef = useRef<HTMLElement>(null);
  const previewVersion = useRef(0);

  const loadTemplates = useCallback(async () => {
    setListError("");
    const response = await fetch("/api/admin/pdf-templates", { cache: "no-store" });
    const body = await response.json() as { templates?: Template[]; error?: string };
    if (!response.ok) throw new Error(body.error ?? "Gagal memuat versi template.");
    const items = body.templates ?? [];
    setTemplates(items);
    return items;
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadTemplates().catch((cause: unknown) => setListError(cause instanceof Error ? cause.message : "Gagal memuat versi template."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadTemplates]);

  useEffect(() => {
    const hasMarkup = Boolean(htmlTemplate.trim());
    const version = ++previewVersion.current;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (!hasMarkup) {
        setPreviewHtml("");
        setPreviewError("");
        setPreviewState("Tambahkan markup untuk memulai pratinjau.");
        return;
      }
      setPreviewState("Membangun pratinjau…");
      setPreviewError("");
      try {
        const response = await fetch("/api/admin/pdf-templates/preview", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ html_template: htmlTemplate, css_template: cssTemplate }), signal: controller.signal,
        });
        const body = await response.json() as { html?: string; error?: string };
        if (!response.ok || typeof body.html !== "string") throw new Error(body.error ?? "Pratinjau tidak tersedia.");
        if (version === previewVersion.current) { setPreviewHtml(body.html); setPreviewState("Pratinjau siap"); }
      } catch (cause) {
        if (controller.signal.aborted) return;
        if (version === previewVersion.current) {
          setPreviewError(cause instanceof Error ? cause.message : "Pratinjau tidak tersedia.");
          setPreviewState("Gagal membangun pratinjau.");
        }
      }
    }, hasMarkup ? 350 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [htmlTemplate, cssTemplate]);

  async function saveTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPendingSave(true); setSaveError(""); setSaveNotice("");
    try {
      const response = await fetch("/api/admin/pdf-templates", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ template_name: name.trim(), html_template: htmlTemplate, css_template: cssTemplate }),
      });
      const body = await response.json() as { template?: Pick<Template, "template_id" | "version_number" | "template_name" | "template_status">; error?: string };
      if (!response.ok || !body.template) throw new Error(body.error ?? "Template tidak dapat disimpan.");
      setSelectedTemplateId(body.template.template_id);
      setSavedDraftId(body.template.template_id);
      const updatedTemplates = await loadTemplates();
      const created = updatedTemplates.find((item) => item.template_id === body.template?.template_id && item.version_number === body.template.version_number);
      if (created) {
        setName(created.template_name);
        setHtmlTemplate(created.html_template);
        setCssTemplate(created.css_template);
      }
      setSaveError("");
      setSaveNotice("Versi template tersimpan sebagai draft. Publikasikan agar digunakan untuk PDF yang dibuat berikutnya.");
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (cause) { setSaveError(cause instanceof Error ? cause.message : "Template tidak dapat disimpan."); }
    finally { setPendingSave(false); }
  }
  async function publish(templateId: string) {
    setPublishing(templateId); setListError("");
    try {
      const response = await fetch(`/api/admin/pdf-templates/${encodeURIComponent(templateId)}/publish`, { method: "POST" });
      const body = await response.json() as { published?: boolean; error?: string };
      if (!response.ok || !body.published) throw new Error(body.error ?? "Template tidak dapat diterbitkan.");
      await loadTemplates();
      if (savedDraftId === templateId) {
        setSavedDraftId("");
        setSaveNotice("Template berhasil dipublikasikan untuk PDF yang dibuat berikutnya.");
      }
    } catch (cause) { setListError(cause instanceof Error ? cause.message : "Template tidak dapat diterbitkan."); }
    finally { setPublishing(""); }
  }
  function useStarter() { setHtmlTemplate(starterHtml); setCssTemplate(starterCss); setPreviewError(""); }
  function editTemplate(template: Template) {
    setSelectedTemplateId(template.template_id);
    setSavedDraftId("");
    setName(template.template_name);
    setHtmlTemplate(template.html_template);
    setCssTemplate(template.css_template);
    setSaveError("");
    setSaveNotice("");
    setPreviewError("");
    editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return <div className="space-y-6">
    <section ref={editorRef} className="panel panel-pad">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold">Editor template</h2><p className="muted mt-1 text-sm">Tulis markup HTML dan CSS laporan. Pratinjau berasal dari endpoint server.</p></div><button type="button" className="btn btn-secondary min-h-9 px-3 py-1 text-sm" onClick={useStarter}>Muat kerangka awal</button></div>
      <form onSubmit={saveTemplate} className="space-y-4">
        <label className="block"><span className="field-label">Nama template</span><input className="field-control" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Contoh: Laporan asesmen standar" /></label>
        {selectedTemplateId && <p className="text-xs text-slate-500">Menyunting isi template <code>{selectedTemplateId}</code>. Simpan akan membuat versi baru.</p>}
        <label className="block"><span className="field-label">HTML template</span><textarea className="field-control min-h-64 font-mono text-xs leading-5" required value={htmlTemplate} onChange={(event) => setHtmlTemplate(event.target.value)} spellCheck={false} aria-label="Kode HTML template" placeholder="Tulis markup template HTML…" /></label>
        <label className="block"><span className="field-label">CSS template</span><textarea className="field-control min-h-48 font-mono text-xs leading-5" value={cssTemplate} onChange={(event) => setCssTemplate(event.target.value)} spellCheck={false} aria-label="Kode CSS template" placeholder="Tulis stylesheet template…" /></label>
        <p className="text-xs text-slate-500" aria-live="polite">{previewState}</p>
        {previewError && <p className="status-box status-error" role="alert">{previewError}</p>}
        {saveError && <p className="status-box status-error" role="alert">{saveError}</p>}
        {saveNotice && <p className="status-box" role="status">{saveNotice}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={pendingSave || !name.trim() || !htmlTemplate.trim()}>{pendingSave ? "Menyimpan…" : "Simpan versi template"}</button>
          {savedDraftId && <button type="button" className="btn btn-secondary" disabled={publishing === savedDraftId} onClick={() => void publish(savedDraftId)}>{publishing === savedDraftId ? "Mempublikasikan…" : "Publikasikan versi ini"}</button>}
        </div>
      </form>
    </section>
    <section className="panel overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4"><div><h2 className="font-bold">Pratinjau langsung</h2><p className="muted mt-1 text-xs">Konten dirender di iframe terisolasi tanpa akses ke halaman admin.</p></div><span className="badge">{previewState}</span></header>
      {previewHtml ? <iframe title="Pratinjau template PDF" srcDoc={previewHtml} sandbox="" referrerPolicy="no-referrer" className="h-[620px] w-full bg-white" /> : <div className="grid min-h-64 place-items-center p-8 text-center text-sm text-slate-500">{previewError || "Pratinjau akan muncul di sini setelah markup berhasil diproses oleh server."}</div>}
    </section>
    <section className="panel panel-pad">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Versi template tersimpan</h2><p className="muted mt-1 text-sm">Status dan publikasi berasal dari daftar template server.</p></div><button type="button" className="btn btn-secondary min-h-9 px-3 py-1 text-sm" onClick={() => void loadTemplates().catch((cause: unknown) => setListError(cause instanceof Error ? cause.message : "Gagal memuat template."))}>Muat ulang</button></div>
      {listError && <p className="status-box status-error mb-4" role="alert">{listError}</p>}
      {templates.length ? <div className="data-table-wrap"><table className="data-table">
        <thead><tr><th>Nama</th><th>Versi</th><th>Status</th><th>Dibuat</th><th>Dipublikasikan</th><th>Aksi</th></tr></thead>
        <tbody>{templates.map((template) => <tr key={`${template.template_id}-${template.version_number}`}><td className="font-semibold">{template.template_name}</td><td>v{template.version_number}</td><td><span className="badge">{template.template_status}</span></td><td>{new Date(template.created_at).toLocaleDateString("id-ID")}</td><td>{template.published_at ? new Date(template.published_at).toLocaleDateString("id-ID") : "—"}</td><td><div className="flex flex-wrap gap-2"><button type="button" className="btn btn-secondary min-h-9 px-3 py-1 text-xs" onClick={() => editTemplate(template)}>Edit</button><button type="button" className="btn min-h-9 px-3 py-1 text-xs" disabled={publishing === template.template_id || template.template_status === "PUBLISHED"} onClick={() => void publish(template.template_id)}>{publishing === template.template_id ? "…" : template.template_status === "PUBLISHED" ? "Aktif" : "Publikasikan"}</button></div></td></tr>)}</tbody>
      </table></div> : !listError && <p className="muted py-6 text-center text-sm">Belum ada template yang tersimpan di server.</p>}
    </section>
  </div>;
}
