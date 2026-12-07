# PDF report template

The editable template is split into `report-template.html` and `report-template.css`.

- The HTML keeps the five agreed report sections and the dynamic placeholders used by the report pipeline.
- The CSS targets A4 portrait output and contains print pagination, answer-state colors, chart layout, and image sizing.
- The published database template is seeded by `src/database/seeds/004_default_pdf_template.sql` using PostgreSQL dollar-quoted strings.
- Do not rename placeholders unless the corresponding whitelist and `report-pipeline.worker.ts` mapping are updated together.

Answer-state rules:
- Selected incorrect answer on a scored question: red.
- Correct answer on a scored question: blue.
- If the selected answer is also correct: blue only.
- Selected answer on an unscored question: yellow; no right/wrong indicator.
- Essay response: neutral yellow panel; no correct/incorrect marking.

Question details are generated from the immutable `question_snapshot` stored when the attempt starts.
