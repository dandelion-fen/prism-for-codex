import test from "node:test";
import assert from "node:assert/strict";
import { MAX_DAYS, MAX_MODELS, normalizeSnapshot, todayInZone, shiftDay, selectUsageDays, summarize, describeUsageCache, describeUsageHistory } from "./usage-summary.js";

const row = (model = "model-a", values = {}) => ({ model, inputTokens: 100, cachedInputTokens: 60,
  outputTokens: 25, costUsd: 0.5, ...values });
const snapshot = days => normalizeSnapshot({ schemaVersion: 1, status: "ready", days, timezone: "UTC" });

test('durable history counts are bounded and selected by date/model without changing token totals',()=>{
  const value=normalizeSnapshot({schemaVersion:1,status:'ready',collectedBy:'prism-native',history:{enabled:true,lastBackupAt:'2026-12-08T00:00:00Z'},
    days:[{date:'2026-12-08',models:[row('a',{retainedTokens:99999,recoveredTokens:120}),row('b',{retainedTokens:-1,recoveredTokens:'bad'})]}]});
  const all=summarize(value.days),a=summarize(value.days,'a');
  assert.equal(all.totalTokens,250);assert.equal(all.retainedTokens,125);assert.equal(a.recoveredTokens,120);
  assert.match(describeUsageHistory(value,a),/125 Token.*120 Token.*自动备份/);
  assert.equal(describeUsageHistory(snapshot([]),a),'');
});

test("normalization validates schema, calendar dates and duplicate records", () => {
  for (const input of [null, {}, { schemaVersion: 2, status: "ready" }, { schemaVersion: 1, status: "other" }]) {
    assert.equal(normalizeSnapshot(input).status, "error");
  }
  const value = snapshot([
    { date: "2026-02-30", models: [row()] },
    { date: "2026-12-06", models: [row(), row(), row("model-b")] },
    { date: "2026-12-06", models: [row("duplicate-date")] },
    { date: "2026-12-05", models: [row("model-c")] },
  ]);
  assert.equal(value.incomplete, true);
  assert.deepEqual(value.days.map(day => day.date), ["2026-12-05", "2026-12-06"]);
  assert.deepEqual(value.days[1].models.map(item => item.model), ["model-a", "model-b"]);
});

test("normalization rejects invalid counts and ignores untrusted total fields", () => {
  const value = snapshot([{ date: "2026-12-06", models: [
    row("valid", { totalTokens: 9000000 }),
    row("negative", { inputTokens: -1 }), row("fraction", { outputTokens: 1.5 }),
    row("too-much-cache", { cachedInputTokens: 101 }), row("infinity", { outputTokens: Infinity }),
    row("overflow", { inputTokens: Number.MAX_SAFE_INTEGER, outputTokens: 1 }),
  ] }]);
  assert.equal(value.incomplete, true);
  assert.equal(value.days[0].models.length, 1);
  assert.equal(value.days[0].models[0].totalTokens, 125);
});

test("normalization bounds data, strings and model rows", () => {
  const days = Array.from({ length: MAX_DAYS + 1 }, (_, index) => ({ date: shiftDay("2010-01-01", index), models: [] }));
  assert.equal(snapshot(days).days.length, MAX_DAYS);
  assert.equal(snapshot(days).incomplete, true);
  const value = snapshot([{ date: "2026-12-06", models: Array.from({ length: MAX_MODELS + 1 }, (_, index) => row(`model-${index}`)) }]);
  assert.equal(value.days[0].models.length, MAX_MODELS);
  assert.equal(value.incomplete, true);
  const limited = normalizeSnapshot({ schemaVersion: 1, status: "ready", reason: `line\n${"r".repeat(400)}`,
    scannedAt: "s".repeat(80), timezone: "z".repeat(100), days: [{ date: "2026-12-06", models: [row("m".repeat(160))] }] });
  assert.equal(limited.reason.length, 280);
  assert(!limited.reason.includes("\n"));
  assert.equal(limited.scannedAt.length, 40);
  assert.equal(limited.timezone.length, 80);
  assert.equal(limited.days[0].models[0].model.length, 120);
});

test("normalization caps aggregate rows before rendering", () => {
  const days = Array.from({ length: 500 }, (_, index) => ({ date: shiftDay("2020-01-01", index),
    models: Array.from({ length: MAX_MODELS }, (_, model) => row(`model-${model}`)) }));
  const value = snapshot(days);
  assert.equal(value.days.reduce((sum, day) => sum + day.models.length, 0), 50000);
  assert.equal(value.incomplete, true);
});

