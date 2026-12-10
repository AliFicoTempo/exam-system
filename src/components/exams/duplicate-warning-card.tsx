export default function DuplicateWarningCard({ message, whatsappUrl, latestPdfUrl }: { message: string; whatsappUrl?: string; latestPdfUrl?: string }) {
  return <section className="status-box status-error" role="alert">
    <h2 className="font-bold">Data pendaftaran perlu ditinjau</h2>
    <p className="mt-1">{message}</p>
    {latestPdfUrl && <a className="btn btn-secondary mt-3 inline-flex" href={latestPdfUrl}>Unduh PDF hasil terbaru</a>}
    {whatsappUrl && <p className="mt-3 text-sm">Jika PDF belum tersedia atau ada masalah identitas, <a className="font-bold underline" href={whatsappUrl} target="_blank" rel="noreferrer">hubungi administrator melalui WhatsApp</a>.</p>}
  </section>;
}
