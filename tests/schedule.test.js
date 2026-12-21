const assert = require("node:assert/strict");
const test = require("node:test");
const { createStore } = require("./planner")();
const shift = {
  member: "Alex",
  day: "Montag",
  type: "Dienst",
  startTime: "08:00",
  endTime: "12:00",
};
const first = { member: "Alex", day: "Montag", index: 0 };

test("edits re-sort shifts, move across days and delete empty rows", () => {
  const store = createStore();
  store.saveEntry(shift);
  store.saveEntry({ ...shift, startTime: "13:00", endTime: "14:00" });
  store.saveEntry({ ...shift, startTime: "15:00", endTime: "17:00" }, first);
  assert.equal(store.data.schedule.Alex.Montag[0].startTime, "13:00");
  store.saveEntry({ ...shift, day: "Freitag" }, first);
  assert.equal(store.data.schedule.Alex.Montag.length, 1);
  store.remove(first);
  store.remove({ ...first, day: "Freitag" });
  assert.equal(store.hasEntries(), false);
});

test("absences and shifts replace each other on the same day", () => {
  const store = createStore();
  store.saveEntry(shift);
  store.saveEntry({ ...first, type: "Urlaub" });
  assert.equal(store.data.schedule.Alex.Montag.length, 1);
  assert.equal(store.data.schedule.Alex.Montag[0].type, "Urlaub");
  store.saveEntry(shift);
  assert.equal(store.data.schedule.Alex.Montag.length, 1);
  assert.equal(store.data.schedule.Alex.Montag[0].type, "Dienst");
});

test("member names can coincide with object properties", () => {
  const store = createStore();
  store.saveEntry({ ...shift, member: "constructor" });
  assert.equal(store.data.schedule.constructor.Montag.length, 1);
  store.clear();
  assert.equal(store.hasEntries(), false);
});

test("moving an event removes it from the previous day", () => {
  const store = createStore();
  store.saveEvent({ day: "Montag", title: "Team" });
  store.saveEvent(
    { day: "Dienstag", title: "Team" },
    { day: "Montag", index: 0 },
  );
  assert.equal(store.data.allDayEvents.Montag.length, 0);
  assert.equal(store.data.allDayEvents.Dienstag.length, 1);
});
