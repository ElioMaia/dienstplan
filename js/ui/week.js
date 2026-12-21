(function (D) {
  "use strict";

  function setupWeek({ weekSelect, weekPrevBtn, weekNextBtn, scheduleTable }) {
    const headers = scheduleTable.querySelectorAll("th[data-day]");
    function updateHeaders() {
      const week = D.Week.parseWeekValue(weekSelect.value);
      weekPrevBtn.disabled = weekNextBtn.disabled = !week;
      const monday = week && D.Week.getIsoWeekStartDate(week.year, week.week);
      headers.forEach((header) => {
        const span = header.querySelector(".day-date");
        span.classList.toggle("d-none", !week);
        span.textContent = "";
        if (!week) return;
        const date = new Date(monday);
        date.setDate(
          monday.getDate() + D.Config.weekDays.indexOf(header.dataset.day),
        );
        span.textContent = D.Week.formatDate(date);
      });
    }
    function shift(delta) {
      weekSelect.value = D.Week.shiftWeek(weekSelect.value, delta);
      updateHeaders();
    }
    weekSelect.addEventListener("change", updateHeaders);
    weekPrevBtn.addEventListener("click", () => shift(-1));
    weekNextBtn.addEventListener("click", () => shift(1));
    updateHeaders();
    return updateHeaders;
  }

  D.setupWeek = setupWeek;
})(window.Dienstplan);
