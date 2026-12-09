import assert from "node:assert/strict";
import test from "node:test";
import { formatLockoutDuration } from "./lockout.policy";

test("formats lockout durations as minutes and seconds", () => {
  assert.equal(formatLockoutDuration(292), "04:52");
  assert.equal(formatLockoutDuration(60), "01:00");
  assert.equal(formatLockoutDuration(9), "00:09");
});
