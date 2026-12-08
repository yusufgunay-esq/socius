import test from "node:test";
import assert from "node:assert/strict";
import { runYoldasBenchmark } from "../src/benchmark.ts";

test("YoldasBenchmark: 500-bot 7-day simulation stays under CPU budget with zero spam & zero interrupt overlaps", () => {
  const report = runYoldasBenchmark(500, 168);
  assert.equal(report.botPoolSize, 500);
  assert.equal(report.emptyZoneSpamCount, 0);
  assert.equal(report.interruptOverlapViolations, 0);
  assert.ok(report.tickLatencyMs.p95 < 25, `Expected p95 < 25ms, got ${report.tickLatencyMs.p95}ms`);
  assert.ok(report.realismScore >= 85, `Expected realismScore >= 85, got ${report.realismScore}`);
});
