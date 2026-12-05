import Link from "next/link";

export default function HomePage() {
  return <div className="app-shell">
    <header className="site-header">
      <Link href="/" className="brand-mark"><span className="brand-icon" aria-hidden="true">A</span><span>Asesmen Kompetensi</span></Link>
      <nav className="main-nav" aria-label="Navigasi utama">
        <a href="#alur">Alur ujian</a><a href="#tentang">Tentang</a><Link href="/admin">Admin</Link>
      </nav>
    </header>
    <main>
      <section className="page-wrap hero-grid" aria-labelledby="home-title">
        <div>
          <p className="eyebrow">Platform asesmen online</p>
          <h1 id="home-title" className="page-title mt-4 text-5xl sm:text-6xl">Kenali potensi.<br /><span className="text-emerald-800">Tunjukkan kemampuan.</span></h1>
          <p className="page-lead text-lg">Ikuti asesmen kompetensi dan kepribadian DISC dengan pengalaman yang aman, mudah, dan terarah.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="btn px-6">Daftar & mulai ujian <span aria-hidden="true">→</span></Link>
            <a href="#alur" className="btn btn-secondary">Pelajari alur</a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600"><span>✓ Data peserta terverifikasi</span><span>✓ Hasil asesmen personal</span></div>
        </div>
        <div className="hero-art" id="tentang"><div><div className="mb-5 text-5xl" aria-hidden="true">◈</div><strong>Temukan cara terbaik Anda berkembang</strong><span>Ujian kompetensi · Profil DISC · Laporan hasil</span></div></div>
      </section>
      <section id="alur" className="bg-white">
        <div className="page-wrap">
          <p className="eyebrow">Sederhana dan terarah</p><h2 className="mt-2 text-3xl font-bold tracking-tight">Tiga langkah menuju hasil</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[["01", "Lengkapi data", "Isi data diri dengan benar untuk verifikasi dan pencatatan hasil asesmen."], ["02", "Kerjakan dengan fokus", "Baca instruksi, siapkan waktu, lalu jawab setiap soal sesuai urutan."], ["03", "Lihat hasil Anda", "Setelah hasil tersedia, buka ringkasan skor dan unduh laporan PDF."]].map(([n, title, copy]) =>
              <article key={n} className="step-card"><span className="step-number">{n}</span><h3 className="mt-4 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p></article>)}
          </div>
          <div className="mt-7 rounded-xl bg-emerald-50 p-5 text-sm leading-6 text-emerald-950"><strong>Persiapan:</strong> gunakan perangkat dengan koneksi stabil dan selesaikan ujian tanpa berpindah tab. Jawaban yang telah dikirim tidak dapat diubah.</div>
        </div>
      </section>
      <footer className="border-t border-slate-200 bg-white px-6 py-6 text-center text-sm text-slate-500">© {new Date().getFullYear()} Asesmen Kompetensi · Pusat bantuan tersedia melalui administrator.</footer>
    </main>
  </div>;
}
