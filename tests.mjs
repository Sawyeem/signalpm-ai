import test from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  groups,
  merge,
  videoId,
  safeUrl,
  score,
  verified,
  redact,
} from "./app/model.ts";
import { cases, evaluate } from "./app/evaluation.ts";
let rows = demo().rows;
test("demo integrity", () => {
  assert.equal(rows.length, 150);
  assert.equal(merge(rows, rows).length, 150);
  assert.equal(groups(rows).length, 7);
  verified(
    rows.map((r) => r.a),
    rows,
  );
});
test("evidence rejection", () => {
  assert.throws(() =>
    verified([rows[0].a], [{ id: rows[0].id, text: "different" }]),
  );
  assert.equal(redact("foo@bar.net"), "[private]");
});
test("URL validation", () => {
  assert.equal(videoId("https://youtu.be/ABCDE123456"), "ABCDE123456");
  assert.throws(() => videoId("https://fake.youtube.com/watch?v=ABCDE123456"));
  assert.equal(safeUrl("javascript:alert(1)"), "");
});
test("RICE", () =>
  assert.equal(score({ reach: 40, impact: 2, confidence: 75, effort: 3 }), 20));
test("evaluation math, deliberately wrong predictions", () => {
  assert.equal(cases.length, 30);
  assert.equal(evaluate([])["Theme accuracy"], 0);
  assert.equal(evaluate([])["Churn F1"], 0);
});
