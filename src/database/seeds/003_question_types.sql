INSERT INTO db_question_type (type_id, type_name, description) VALUES
  ('QT001', 'Single Choice Question', 'Pilihan Ganda'),
  ('QT002', 'Essay', 'Pertanyaan Essay'),
  ('QT003', 'Likert Scale', 'Pertanyaan Skala Likert'),
  ('QT004', 'DISC', 'Pertanyaan Profil DISC')
ON CONFLICT (type_id) DO NOTHING;
