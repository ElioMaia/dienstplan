(function (D) {
  "use strict";

  function parseWeekValue(value) {
    if (!/^\d{4}-W\d{2}$/.test(value)) return null;
    const [year, week] = value.split("-W").map(Number);
    if (year < 1 || week < 1 || week > getIsoWeeksInYear(year)) return null;
    return { year, week };
  }

  function getIsoWeekStartDate(year, week) {
    const jan4 = new Date(2000, 0, 4);
    jan4.setFullYear(year);
    const jan4Day = jan4.getDay() || 7;
    const mondayWeek1 = new Date(jan4);
    mondayWeek1.setDate(jan4.getDate() - jan4Day + 1);
    const mondayTarget = new Date(mondayWeek1);
    mondayTarget.setDate(mondayWeek1.getDate() + (week - 1) * 7);
    return mondayTarget;
  }

  function formatDate(date) {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  }

  function getIsoWeeksInYear(year) {
    const start = getIsoWeekStartDate(year, 1);
    const next = getIsoWeekStartDate(year + 1, 1);
    return Math.round((next - start) / (7 * 24 * 60 * 60 * 1000));
  }

  function shiftWeek(value, delta) {
    const parsed = parseWeekValue(value);
    if (!parsed) {
      return value;
    }
    let newWeek = parsed.week + delta;
    let newYear = parsed.year;
    if (newWeek < 1) {
      newYear -= 1;
      newWeek = getIsoWeeksInYear(newYear);
    } else if (newWeek > getIsoWeeksInYear(newYear)) {
      newYear += 1;
      newWeek = 1;
    }
    const weekStr = String(newWeek).padStart(2, "0");
    return `${String(newYear).padStart(4, "0")}-W${weekStr}`;
  }

  D.Week = {
    parseWeekValue,
    getIsoWeekStartDate,
    formatDate,
    getIsoWeeksInYear,
    shiftWeek,
  };
})(window.Dienstplan);
