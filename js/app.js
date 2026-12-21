(function (D) {
  "use strict";

  const els = Object.fromEntries(
    Array.from(document.querySelectorAll("[id]"), (element) => [
      element.id,
      element,
    ]),
  );
  const store = D.createStore();
  const workspace = D.setupWorkspace(els);

  function refresh() {
    const { schedule, allDayEvents } = store.data;
    D.Render.renderTable(els.scheduleBody, schedule, allDayEvents);
    workspace.updateDay();
    els.memberList.replaceChildren(
      ...Object.keys(schedule).map((name) => new Option(name, name)),
    );
  }

  function changed() {
    refresh();
    plan.record();
  }
  const editor = D.createEditor(els, store, changed, workspace);
  const updateHeaders = D.setupWeek(els);
  D.setupSelection(els.scheduleBody, store, editor);
  const plan = D.setupDocument(
    els,
    store,
    editor,
    workspace,
    refresh,
    updateHeaders,
  );
  D.Files.setupFiles(els, editor, plan, workspace.notify);
  D.Print.setupPrint(els);

  els.clearBtn.addEventListener("click", () => {
    if (
      (store.hasEntries() || editor.hasDraft()) &&
      !confirm("Möchtest du wirklich die gesamte Woche leeren?")
    )
      return;
    store.clear();
    editor.reset();
    changed();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!workspace.closeMenus()) editor.close();
      return;
    }
    const modifier = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (modifier && key === "s") {
      event.preventDefault();
      els.saveBtn.click();
      return;
    }
    if (
      event.target.isContentEditable ||
      event.target.matches?.("input, select, textarea")
    )
      return;

    if (modifier && (key === "z" || key === "y")) {
      event.preventDefault();
      (event.shiftKey || key === "y" ? els.redoBtn : els.undoBtn).click();
      return;
    }
    if (modifier && event.key === "Backspace") {
      event.preventDefault();
      els.clearBtn.click();
    }
  });

  refresh();
})(window.Dienstplan);
