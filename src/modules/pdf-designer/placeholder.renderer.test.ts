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
