export default function DuplicateWarningCard({ message, whatsappUrl }: { message: string; whatsappUrl?: string }) {
  return <section className="status-box status-error" role="alert">
    <h2 className="font-bold">Data pendaftaran perlu ditinjau</h2>
    <p className="mt-1">{message}</p>
    <p className="mt-2 text-sm">Jika Anda pernah mengikuti ujian, administrator dapat membantu memeriksa hasil sebelumnya.</p>
    {whatsappUrl && <a className="mt-3 inline-flex font-bold underline" href={whatsappUrl} target="_blank" rel="noreferrer">Hubungi administrator melalui WhatsApp</a>}
  </section>;
}
