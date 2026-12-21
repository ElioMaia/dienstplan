const assert = require("node:assert/strict");
const test = require("node:test");
const { Week } = require("./planner")();

test("ISO week counts follow the first Monday of adjacent ISO years", () => {
  for (const year of [2024, 2025]) {
    assert.equal(Week.getIsoWeeksInYear(year), 52);
    assert.equal(Week.parseWeekValue(year + "-W53"), null);
  }
  assert.equal(Week.getIsoWeeksInYear(2026), 53);
  assert.equal(
    Week.formatDate(Week.getIsoWeekStartDate(2025, 1)),
    "30.12.2024",
  );
  assert.equal(Week.parseWeekValue("2026-W00"), null);
});

test("navigate forwards and backwards over a year boundary", () => {
  assert.equal(Week.shiftWeek("2025-W52", 1), "2026-W01");
  assert.equal(Week.shiftWeek("2026-W01", -1), "2025-W52");
  assert.equal(Week.shiftWeek("2026-W53", 1), "2027-W01");
});
