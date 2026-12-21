(function (D) {
  "use strict";

  D.Config = Object.freeze({
    weekDays: Object.freeze([
      "Montag",
      "Dienstag",
      "Mittwoch",
      "Donnerstag",
      "Freitag",
    ]),
    absenceTypes: Object.freeze(["Urlaub", "Krank", "Feiertag"]),
    DEFAULT_FULL_DAY_MINUTES: 468,
    TARGET_WEEKLY_MINUTES: 39 * 60,
    TOLERANCE_MINUTES: 30,
    BREAK_AFTER_MINUTES: 6 * 60,
    BREAK_DURATION_MINUTES: 30,
    MIN_BREAK_GAP_MINUTES: 30,
  });
})(window.Dienstplan || (window.Dienstplan = {}));
