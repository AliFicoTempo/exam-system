import assert from "node:assert/strict";
import test from "node:test";
import { renderPlaceholders } from "./placeholder.renderer";

test("escapes text values and preserves only approved HTML fragments", () => {
  const html = renderPlaceholders(
    "<h1>{{nama_lengkap}}</h1><ul>{{ai_disc_pros_html}}</ul>",
    { nama_lengkap: `<A&B "User">` },
    { ai_disc_pros_html: "<li>trusted fragment</li>" },
  );

  assert.equal(
    html,
    "<h1>&lt;A&amp;B &quot;User&quot;&gt;</h1><ul><li>trusted fragment</li></ul>",
  );
});

test("fails when a template contains an unknown or unresolved placeholder", () => {
  assert.throws(
    () => renderPlaceholders("<p>{{unexpected_value}}</p>", {}),
    /Unknown PDF template placeholder/,
  );
  assert.throws(
    () => renderPlaceholders("<p>{{name-with-dashes}}</p>", {}),
    /Unresolved PDF template placeholder/,
  );
});


test("allows backend-generated question details as a trusted HTML fragment", () => {
  const questionDetails =
    '<article class="question-card"><p>Soal 1</p><span>Jawaban peserta</span></article>';
  const html = renderPlaceholders(
    "<main>{{QUESTION_ANSWER_DETAILS}}</main>",
    {},
    { QUESTION_ANSWER_DETAILS: questionDetails },
  );

  assert.equal(html, `<main>${questionDetails}</main>`);
});

test("does not allow unregistered placeholders to inject HTML", () => {
  assert.throws(
    () =>
      renderPlaceholders(
        "<main>{{nama_lengkap}}</main>",
        {},
        { nama_lengkap: "<script>alert(1)</script>" },
      ),
    /HTML fragments are not allowed for placeholder: nama_lengkap/,
  );
});
