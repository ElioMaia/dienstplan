const assert = require("node:assert/strict");
const test = require("node:test");
const { BreakRules, Csv, createStore } = require("./planner")();
const shift = (startTime, endTime) => ({ startTime, endTime, type: "Dienst" });
const totals = BreakRules.calculateDayTotals;

test("deduct a break only after six hours", () => {
  assert.equal(totals([shift("08:00", "14:00")]).netMinutes, 360);
  assert.equal(totals([shift("08:00", "14:01")]).netMinutes, 331);
  assert.equal(totals([{}]).hasCountableEntry, false);
});

test("a gap of exactly 30 minutes separates work blocks", () => {
  const first = shift("08:00", "12:00");
  const split = totals([first, shift("12:30", "16:30")]);
  assert.equal(split.netMinutes, 480);
  assert.equal(split.segments[0].gapAfter, 30);
  const joined = totals([first, shift("12:29", "16:29")]);
  assert.equal(joined.netMinutes, 450);
  assert.equal(joined.segments[0].gapAfter, 0);
});

test("gaps are shown separately from deductions in long blocks", () => {
  const day = totals([shift("08:00", "15:00"), shift("15:45", "22:45")]);
  assert.equal(day.netMinutes, 780);
  assert.equal(day.segments[0].gapAfter, 45);
  assert.equal(day.segments[1].gapAfter, 0);
  assert.ok(day.segments.every((segment) => segment.showBreak));
});

test("a short final shift shares the deduction and CSV matches the daily total", () => {
  const entries = [shift("08:00", "14:00"), shift("14:00", "14:15")];
  const { netMinutes, segments } = totals(entries);
  assert.equal(netMinutes, 345);
  assert.deepEqual(
    Array.from(segments, (s) => s.netMinutes),
    [345, 0],
  );
  assert.equal(segments.filter((s) => s.showBreak).length, 1);
  const csv = Csv.generateCsvContent({
    schedule: { Alex: { Montag: entries } },
    allDayEvents: createStore().data.allDayEvents,
  });
  const [, ...rows] = Csv.parseCsvText(csv).rows;
  assert.equal(
    rows.reduce((sum, row) => sum + Number(row.at(-1)), 0) * 60,
    netMinutes,
  );
});
