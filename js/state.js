(function (D) {
  "use strict";

  const store = D.createStore();
  const eventEditState = { day: null, index: null };
  const entryEditState = { member: null, day: null, index: null };
  let activeCell = null;
  let lastSubmittedFlash = { member: null, days: [] };

  function setActiveCell(cell) {
    if (cell && activeCell === cell) {
      cell.classList.remove("cell-active");
      activeCell = null;
      return;
    }
    if (activeCell && activeCell !== cell) {
      activeCell.classList.remove("cell-active");
    }
    if (cell) {
      cell.classList.add("cell-active");
    }
    activeCell = cell;
  }

  function clearActiveCell() {
    if (activeCell) {
      activeCell.classList.remove("cell-active");
    }
    activeCell = null;
  }

  function resetEventEditState() {
    eventEditState.day = null;
    eventEditState.index = null;
  }

  function resetEntryEditState() {
    entryEditState.member = null;
    entryEditState.day = null;
    entryEditState.index = null;
  }

  D.State = {
    store,
    get schedule() { return store.data.schedule; },
    get allDayEvents() { return store.data.allDayEvents; },
    eventEditState,
    entryEditState,
    setActiveCell,
    clearActiveCell,
    addEntry({ entryType, ...values }) {
      store.saveEntry({ ...values, type: entryType }, entryEditState.index === null ? null : entryEditState);
    },
    addAllDayEvent(values) {
      store.saveEvent(values, eventEditState.index === null ? null : eventEditState);
    },
    resetEventEditState,
    resetEntryEditState,
    get activeCell() {
      return activeCell;
    },
    set activeCell(v) {
      activeCell = v;
    },
    get lastSubmittedFlash() {
      return lastSubmittedFlash;
    },
    set lastSubmittedFlash(v) {
      lastSubmittedFlash = v;
    },
  };
})(window.Dienstplan || (window.Dienstplan = {}));
