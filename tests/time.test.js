const assert = require("node:assert/strict");
const test = require("node:test");
const { Time, Validation, BreakRules } = require("./planner")();

test("hours use decimal commas or points and round to whole minutes", () => {
  assert.equal(Validation.parseHoursToMinutes("7,8"), 468);
  assert.equal(Validation.parseHoursToMinutes("4.02"), 241);
  for (const bad of ["", "0", "-2", "abc", "5:30"]) {
    assert.equal(Validation.parseHoursToMinutes(bad), null);
  }
});

test("accept untimed and same-day entries, reject incomplete and overnight ranges", () => {
  assert.equal(Validation.timeError("", ""), "");
  assert.equal(Validation.timeError("08:00", "16:00"), "");
  assert.ok(Validation.timeError("", "16:00"));
  assert.ok(Validation.timeError("23:00", "01:00"));
  assert.equal(
    BreakRules.calculateDayTotals([{ startTime: "23:00", endTime: "01:00" }])
      .netMinutes,
    0,
  );
  assert.equal(Time.parseTimeToMinutes("23:59"), 1439);
  for (const bad of ["24:00", "09:60", "8", "one", ""]) {
    assert.equal(Time.parseTimeToMinutes(bad), null);
  }
});
