(function (D) {
  "use strict";

  const els = Object.fromEntries(
    Array.from(document.querySelectorAll("[id]"), (element) => [
      element.id,
      element,
    ]),
  );
  const store = D.createStore();

  function refresh() {
    const { schedule, allDayEvents } = store.data;
    D.Render.renderTable(els.scheduleBody, schedule, allDayEvents);
    els.memberList.replaceChildren(
      ...Object.keys(schedule).map((name) => new Option(name, name)),
    );
  }

  const editor = D.createEditor(els, store, refresh);
  const updateHeaders = D.setupWeek(els);
  D.setupSelection(els.scheduleBody, store, editor);
  D.Files.setupFiles(els, store, editor, refresh, updateHeaders);
  D.Print.setupPrint(els);

  els.clearBtn.addEventListener("click", () => {
    if (
      store.hasEntries() &&
      !confirm("Möchtest du wirklich die gesamte Woche leeren?")
    )
      return;
    store.clear();
    editor.reset();
    refresh();
  });

  document.addEventListener("keydown", (event) => {
    if (
      event.target.isContentEditable ||
      event.target.matches?.("input, select, textarea")
    )
      return;
    if (event.key === "Escape") editor.reset();
    if ((event.ctrlKey || event.metaKey) && event.key === "Backspace") {
      event.preventDefault();
      els.clearBtn.click();
    }
  });

  refresh();
})(window.Dienstplan);
