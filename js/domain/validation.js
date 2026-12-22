(function (D) {
  "use strict";

  function timeError(start, end) {
    if (!start && !end) return "";
    const from = D.Time.parseTimeToMinutes(start);
    const to = D.Time.parseTimeToMinutes(end);
    if (from === null || to === null)
      return "Bitte Start- und Endzeit angeben.";
    if (to < from) return "Die Endzeit darf nicht vor der Startzeit liegen.";
    return "";
  }

  function overlapError(
    schedule,
    { member, day, startTime, endTime },
    selection,
  ) {
    const start = D.Time.parseTimeToMinutes(startTime);
    const end = D.Time.parseTimeToMinutes(endTime);
    if (start === null || end === null || start >= end) return "";
    const sameCell = selection?.member === member && selection.day === day;
    const conflict = schedule[member]?.[day]?.find((entry, index) => {
      if (sameCell && index === selection.index) return false;
      const from = D.Time.parseTimeToMinutes(entry.startTime);
      const to = D.Time.parseTimeToMinutes(entry.endTime);
      return (
        from !== null &&
        to !== null &&
        Math.max(start, from) < Math.min(end, to)
      );
    });
    return conflict
      ? `${member} hat am ${day} bereits einen Dienst von ${conflict.startTime} bis ${conflict.endTime} Uhr.`
      : "";
  }

  function parseHoursToMinutes(value) {
    const normalized = String(value ?? "")
      .trim()
      .replace(",", ".");
    if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
    const minutes = Math.round(Number(normalized) * 60);
    return Number.isSafeInteger(minutes) && minutes > 0 ? minutes : null;
  }

  D.Validation = { timeError, overlapError, parseHoursToMinutes };
})(window.Dienstplan);
