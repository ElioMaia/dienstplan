(function (D) {
  "use strict";

  function parseTimeToMinutes(value) {
    if (
      typeof value !== "string" ||
      !/^([01]?\d|2[0-3]):[0-5]\d$/.test(value)
    ) {
      return null;
    }
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
  }

  function formatHours(minutes) {
    const totalMinutes = Math.round(minutes);
    const hours = Math.floor(totalMinutes / 60);
    const remainingMinutes = totalMinutes % 60;
    if (remainingMinutes === 0) {
      return `${hours} h`;
    }
    return `${hours} h ${remainingMinutes} min`;
  }

  function formatHoursDecimal(minutes) {
    return (minutes / 60).toFixed(2);
  }

  function formatHoursDecimalInput(minutes) {
    return formatHoursDecimal(minutes).replace(".", ",");
  }

  function formatTimeFromMinutes(totalMinutes) {
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  D.Time = {
    parseTimeToMinutes,
    formatHours,
    formatHoursDecimal,
    formatHoursDecimalInput,
    formatTimeFromMinutes,
  };
})(window.Dienstplan);
