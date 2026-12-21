const assert = require("node:assert/strict");
const test = require("node:test");
const { BreakRules, Csv, State } = require("./planner")();
const shift = (startTime, endTime) => ({ startTime, endTime, type: "Dienst" });
const totals = BreakRules.calculateDayTotals;

test("deduct a break only after six hours", () => {
  assert.equal(totals([shift("08:00", "14:00")]).netMinutes, 360);
  assert.equal(totals([shift("08:00", "14:01")]).netMinutes, 331);
  assert.equal(totals([{}]).hasCountableEntry, false);
});

test("a gap of exactly 30 minutes separates work blocks", () => {
  const first = shift("08:00", "12:00");
  assert.equal(totals([first, shift("12:30", "16:30")]).netMinutes, 480);
  assert.equal(totals([first, shift("12:29", "16:29")]).netMinutes, 450);
  assert.equal(totals([shift("08:00", "15:00"), shift("15:30", "22:30")]).netMinutes, 780);
});

test("a short final shift shares the deduction and CSV matches the daily total", () => {
  const entries = [shift("08:00", "14:00"), shift("14:00", "14:15")];
  const { netMinutes, segments } = totals(entries);
  assert.equal(netMinutes, 345);
  assert.deepEqual(Array.from(segments, s => s.netMinutes), [345, 0]);
  assert.equal(segments.filter(s => s.showBreak).length, 1);
  const csv = Csv.generateCsvContent({
    schedule: { Alex: { Montag: entries } },
    allDayEvents: State.allDayEvents,
    weekInput: { value: "" },
    legendContent: { innerHTML: "" },
  });
  const [, ...rows] = Csv.parseCsvText(csv).rows;
  assert.equal(rows.reduce((sum, row) => sum + Number(row.at(-1)), 0) * 60, netMinutes);
});
