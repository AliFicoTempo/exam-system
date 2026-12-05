import Link from "next/link";
import InstructionChecklist from "@/components/exams/instruction-checklist";

export default function InstructionsPage() {
  return <main className="narrow-wrap">
    <Link href="/register" className="text-sm font-semibold text-emerald-800 hover:underline">← Kembali ke pendaftaran</Link>
    <header className="mb-7 mt-7"><p className="eyebrow">Langkah 2 dari 3</p><h1 className="page-title">Instruksi ujian</h1><p className="page-lead">Mohon baca panduan dan persetujuan berikut dengan saksama sebelum memulai.</p></header>
    <div className="panel mb-5 p-5">
      <h2 className="font-bold">Yang perlu Anda ketahui</h2>
      <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
        <li>• Ujian memiliki batas waktu keseluruhan dan batas waktu untuk setiap soal.</li>
        <li>• Soal dikerjakan berurutan; setelah jawaban dikunci, Anda tidak dapat kembali ke soal sebelumnya.</li>
        <li>• Jika waktu soal habis, soal akan dilewati secara otomatis dan jawaban kosong tercatat.</li>
        <li>• Tetap di halaman ujian selama pengerjaan. Perpindahan ke tab lain dapat dicatat.</li>
      </ul>
    </div>
    <InstructionChecklist />
  </main>;
}
