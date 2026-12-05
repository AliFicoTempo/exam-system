-- Default PDF report template. Safe to rerun: version 1 is updated in place.
INSERT INTO db_pdf_templates (version_number, template_name, html_template, css_template, template_status, published_at)
VALUES (1, 'Assessment Report - Five Sections v2', $template_html$
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Laporan Asesmen - {{nama_lengkap}}</title>
  <style>{{CSS_TEMPLATE}}</style>
</head>
<body>
  <!-- BAGIAN 1: IDENTITAS PESERTA (HANYA DITAMPILKAN SEKALI) -->
  <main class="report-document">
    <header class="report-header">
      <div class="brand-lockup">
        <img class="company-logo" src="{{logo_perusahaan}}" alt="Logo penyelenggara" />
        <div>
          <p class="eyebrow">CONFIDENTIAL ASSESSMENT REPORT · ATTEMPT #{{attempt_number}}</p>
          <h1>Laporan Hasil Asesmen</h1>
          <p class="report-subtitle">Evaluasi Kompetensi dan Profil Perilaku</p>
        </div>
      </div>
      <div class="document-refs">
        <span>Kode Verifikasi <strong>{{verification_code}}</strong></span>
      </div>
    </header>

    <section class="section identity-section">
      <div class="section-heading">
        <span class="section-number">01</span>
        <div><p class="section-kicker">BAGIAN 1</p><h2>Identitas Peserta</h2></div>
      </div>
      <div class="identity-card">
        <div class="identity-primary">
          <p class="field-label">Nama lengkap</p>
          <h3>{{nama_lengkap}}</h3>
          <span class="identity-id">{{participant_id}}</span>
        </div>
        <div class="identity-grid">
          <div class="field"><span class="field-label">NIK</span><strong>{{nik_ktp}}</strong></div>
          <div class="field"><span class="field-label">Tempat, tanggal lahir</span><strong>{{tempat_lahir}}, {{tanggal_lahir}}</strong></div>
          <div class="field"><span class="field-label">Nomor telepon</span><strong>{{telepon}}</strong></div>
          <div class="field"><span class="field-label">Email</span><strong>{{email}}</strong></div>
          <div class="field field-wide"><span class="field-label">Alamat</span><strong>{{alamat_lengkap}}</strong></div>
          <div class="field field-wide"><span class="field-label">Waktu penyelesaian asesmen</span><strong>{{completed_at}}</strong></div>
        </div>
      </div>
    </section>

    <!-- BAGIAN 2: DETAIL JAWABAN. Satu blok pertanyaan dijaga agar tidak terpotong. -->
    <section class="section answers-section">
      <div class="section-heading">
        <span class="section-number">02</span>
        <div><p class="section-kicker">BAGIAN 2</p><h2>Detail Pertanyaan dan Jawaban</h2></div>
      </div>
      <div class="answer-legend">
        <span><i class="legend-dot selected-wrong"></i> Jawaban peserta (tidak tepat)</span>
        <span><i class="legend-dot correct-answer"></i> Kunci jawaban</span>
        <span><i class="legend-dot selected-neutral"></i> Jawaban peserta (tanpa benar/salah)</span>
      </div>
      <div class="question-list">{{QUESTION_ANSWER_DETAILS}}</div>
    </section>

    <!-- BAGIAN 3: REKAPITULASI DIMULAI DI HALAMAN BARU -->
    <section class="section results-section page-break-before">
      <div class="section-heading">
        <span class="section-number">03</span>
        <div><p class="section-kicker">BAGIAN 3</p><h2>Rekapitulasi Hasil Asesmen</h2></div>
      </div>
      <div class="score-summary {{status_class}}">
        <div><p class="field-label">Skor akhir kompetensi</p><div class="final-score">{{final_score}}<small>%</small></div></div>
        <div class="result-status"><span>Status hasil</span><strong>{{status_result}}</strong></div>
        <p class="score-note">Skor akhir dihitung dari pertanyaan dengan <code>is_scored = true</code>. Jawaban esai dan pertanyaan nonkompetensi tidak mengubah skor akhir.</p>
      </div>

      <section class="result-panel">
        <div class="panel-heading"><h3>Capaian per Kategori</h3><p>Persentase capaian masing-masing kategori</p></div>
        <div class="category-grid">{{CATEGORY_CHART_COLUMNS}}</div>
      </section>
      <section class="result-panel">
        <div class="panel-heading"><h3>Rincian per Subkategori</h3><p>Persentase indikator berdasarkan bobot jawaban</p></div>
        <div class="subcategory-list">{{SUBCATEGORY_CHART_ROWS}}</div>
      </section>
      <section class="result-panel disc-panel">
        <div class="panel-heading"><h3>Profil Perilaku DISC</h3><p>Distribusi empat dimensi DISC</p></div>
        <div class="disc-layout">
          <div class="disc-metrics">
            <div class="disc-metric disc-d"><b>D</b><div><span>Dominance</span><strong>{{dominance}}%</strong><i><em style="width:{{dominance}}%"></em></i></div></div>
            <div class="disc-metric disc-i"><b>I</b><div><span>Influence</span><strong>{{influence}}%</strong><i><em style="width:{{influence}}%"></em></i></div></div>
            <div class="disc-metric disc-s"><b>S</b><div><span>Steadiness</span><strong>{{steadiness}}%</strong><i><em style="width:{{steadiness}}%"></em></i></div></div>
            <div class="disc-metric disc-c"><b>C</b><div><span>Conscientiousness</span><strong>{{conscientiousness}}%</strong><i><em style="width:{{conscientiousness}}%"></em></i></div></div>
          </div>
          <div class="disc-chart">{{DISC_AREA_CHART}}</div>
        </div>
      </section>