const assert = require("node:assert/strict");
const test = require("node:test");
const loadPlanner = require("./planner");

test("CSV export and import preserve custom absence hours", () => {
  const planner = loadPlanner();
  const store = planner.createStore();
  const member = "Alex";
  const absences = [
    { type: "Urlaub", day: "Montag", minutes: 315, hours: "5.25" },
    { type: "Krank", day: "Dienstag", minutes: 241, hours: "4.02" },
    { type: "Feiertag", day: "Mittwoch", minutes: 468, hours: "7.80" },
  ];
  for (const { type, day, minutes } of absences) {
    store.saveEntry({ member, day, type, absenceMinutes: minutes });
  }

  const csv = planner.Csv.generateCsvContent(store.data);
  const { rows } = planner.Csv.parseCsvText(csv);
  const [header, ...dataRows] = rows;
  const { data } = planner.parseSchedule(csv);

  for (const [index, { day, minutes, hours }] of absences.entries()) {
    assert.equal(data.schedule[member][day][0].absenceMinutes, minutes);
    assert.equal(dataRows[index].length, header.length);
    assert.equal(dataRows[index][header.indexOf("Stunden (dezimal)")], hours);
  }
});

test("CSV import recovers legacy absence hours and uses 7.8 hours when missing", () => {
  const planner = loadPlanner();
  const { data } = planner.parseSchedule(
    [
      "Typ;Mitarbeitende;Tag;Startzeit;Endzeit;Rolle/Notizen;Ereignis;Stunden (dezimal)",
      "Urlaub;Alex;Montag;;;;;;5,25",
      "Urlaub;Alex;Dienstag;;;;;",
      "Urlaub;Alex;Mittwoch;;;;;8.00",
    ].join("\n"),
  );

  assert.equal(data.schedule.Alex.Montag[0].absenceMinutes, 315);
  assert.equal(data.schedule.Alex.Dienstag[0].absenceMinutes, 468);
  assert.equal(data.schedule.Alex.Mittwoch[0].absenceMinutes, 480);
  assert.equal(
    planner.BreakRules.calculateDayTotals([{ type: "Urlaub" }]).netMinutes,
    468,
  );
});

const header =
  "Typ;Mitarbeitende;Tag;Startzeit;Endzeit;Rolle/Notizen;Ereignis;Stunden (dezimal)";

test("round trip preserves metadata, quotes, delimiters and multiline events", () => {
  const { Csv, createStore, parseSchedule } = loadPlanner();
  const store = createStore();
  const title = 'Team; "Nord"\n**Frühstück**';
  store.saveEvent({ day: "Freitag", title, startTime: "", endTime: "" });
  const week = "2026-W53";
  const legend = "<b>Info</b>";
  const csv = Csv.generateCsvContent({ ...store.data, week, legend });
  const plan = parseSchedule("\uFEFF" + csv.replaceAll("\n", "\r\n"));
  assert.equal(plan.week, week);
  assert.equal(plan.legend, legend);
  assert.equal(plan.data.allDayEvents.Freitag[0].title, title);
});

test("reject malformed or conflicting rows before replacing a live schedule", () => {
  const { createStore, parseSchedule } = loadPlanner();
  const live = createStore();
  live.saveEntry({ member: "Alex", day: "Montag", type: "Krank" });
  const valid = "Dienst;Chris;Mittwoch;08:00;14:00;;;6.00";
  for (const invalid of [
    "Typ;Tag\nDienst;Montag",
    header,
    header + "\n" + valid + "\nDienst;Chris;Mittwoch;08:00;;;;",
    header + "\n" + valid + "\nKrank;Chris;Mittwoch;;;;;7.80",
    header + "\n" + valid.replace("Mittwoch", "Sonntag"),
    header + "\n" + valid.replace("08:00", "31:00"),
    header + "\n" + valid.replace("14:00", "07:00"),
    header + "\n" + valid.replace("Chris", '"Chris'),
  ]) {
    assert.throws(() => live.replace(parseSchedule(invalid).data));
    assert.equal(live.data.schedule.Alex.Montag[0].type, "Krank");
  }
});

test("legacy untyped imports accept comma separation and sort shifts", () => {
  const { parseSchedule } = loadPlanner();
  const { data } = parseSchedule(
    [
      "Name,Tag,Start,Ende,Notiz",
      "Alex,Montag,14:00,15:00,spät",
      "Alex,Montag,8:00,10:00,früh",
    ].join("\n"),
  );
  assert.deepEqual(
    Array.from(data.schedule.Alex.Montag, (e) => e.startTime),
    ["08:00", "14:00"],
  );
});