test("ranges pad missing days, preserve current data and exclude future data", () => {
  const end = todayInZone("UTC");
  const value = snapshot([{ date: shiftDay(end, -2), models: [row()] },
    { date: end, models: [row("model-b")] }, { date: shiftDay(end, 1), models: [row("future")] }]);
  const days = selectUsageDays(value, "7");
  assert.equal(days.length, 7);
  assert.equal(days[0].date, shiftDay(end, -6));
  assert.equal(days.at(-1).date, end);
  assert.deepEqual(days[0].models, []);
  assert.equal(summarize(days).totalTokens, 250);
  assert(!days.some(day => day.models.some(item => item.model === "future")));
  assert.equal(selectUsageDays(value, "30").length, 30);
  assert.equal(selectUsageDays(value, "90").length, 90);
  for (const range of ["0", "100000", "invalid", 7, null, undefined]) assert.equal(selectUsageDays(value, range).length, 30);
});

test("all range is bounded and empty snapshots remain a valid current day", () => {
  const end = todayInZone("UTC");
  const ancient = snapshot([{ date: shiftDay(end, -10000), models: [row()] }, { date: end, models: [row()] }]);
  const days = selectUsageDays(ancient, "all");
  assert.equal(days.length, MAX_DAYS);
  assert.equal(days[0].date, shiftDay(end, -(MAX_DAYS - 1)));
  assert.equal(summarize(days).totalTokens, 125);
  const empty = selectUsageDays(snapshot([]), "all");
  assert.deepEqual(empty, [{ date: end, models: [] }]);
  assert.equal(selectUsageDays(undefined, "7").length, 7);
});

test("summary includes cache within input exactly once and filters by model", () => {
  const value = snapshot([{ date: "2026-12-05", models: [row()] },
    { date: "2026-12-06", models: [row(), row("model-b", { inputTokens: 200, cachedInputTokens: 80, outputTokens: 50 })] }]);
  const total = summarize(value.days);
  assert.equal(total.inputTokens, 400);
  assert.equal(total.cachedInputTokens, 200);
  assert.equal(total.outputTokens, 100);
  assert.equal(total.totalTokens, 500);
  assert.equal(total.rows, 3);
  assert.equal(total.costUsd, 1.5);
  assert.equal(total.missingCost, false);
  assert.deepEqual(total.days.map(day => day.totalTokens), [125, 375]);
  const selected = summarize(value.days, "model-a");
  assert.equal(selected.totalTokens, 250);
  assert.equal(selected.models.length, 1);
  assert.equal(summarize(value.days, "missing").rows, 0);
});

test("missing or invalid costs remain explicitly unavailable", () => {
  const value = snapshot([{ date: "2026-12-06", models: [row("model-a", { costUsd: null }), row("model-b"),
    row("model-c", { costUsd: Infinity }), row("model-d", { costUsd: -1 })] }]);
  assert.equal(summarize(value.days).missingCost, true);
  assert.equal(summarize(value.days).costUsd, 0.5);
  assert.equal(summarize(value.days, "model-b").missingCost, false);
  assert.equal(summarize(value.days, "model-a").models[0].missingCost, true);
});

test("historical known costs survive missing prices and remain distinct from all-unknown or zero costs", () => {
  const value = snapshot([
    { date: "2026-12-03", models: [row("free", { costUsd: 0 })] },
    { date: "2026-12-04", models: [row("model-a", { costUsd: 1.25 }), row("unpriced", { costUsd: null })] },
    { date: "2026-12-05", models: [row("unpriced", { costUsd: null })] },
    { date: "2026-12-06", models: [row("model-a", { costUsd: 2 })] },
  ]);
  const result = summarize(value.days);
  assert.equal(result.costUsd, 3.25);
  assert.equal(result.pricedRows, 3);
  assert.equal(result.missingCost, true);
  assert.deepEqual(result.days.map(day => [day.costUsd, day.pricedRows, day.missingCost]),
    [[0, 1, false], [1.25, 1, true], [0, 0, true], [2, 1, false]]);
  assert.deepEqual(result.days.map(day => day.inputTokens), [100, 200, 100, 100]);
  const priced = summarize(value.days, "model-a");
  assert.equal(priced.costUsd, 3.25); assert.equal(priced.missingCost, false);
  assert.equal(priced.days[0].rows, 0); assert.equal(priced.days[0].pricedRows, 0);
  const unknown = summarize(value.days, "unpriced");
  assert.equal(unknown.pricedRows, 0); assert.equal(unknown.models[0].pricedRows, 0);
});

