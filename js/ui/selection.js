(function (D) {
  "use strict";

  function setupSelection(body, store, editor) {
    body.addEventListener("click", (event) => {
      const cell = event.target.closest("td[data-day]");
      if (!cell || !editor.canDiscard()) return;

      const { member } = cell.parentElement.dataset;
      const { day } = cell.dataset;
      const isEvent = member === undefined;
      const item = event.target.closest(
        "[data-entry-index], [data-event-index]",
      );
      const add = event.target.closest("[data-add-entry]");
      const index = item
        ? Number(item.dataset.entryIndex ?? item.dataset.eventIndex)
        : null;
      const entries = isEvent
        ? store.data.allDayEvents[day]
        : store.data.schedule[member][day];
      const sameCell = cell.classList.contains("cell-active");
      if (sameCell && !add && (!item || index === editor.selection?.index)) {
        editor.reset(false);
        return;
      }

      editor.reset(false);
      cell.classList.add("cell-active");
      // Clicking empty space between shifts highlights the cell without editing a shift.
      if (!isEvent && entries?.length && !item && !add) return;
      editor.select({ member, day, index }, entries?.[index]);
    });
  }

  D.setupSelection = setupSelection;
})(window.Dienstplan);
