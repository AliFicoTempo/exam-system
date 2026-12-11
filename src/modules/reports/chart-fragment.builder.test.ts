import assert from "node:assert/strict";
import test from "node:test";
import { buildCategoryChartColumns } from "./chart-fragment.builder";

test("omits DISC Criteria from the category chart", () => {
  const chart = buildCategoryChartColumns([
    { id: "CAT001", name: "Pengetahuan Dasar", score: 82.5 },
    { id: "CAT004", name: "DISC Criteria", score: 76 },
  ]);

  assert.match(chart, /Pengetahuan Dasar/);
  assert.doesNotMatch(chart, /DISC Criteria/);
});
