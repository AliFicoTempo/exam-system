INSERT INTO db_category (category_id, category_name, description) VALUES
  ('CAT001', 'Pengetahuan Dasar', 'Kategori Pengetahuan Dasar'),
  ('CAT002', 'Driving Skill', 'Kategori Driving Skill'),
  ('CAT003', 'Personality', 'Kategori Operational Skill'),
  ('CAT004', 'DISC Criteria', 'Kategori Personality')

ON CONFLICT (category_id) DO NOTHING;

INSERT INTO db_subcat (subcat_id, category_id, subcat_name, description) VALUES
  ('SUB001CAT001', 'CAT001', 'Matematika', 'Indikator dalam perhitungan'),
  ('SUB002CAT001', 'CAT001', 'Bahasa', 'Indikator dalam komunikasi'),
  ('SUB003CAT001', 'CAT001', 'Hukum', 'Indikator pengetahun hukum'),
  ('SUB001CAT002', 'CAT002', 'Safety Knowledge', 'Indikator pengetahuan keselamatan diri'),
  ('SUB002CAT002', 'CAT002', 'Vehicle Knowledge', 'Indikator tentang kendaraan kerja'),
  ('SUB003CAT002', 'CAT002', 'Cargo Handling', 'Indikator terkait lingkung item pengiriman'),
  ('SUB001CAT003', 'CAT003', 'Integrity', 'Indikator tentang sikap kejujuran'),
  ('SUB002CAT003', 'CAT003', 'Responsibility', 'Indikator tentang sikap tanggung jawab'),
  ('SUB003CAT003', 'CAT003', 'responsiveness', 'Indikator tentang sikap cepat tanggap'),
  ('SUB001CAT004', 'CAT004', 'Ekstrovert', 'Indikator DISC Criteria'),
  ('SUB002CAT004', 'CAT004', 'Introvert', 'Indikator DISC Criteria'),
  ('SUB003CAT004', 'CAT004', 'Task Oriented', 'Indikator DISC Criteria'),
  ('SUB004CAT004', 'CAT004', 'People Oriented', 'Indikator DISC Criteria')
ON CONFLICT (subcat_id) DO NOTHING;
