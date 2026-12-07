import assert from "node:assert/strict";
import test from "node:test";

test("injects saved CSS into published templates without a CSS placeholder", async () => {
  if (!process.env.DATABASE_URL) {
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
  }
  const { renderReportHtml } = await import("./template.service");
  const html = renderReportHtml(
    {
      htmlTemplate: "<html><head><title>Report</title></head><body>{{nama_lengkap}}</body></html>",
      cssTemplate: "body { color: red; }",
    },
    { nama_lengkap: "Contoh" },
    {},
  );

  assert.equal(
    html,
    "<html><head><title>Report</title><style>body { color: red; }</style></head><body>Contoh</body></html>",
  );
});

test("supports whitespace around the CSS placeholder", async () => {
  if (!process.env.DATABASE_URL) {
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
  }
  const { renderReportHtml } = await import("./template.service");
  const html = renderReportHtml(
    {
      htmlTemplate: "<html><head><style>{{ CSS_TEMPLATE }}</style></head></html>",
      cssTemplate: "body { color: red; }",
    },
    {},
    {},
  );

  assert.equal(html, "<html><head><style>body { color: red; }</style></head></html>");
});
