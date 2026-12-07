import assert from "node:assert/strict";
import test from "node:test";
import { isTransientGeminiError } from "./ai-analyzer.service";

test("recognizes transient Gemini HTTP errors for retry", () => {
  assert.equal(isTransientGeminiError(Object.assign(new Error("Service unavailable"), { status: 503 })), true);
  assert.equal(isTransientGeminiError(new Error('{"error":{"code":429,"status":"RESOURCE_EXHAUSTED"}}')), true);
});

test("does not retry non-transient or ZDR policy errors", () => {
  assert.equal(isTransientGeminiError(Object.assign(new Error("Bad request"), { status: 400 })), false);
  assert.equal(isTransientGeminiError(new Error("ZDR violation: endpoint excluded by guardrail")), false);
});
