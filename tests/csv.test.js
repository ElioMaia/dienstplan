const assert = require("node:assert/strict");
const test = require("node:test");
const loadPlanner = require("./planner");

function importCsv(planner, csv) {
  planner.Import.processImportedFile({ name: "dienstplan.csv", text: csv }, {
    exportFilenameInput: {},
  });
}

test("CSV export and import preserve custom absence hours", () => {
  const planner = loadPlanner();
  const member = "Alex";
  const absences = [
    { type: "Urlaub", day: "Montag", minutes: 315, hours: "5.25" },
    { type: "Krank", day: "Dienstag", minutes: 241, hours: "4.02" },
    { type: "Feiertag", day: "Mittwoch", minutes: 468, hours: "7.80" },
  ];
  for (const { type, day, minutes } of absences) {
    planner.State.addEntry({ member, day, entryType: type, absenceMinutes: minutes });
  }

  const csv = planner.Csv.generateCsvContent({
    schedule: planner.State.schedule,
    allDayEvents: planner.State.allDayEvents,
    weekInput: { value: "" },
    legendContent: { innerHTML: "" },
  });
  const { rows } = planner.Csv.parseCsvText(csv);
  const [header, ...dataRows] = rows;
  importCsv(planner, csv);

  for (const [index, { day, minutes, hours }] of absences.entries()) {
    assert.equal(planner.State.schedule[member][day][0].absenceMinutes, minutes);
    assert.equal(dataRows[index].length, header.length);
    assert.equal(dataRows[index][header.indexOf("Stunden (dezimal)")], hours);
  }
});

test("CSV import recovers legacy absence hours and uses 7.8 hours when missing", () => {
  const planner = loadPlanner();
  importCsv(planner, [
    "Typ;Mitarbeitende;Tag;Startzeit;Endzeit;Rolle/Notizen;Ereignis;Stunden (dezimal)",
    "Urlaub;Alex;Montag;;;;;;5,25",
    "Urlaub;Alex;Dienstag;;;;;",
    "Urlaub;Alex;Mittwoch;;;;;8.00",
  ].join("\n"));

  assert.equal(planner.State.schedule.Alex.Montag[0].absenceMinutes, 315);
  assert.equal(planner.State.schedule.Alex.Dienstag[0].absenceMinutes, 468);
  assert.equal(planner.State.schedule.Alex.Mittwoch[0].absenceMinutes, 480);
  assert.equal(planner.BreakRules.calculateDayTotals([{ type: "Urlaub" }]).netMinutes, 468);
});
