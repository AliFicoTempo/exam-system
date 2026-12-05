import TemplateEditorPane from "@/components/reports/template-editor-pane";

export default function PdfTemplatesPage() {
  return <div>
    <header className="mb-7"><p className="eyebrow">Desain laporan</p><h1 className="page-title">Editor template PDF</h1><p className="page-lead">Atur identitas dan bagian laporan, lalu periksa tampilan secara langsung di samping editor.</p></header>
    <TemplateEditorPane />
  </div>;
}
