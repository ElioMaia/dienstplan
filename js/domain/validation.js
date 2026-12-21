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

  function parseHoursToMinutes(value) {
    const normalized = String(value ?? "")
      .trim()
      .replace(",", ".");
    if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
    const minutes = Math.round(Number(normalized) * 60);
    return Number.isSafeInteger(minutes) && minutes > 0 ? minutes : null;
  }

  D.Validation = { timeError, parseHoursToMinutes };
})(window.Dienstplan);
