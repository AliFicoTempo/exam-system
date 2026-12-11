insert into "db_pdf_templates" ("template_id", "version_number", "template_name", "html_template", "css_template", "template_status", "created_by", "created_at", "published_at") overriding system value values (2, 1, 'Assessment Report', '<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Laporan Asesmen - {{nama_lengkap}}</title>
  <link rel="stylesheet" href="report-template.css" />
  <style>
    .option-list.image-option-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }
    .option-list.image-option-list > .answer-empty { grid-column: 1 / -1; }
    .option-list.image-option-list .option-row { display: grid; grid-template-columns: 17px minmax(0, 1fr); align-content: start; }
    .option-list.image-option-list .option-state { grid-column: 2; justify-self: start; margin: 4px 0 0; white-space: normal; }
    .option-list.image-option-list .option-media { display: block; max-width: 100%; max-height: 90px; object-fit: contain; margin: 5px auto 0; }
  </style>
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
          <div class="field"><span class="field-label">Nomor telepon</span><strong>{{phone}}</strong></div>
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
    </section>

    <!-- BAGIAN 4: ANALISIS AI -->
    <section class="section ai-section">
      <div class="section-heading">
        <span class="section-number">04</span>
        <div><p class="section-kicker">BAGIAN 4</p><h2>Analisis dan Rekomendasi AI</h2></div>
      </div>
      <div class="ai-status {{ai_analysis_status_class}}">{{ai_analysis_status_label}}</div>
      <section class="ai-summary-card">
        <h3>Sintesis Profil DISC</h3>
        <p>{{ai_disc_summary}}</p>
      </section>
      <div class="ai-columns">
        <section class="ai-list-card strengths"><h3>Kekuatan yang Terlihat</h3><ul>{{ai_disc_pros_html}}</ul></section>
        <section class="ai-list-card cautions"><h3>Hal yang Perlu Dijaga</h3><ul>{{ai_disc_cons_html}}</ul></section>
      </div>
      <div class="narrative-grid">
        <article class="narrative-card strength-card"><span>Kekuatan utama</span><h3>{{ai_strength_tagline}}</h3><p>{{ai_strength_text}}</p></article>
        <article class="narrative-card weakness-card"><span>Area pengembangan</span><h3>{{ai_weakness_tagline}}</h3><p>{{ai_weakness_text}}</p></article>
        <article class="narrative-card development-card"><span>Rekomendasi pengembangan</span><h3>{{ai_development_tagline}}</h3><p>{{ai_development_text}}</p></article>
      </div>
      <p class="ai-method-note">Analisis AI merupakan interpretasi pendukung berdasarkan seluruh jawaban, indikator kategori/subkategori, dan profil DISC. Analisis ini bukan diagnosis psikologis dan tidak mengubah skor akhir.</p>
    </section>

    <!-- BAGIAN 5: AUTENTIKASI DAN DISCLAIMER -->
    <section class="section verification-section">
      <div class="section-heading">
        <span class="section-number">05</span>
        <div><p class="section-kicker">BAGIAN 5</p><h2>Autentikasi dan Disclaimer</h2></div>
      </div>
      <div class="verification-card">
        <div><p class="field-label">Verifikasi keaslian dokumen</p><strong class="verification-code">{{verification_code}}</strong><p class="verification-url">{{verification_link}}</p></div>
        <div class="verification-meta"><span>Portal verifikasi</span><strong>{{verification_url}}</strong><span>Diterbitkan</span><strong>{{created_at}}</strong></div>
      </div>
      <div class="disclaimer">
        <h3>Disclaimer dan Batasan Penggunaan</h3>
        <p>Hasil tes ini <strong>HANYA</strong> merepresentasikan kompetensi, karakter, dan kondisi peserta pada saat asesmen dilaksanakan. Hasil tes ini <strong>HANYA DAPAT DIGUNAKAN</strong> oleh penyelenggara untuk keperluan penilaian asesmen yang sedang diadakan. Penggunaan, penyebarluasan, atau pemanfaatan hasil tes di luar keperluan tersebut bukan merupakan tanggung jawab penyelenggara dan wajib berdasarkan persetujuan tertulis serta ketentuan hukum yang berlaku.</p>
      </div>
    </section>

    <footer class="document-footer"><span>Dokumen rahasia · Hanya untuk keperluan asesmen</span><span>Kode verifikasi: {{verification_code}}</span></footer>
  </main>
