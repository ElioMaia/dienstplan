(function (D) {
  "use strict";

  function escapeCsvValue(value, delimiter) {
    if (value === null || value === undefined) {
      return "";
    }
    const stringValue = String(value);
    if (
      stringValue.includes('"') ||
      stringValue.includes("\n") ||
      stringValue.includes("\r") ||
      stringValue.includes(delimiter)
    ) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return stringValue;
  }

  function parseCsvText(text) {
    const normalizedText = String(text || "").replace(/^\uFEFF/, "");
    const firstLine = normalizedText.split(/\r?\n/, 1)[0] || "";
    const delimiter = firstLine.includes(";") ? ";" : ",";
    const rows = [];
    let row = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < normalizedText.length; i += 1) {
      const char = normalizedText[i];
      const nextChar = normalizedText[i + 1];

      if (char === '"' && inQuotes && nextChar === '"') {
        current += '"';
        i += 1;
        continue;
      }

      if (char === '"') {
        inQuotes = !inQuotes;
        continue;
      }

      if (char === delimiter && !inQuotes) {
        row.push(current.trim());
        current = "";
        continue;
      }

      if ((char === "\n" || char === "\r") && !inQuotes) {
        row.push(current.trim());
        if (row.some((value) => value.length > 0)) {
          rows.push(row);
        }
        row = [];
        current = "";
        if (char === "\r" && nextChar === "\n") {
          i += 1;
        }
        continue;
      }

      if ((char === "\n" || char === "\r") && inQuotes) {
        current += "\n";
        if (char === "\r" && nextChar === "\n") {
          i += 1;
        }
        continue;
      }

      current += char;
    }

    if (inQuotes) throw new Error("Nicht geschlossenes Anführungszeichen.");
    row.push(current.trim());
    if (row.some((value) => value.length > 0)) {
      rows.push(row);
    }

    return { delimiter, rows };
  }

  function generateCsvContent({
    schedule,
    allDayEvents,
    week = "",
    legend = "",
  }) {
    const delimiter = ";";
    const header = [
      "Typ",
      "Mitarbeitende",
      "Tag",
      "Startzeit",
      "Endzeit",
      "Rolle/Notizen",
      "Ereignis",
      "Stunden (dezimal)",
    ];
    const rows = [header];

    if (week) {
      rows.push(["Meta", "", "", "", "", "Week", week, ""]);
    }

    if (legend) {
      rows.push(["Meta", "", "", "", "", "Legend", legend, ""]);
    }

    D.Config.weekDays.forEach((day) => {
      const events = allDayEvents[day];
      if (!events || events.length === 0) {
        return;
      }
      events.forEach((eventData) => {
        rows.push([
          "Ereignis",
          "",
          day,
          eventData.startTime || "",
          eventData.endTime || "",
          "",
          eventData.title,
          "",
        ]);
      });
    });

    Object.keys(schedule).forEach((member) => {
      D.Config.weekDays.forEach((day) => {
        const entry = schedule[member][day];
        if (!entry || entry.length === 0) {
          return;
        }
        const { segments } = D.BreakRules.calculateDayTotals(entry);
        segments.forEach(({ entry: segment, netMinutes }) => {
          rows.push([
            segment.type || "Dienst",
            member,
            day,
            segment.startTime,
            segment.endTime,
            segment.location || "",
            "",
            netMinutes === null ? "" : D.Time.formatHoursDecimal(netMinutes),
          ]);
        });
      });
    });

    return rows
      .map((row) =>
        row.map((value) => escapeCsvValue(value, delimiter)).join(delimiter),
      )
      .join("\n");
  }

  D.Csv = { generateCsvContent, parseCsvText };
})(window.Dienstplan);
