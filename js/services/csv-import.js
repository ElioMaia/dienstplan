(function (D) {
  "use strict";

  const { absenceTypes, weekDays, DEFAULT_FULL_DAY_MINUTES } = D.Config;

  function parseSchedule(text) {
    const { rows } = D.Csv.parseCsvText(text);
    if (rows.length < 2) throw new Error("Die Datei enthält keine Einträge.");
    const header = rows[0].map((name) => name.toLowerCase());
    const typed = header.includes("typ");
    const memberColumn = header.findIndex((name) =>
      [
        "mitarbeitende",
        "mitarbeiter",
        "teammitglied",
        "name",
        "member",
      ].includes(name),
    );
    const dayColumn = header.findIndex((name) =>
      ["tag", "wochentag", "day"].includes(name),
    );
    if (
      memberColumn < 0 ||
      dayColumn < 0 ||
      (!typed && (memberColumn !== 0 || dayColumn !== 1 || header.length < 4))
    ) {
      throw new Error("Unbekannte CSV-Kopfzeile.");
    }

    const store = D.createStore();
    let week = "";
    let legend = "";
    for (const [index, row] of rows.entries()) {
      if (index === 0) continue;
      function invalid(message) {
        throw new Error(`Datensatz ${index}: ${message}`);
      }
      const read = (name) => row[header.indexOf(name)] ?? "";
      const type = typed ? read("typ").toLowerCase() : "dienst";
      const location = typed ? read("rolle/notizen") : (row[4] ?? "");
      const title = read("ereignis");
      const absence = absenceTypes.find((name) => name.toLowerCase() === type);
      // Older exports included one extra empty field before the absence hours.
      const legacyHours =
        absence &&
        header.at(-1) === "stunden (dezimal)" &&
        row.length === header.length + 1 &&
        !read("stunden (dezimal)");
      if (row.length !== header.length && !legacyHours)
        invalid("Falsche Spaltenzahl.");

      if (type === "meta") {
        switch (location.toLowerCase()) {
          case "week":
            if (!D.Week.parseWeekValue(title))
              invalid("Ungültige Kalenderwoche.");
            week = title;
            break;
          case "legend":
            legend = title;
            break;
          default:
            invalid("Unbekannte Zusatzinformation.");
        }
        continue;
      }

      const day = row[dayColumn];
      const member = row[memberColumn];
      if (!weekDays.includes(day)) invalid("Ungültiger Wochentag.");
      const start = typed ? read("startzeit") : row[2];
      const end = typed ? read("endzeit") : row[3];
      const error = D.Validation.timeError(start, end);
      if (error) invalid(error);
      const startTime = start && start.padStart(5, "0");
      const endTime = end && end.padStart(5, "0");
      if (type === "ereignis") {
        if (!title && !location) invalid("Ereignis ohne Titel.");
        store.saveEvent({ day, title: title || location, startTime, endTime });
        continue;
      }
      if (!member) invalid("Teammitglied fehlt.");
      const existing = store.data.schedule[member]?.[day];
      if (existing && (absence || existing.some(D.BreakRules.isAbsenceEntry))) {
        invalid("Widersprüchliche Einträge für denselben Tag.");
      }
      if (absence) {
        const hours = legacyHours ? row.at(-1) : read("stunden (dezimal)");
        const absenceMinutes = hours
          ? D.Validation.parseHoursToMinutes(hours)
          : DEFAULT_FULL_DAY_MINUTES;
        if (!absenceMinutes) invalid("Ungültige Abwesenheitsdauer.");
        store.saveEntry({ member, day, type: absence, absenceMinutes });
      } else if (type === "dienst") {
        const shift = {
          member,
          day,
          type: "Dienst",
          startTime,
          endTime,
          location,
        };
        const conflict = D.Validation.overlapError(store.data.schedule, shift);
        if (conflict) invalid(conflict);
        store.saveEntry(shift);
      } else {
        invalid("Unbekannter Eintragstyp.");
      }
    }
    if (!store.hasEntries() && !legend && !week)
      throw new Error("Keine Plandaten gefunden.");
    return { data: store.data, week, legend };
  }

  D.parseSchedule = parseSchedule;
})(window.Dienstplan);