test("summary saturates totals at safe integer limits", () => {
  const value = snapshot([{ date: "2026-12-05", models: [row("model-a", { inputTokens: Number.MAX_SAFE_INTEGER, outputTokens: 0 })] },
    { date: "2026-12-06", models: [row()] }]);
  const total = summarize(value.days);
  assert.equal(total.inputTokens, Number.MAX_SAFE_INTEGER);
  assert.equal(total.totalTokens, Number.MAX_SAFE_INTEGER);
  assert.equal(total.models[0].totalTokens, Number.MAX_SAFE_INTEGER);
});

test("date helpers handle leap days, year transitions and invalid timezone fallback", () => {
  assert.equal(shiftDay("2024-02-28", 1), "2024-02-29");
  assert.equal(shiftDay("2024-02-29", 1), "2024-03-01");
  assert.equal(shiftDay("2026-01-01", -1), "2025-12-31");
  assert.equal(todayInZone("not/a-zone"), new Date().toISOString().slice(0, 10));
});

test("Today uses the cache timezone at UTC midnight and excludes yesterday and tomorrow", () => {
  const now = new Date("2026-12-05T16:30:00Z");
  const value = { ...snapshot([
    { date: "2026-12-05", models: [row("yesterday")] },
    { date: "2026-12-06", models: [row("today")] },
    { date: "2026-12-07", models: [row("future")] },
  ]), timezone: "Asia/Shanghai" };
  const selected = selectUsageDays(value, "today", now);
  assert.equal(selected.length, 1);
  assert.equal(selected[0].date, "2026-12-06");
  assert.deepEqual(summarize(selected).models.map(item => item.model), ["today"]);
  assert.equal(selectUsageDays({ ...value, timezone: "America/Los_Angeles" }, "today", now)[0].date, "2026-12-05");
});

test("Today follows local days across DST rather than a rolling 24-hour interval", () => {
  const value = { ...snapshot([]), timezone: "America/New_York" };
  assert.equal(selectUsageDays(value, "today", new Date("2026-03-08T04:30:00Z"))[0].date, "2026-03-07");
  assert.equal(selectUsageDays(value, "today", new Date("2026-03-08T07:30:00Z"))[0].date, "2026-03-08");
  assert.equal(selectUsageDays(value, "today", new Date("2026-11-01T06:30:00Z"))[0].date, "2026-11-01");
});

test("incomplete and expired cache warnings coexist with missing today's data", () => {
  const now = new Date("2026-12-06T08:00:00Z");
  const value = { ...snapshot([{ date: "2026-12-05", models: [row()] }]),
    timezone: "Asia/Shanghai", scannedAt: "2026-12-05T06:42:00Z", incomplete: true };
  const status = describeUsageCache(value, now);
  assert.equal(status.state, "warning");
  assert.match(status.message, /扫描尚未完成/);
  assert.match(status.message, /超过 24 小时/);
  assert.match(status.message, /不代表今天未使用/);
});

test("yesterday's scan is disclosed even before it reaches 24 hours", () => {
  const value = { ...snapshot([]), timezone: "Asia/Shanghai", scannedAt: "2026-12-05T15:30:00Z" };
  assert.match(describeUsageCache(value, new Date("2026-12-05T16:30:00Z")).message, /尚未更新至今天/);
});

test("unknown or future scan timestamps cannot be presented as fresh", () => {
  const now = new Date("2026-12-06T08:00:00Z");
  const value = snapshot([{ date: "2026-12-06", models: [row()] }]);
  for (const scannedAt of ["", "invalid", "2026-12-07T00:00:00Z"]) {
    const status = describeUsageCache({ ...value, scannedAt }, now);
    assert.equal(status.state, "warning");
    assert.match(status.message, /更新时间未知/);
  }
});

test("fresh complete cache keeps genuine zero records distinct from an absent day", () => {
  const now = new Date("2026-12-06T08:00:00Z");
  const value = { ...snapshot([{ date: "2026-12-06", models: [row("zero", { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0 })] }]), scannedAt: now.toISOString() };
  assert.equal(describeUsageCache(value, now).state, "normal");
  assert.equal(summarize(selectUsageDays(value, "today", now)).rows, 1);
  assert.equal(summarize(selectUsageDays(value, "today", now)).totalTokens, 0);
  assert.equal(describeUsageCache({ ...value, days: [] }, now).state, "warning");
});