</body>
</html>
', '@page { size: A4 portrait; margin: 8mm 7mm 8mm; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
html, body { margin: 0; padding: 0; color: #172033; background: #fff; font-family: Arial, Helvetica, sans-serif; font-size: 9pt; line-height: 1.42; }
body { overflow-wrap: anywhere; }
.report-document { width: 100%; }
.report-header { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 13px 15px; margin-bottom: 17px; color: #fff; background: #14243a; border-bottom: 4px solid #d69b35; border-radius: 8px; }
.brand-lockup { display: flex; align-items: center; gap: 12px; min-width: 0; }
.company-logo { width: 54px; height: 48px; object-fit: contain; padding: 4px; background: #fff; border-radius: 5px; }
.eyebrow, .section-kicker { margin: 0 0 3px; color: #b7832e; font-size: 6.8pt; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
.report-header h1 { margin: 0; color: #fff; font-size: 17pt; line-height: 1.15; }
.report-subtitle { margin: 4px 0 0; color: #dbe5f0; font-size: 8pt; }
.document-refs { display: flex; flex-direction: column; gap: 5px; flex: 0 0 auto; text-align: right; color: #dbe5f0; font-size: 7pt; }
.document-refs strong { display: block; color: #fff; font-family: Consolas, monospace; font-size: 8pt; }
.section { margin: 0 0 18px; }
.section-heading { display: flex; align-items: center; gap: 9px; margin: 0 0 10px; padding-bottom: 7px; border-bottom: 1px solid #dbe3ec; break-after: avoid; }
.section-number { display: grid; place-items: center; width: 27px; height: 27px; flex: 0 0 27px; border-radius: 6px; color: #fff; background: #183b5b; font-size: 9pt; font-weight: 800; }
.section-heading h2 { margin: 0; color: #14243a; font-size: 13pt; line-height: 1.15; }
.section-kicker { margin-bottom: 2px; color: #9b6a22; }
.identity-card { overflow: hidden; border: 1px solid #dce4ed; border-radius: 8px; background: #fbfcfe; break-inside: avoid; }
.identity-primary { padding: 12px 14px; color: #fff; background: #203b58; }
.field-label { display: block; margin: 0 0 3px; color: #64748b; font-size: 7pt; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
.identity-primary .field-label { color: #c5d4e3; }
.identity-primary h3 { margin: 0; color: #fff; font-size: 16pt; }
.identity-id { display: inline-block; margin-top: 4px; color: #e6c47e; font-family: Consolas, monospace; font-size: 8pt; }
.identity-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0; }
.field { min-width: 0; padding: 8px 12px; border-top: 1px solid #e6ebf1; }
.field:nth-child(odd) { border-right: 1px solid #e6ebf1; }
.field-wide { grid-column: 1 / -1; border-right: 0 !important; }
.field strong { display: block; color: #18283b; font-size: 8.3pt; font-weight: 600; }
.answers-section { margin-top: 18px; }
.answer-legend { display: flex; flex-wrap: wrap; gap: 7px 15px; margin: 0 0 10px; color: #526174; font-size: 7pt; }
.answer-legend span { display: inline-flex; align-items: center; gap: 5px; }
.legend-dot { display: inline-block; width: 8px; height: 8px; border-radius: 2px; }
.selected-wrong { background: #dc5555; }.correct-answer { background: #3478c8; }.selected-neutral { background: #e5b93f; }
.question-list { display: flex; flex-direction: column; gap: 9px; }
.question-card { border: 1px solid #dce4ed; border-radius: 7px; overflow: hidden; break-inside: avoid; page-break-inside: avoid; }
.question-head, .question-card-head { display: flex; align-items: flex-start; gap: 9px; padding: 8px 10px; background: #f2f5f9; border-bottom: 1px solid #e0e7ef; }
.question-title { min-width: 0; flex: 1; }
.question-title .question-type { display: block; margin-bottom: 5px; text-align: right; }
.question-number { flex: 0 0 auto; color: #315675; font-family: Consolas, monospace; font-size: 7.5pt; font-weight: 800; }
.question-type { color: #65758a; font-size: 6.5pt; font-weight: 700; text-transform: uppercase; text-align: right; }
.question-body { padding: 9px 10px 10px; }
.question-text { margin: 0 0 8px; color: #18283b; font-size: 8.6pt; font-weight: 700; white-space: pre-wrap; }
.question-media { display: block; max-width: 100%; max-height: 145px; object-fit: contain; margin: 5px 0 8px; border: 1px solid #e4eaf1; border-radius: 4px; }
.option-list { display: flex; flex-direction: column; gap: 5px; }
.option-row { display: flex; align-items: flex-start; gap: 7px; padding: 6px 8px; border: 1px solid #e2e8f0; border-radius: 5px; background: #fff; break-inside: avoid; }
.option-marker { flex: 0 0 17px; width: 17px; height: 17px; display: grid; place-items: center; border-radius: 50%; background: #edf1f5; color: #526174; font-size: 7pt; font-weight: 800; }
.option-content { min-width: 0; flex: 1; color: #334155; font-size: 8pt; white-space: pre-wrap; }
.option-row.selected-wrong-row { background: #fff1f1; border-color: #e6a0a0; }
.option-row.selected-wrong-row .option-marker { color: #fff; background: #d64d4d; }
.option-row.correct-row { background: #edf5ff; border-color: #8eb6e7; }
.option-row.correct-row .option-marker { color: #fff; background: #3478c8; }
.option-row.selected-neutral-row { background: #fff9e7; border-color: #e5c96c; }
.option-row.selected-neutral-row .option-marker { color: #493700; background: #e5b93f; }
.option-state { display: inline-block; margin-left: 6px; padding: 1px 5px; border-radius: 3px; font-size: 6.2pt; font-weight: 800; white-space: nowrap; }
.selected-wrong-row .option-state { color: #9d2525; background: #fbdada; }
.correct-row .option-state { color: #1e4e87; background: #d8e9fc; }
.selected-neutral-row .option-state { color: #765900; background: #f7e8ad; }
.option-media, .option-content .question-media { display: block; max-width: 180px; max-height: 90px; object-fit: contain; margin-top: 5px; }
.essay-answer p { margin: 4px 0 0; white-space: pre-wrap; }
.empty-questions { margin: 6px 0; color: #7b8796; font-size: 8pt; font-style: italic; }
.essay-answer { padding: 9px 10px; border: 1px solid #e5c96c; border-left: 4px solid #d6a82f; border-radius: 5px; background: #fff9e7; color: #463916; white-space: pre-wrap; font-size: 8.2pt; }
.essay-answer-label { display: block; margin-bottom: 4px; color: #765900; font-size: 6.5pt; font-weight: 800; text-transform: uppercase; }
.answer-empty { color: #7b8796; font-style: italic; font-size: 8pt; }
.page-break-before { break-before: page; page-break-before: always; }
.score-summary { display: grid; grid-template-columns: 1fr auto; gap: 8px 15px; align-items: center; padding: 13px 15px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; break-inside: avoid; }
.score-summary.pass { background: #effaf4; border-color: #a6dfbd; }.score-summary.fail { background: #fff3f2; border-color: #edb0aa; }
.final-score { color: #14243a; font-size: 29pt; font-weight: 900; line-height: 1.05; }.final-score small { font-size: 12pt; }
.result-status { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }.result-status span { color: #64748b; font-size: 7pt; text-transform: uppercase; }.result-status strong { padding: 5px 13px; border-radius: 30px; color: #fff; background: #b83b37; font-size: 9pt; }.pass .result-status strong { background: #188452; }
.score-note { grid-column: 1 / -1; margin: 0; color: #64748b; font-size: 7pt; }
.result-panel { margin-top: 13px; padding: 11px 12px; border: 1px solid #dce4ed; border-radius: 8px; break-inside: avoid; }
.panel-heading { margin-bottom: 9px; }.panel-heading h3 { margin: 0; color: #1c3550; font-size: 10pt; }.panel-heading p { margin: 2px 0 0; color: #718096; font-size: 7pt; }
.category-grid { display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-around; }
.cat-col-item { width: 82px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 5px; }.cat-ring-wrap { position: relative; width: 48px; height: 48px; }.cat-ring-wrap svg { width: 48px; height: 48px; transform: rotate(-90deg); }.cat-ring-track { fill: none; stroke: #e3e9ef; stroke-width: 4; }.cat-ring-progress { fill: none; stroke: #2b668e; stroke-width: 4; stroke-linecap: round; }.cat-ring-val { position: absolute; inset: 0; display: grid; place-items: center; color: #1d344b; font-size: 8pt; font-weight: 800; }.cat-col-name { color: #4a5c70; font-size: 7pt; font-weight: 700; }
.subcategory-list { display: grid; grid-template-columns: 1fr 1fr; gap: 9px 15px; }.subcat-row { min-width: 0; }.subcat-meta { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 3px; font-size: 7pt; }.subcat-label { color: #43546a; }.subcat-val { color: #1d344b; font-weight: 800; }.subcat-track { height: 6px; overflow: hidden; border-radius: 8px; background: #e9eef3; }.subcat-fill { height: 100%; border-radius: inherit; background: #4a819e; }
.disc-layout { display: grid; grid-template-columns: 1fr 150px; gap: 16px; align-items: center; }.disc-metrics { display: flex; flex-direction: column; gap: 9px; }.disc-metric { display: flex; align-items: center; gap: 8px; }.disc-metric > b { display: grid; place-items: center; width: 25px; height: 25px; flex: 0 0 25px; border-radius: 6px; color: #fff; background: #53677b; }.disc-metric > div { display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; width: 100%; }.disc-metric span { color: #526174; font-size: 7.5pt; }.disc-metric strong { color: #1b2e43; font-size: 7.5pt; }.disc-metric i { grid-column: 1 / -1; height: 6px; overflow: hidden; border-radius: 8px; background: #e8edf2; }.disc-metric em { display: block; height: 100%; border-radius: inherit; background: #53677b; }.disc-d > b,.disc-d em { background: #b95151; }.disc-i > b,.disc-i em { background: #b27c36; }.disc-s > b,.disc-s em { background: #43846e; }.disc-c > b,.disc-c em { background: #5075a2; }.disc-area-svg { display: block; width: 145px; height: 145px; }.disc-area-legend { display: none; }.disc-chart-empty { color: #718096; font-size: 7pt; }
.ai-status { display: inline-block; margin: 0 0 9px; padding: 4px 8px; border-radius: 4px; color: #285d49; background: #e8f5ee; font-size: 7pt; font-weight: 800; }.ai-status.failed { color: #8f2925; background: #fff0ef; }
.ai-summary-card,.ai-list-card,.narrative-card { padding: 11px 12px; border: 1px solid #dce4ed; border-radius: 7px; break-inside: avoid; }.ai-summary-card { background: #f4f7fa; }.ai-summary-card h3,.ai-list-card h3 { margin: 0 0 6px; color: #1e3b58; font-size: 9pt; }.ai-summary-card p,.narrative-card p { margin: 0; color: #43546a; font-size: 8pt; white-space: pre-wrap; }.ai-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 9px; }.ai-list-card ul { margin: 0; padding-left: 16px; color: #43546a; font-size: 7.7pt; }.ai-list-card li + li { margin-top: 4px; }.strengths { background: #f1f8f4; border-color: #c8e2d2; }.cautions { background: #fff7f1; border-color: #ecd4c2; }.narrative-grid { display: grid; grid-template-columns: 1fr; gap: 8px; margin-top: 9px; }.narrative-card > span { display: block; margin-bottom: 4px; color: #8b6729; font-size: 6.5pt; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; }.narrative-card h3 { margin: 0 0 5px; color: #1d344b; font-size: 9pt; }.strength-card { border-left: 4px solid #43846e; }.weakness-card { border-left: 4px solid #b27c36; }.development-card { border-left: 4px solid #5075a2; }.ai-method-note { margin: 8px 0 0; color: #718096; font-size: 6.8pt; font-style: italic; }
.verification-card { display: grid; grid-template-columns: 1.5fr 1fr; gap: 12px; padding: 12px; border: 1px solid #dce4ed; border-radius: 7px; background: #f8fafc; break-inside: avoid; }.verification-code { display: block; margin: 4px 0; color: #183b5b; font-family: Consolas, monospace; font-size: 17pt; letter-spacing: .08em; }.verification-url { margin: 4px 0 0; color: #526174; font-size: 7pt; }.verification-meta { display: grid; grid-template-columns: 1fr; gap: 2px; align-content: center; }.verification-meta span { margin-top: 4px; color: #718096; font-size: 6.5pt; text-transform: uppercase; }.verification-meta strong { color: #334155; font-size: 7.2pt; }.disclaimer { margin-top: 11px; padding: 11px 13px; border: 1px solid #e8b2ae; border-left: 4px solid #bd4540; border-radius: 6px; background: #fff6f5; break-inside: avoid; }.disclaimer h3 { margin: 0 0 5px; color: #9d302b; font-size: 8.5pt; }.disclaimer p { margin: 0; color: #6f3431; font-size: 7.5pt; text-align: justify; }.document-footer { display: flex; justify-content: space-between; gap: 10px; margin-top: 16px; padding-top: 6px; border-top: 1px solid #dce4ed; color: #718096; font-size: 6.5pt; }
@media print { .page-break-before { break-before: page; page-break-before: always; } .question-card,.identity-card,.result-panel,.score-summary,.ai-summary-card,.ai-list-card,.narrative-card,.verification-card,.disclaimer { break-inside: avoid; page-break-inside: avoid; } }
', 'PUBLISHED', 'e93e4df0-9e46-478d-ab29-db093f603a8e', '2026-12-05 16:32:23.085311+00', '2026-12-05 22:30:00+00');