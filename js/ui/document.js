(function (D) {
  "use strict";

  function setupDocument(
    els,
    store,
    editor,
    workspace,
    refresh,
    updateHeaders,
  ) {
    const {
      weekSelect,
      legendContent,
      undoBtn,
      redoBtn,
      saveStatus,
      saveBtn,
      csvImportBtn,
      exportFilename,
    } = els;
    const history = D.createHistory(snapshot());
    const recovery = D.setupRecovery(els, workspace.notify);
    let savedName = null;
    let saving = false;
    let reading = false;
    let failed = false;

    function snapshot() {
      return JSON.stringify({
        data: store.data,
        week: weekSelect.value,
        legend: legendContent.innerHTML,
      });
    }
    function csv() {
      return D.Csv.generateCsvContent({
        ...store.data,
        week: weekSelect.value,
        legend: legendContent.innerHTML.trim(),
      });
    }
    function nameChanged() {
      if (savedName === null) return false;
      const name = exportFilename.value.trim();
      return !name || D.Files.baseName(name) !== savedName;
    }
    function dirty() {
      return history.dirty || editor.hasDraft() || nameChanged();
    }
    function update() {
      undoBtn.disabled = !history.canUndo;
      redoBtn.disabled = !history.canRedo;
      saveBtn.disabled = csvImportBtn.disabled = saving || reading;
      exportFilename.readOnly = saving;
      let state = savedName === null ? "new" : "saved";
      let text = savedName === null ? "Neuer Plan" : "Gespeichert";
      if (saving) {
        state = "busy";
        text = "Speichert …";
      } else if (failed) {
        state = "error";
        text = "Speicherfehler";
      } else if (dirty()) {
        state = "dirty";
        text = "Ungespeichert";
      }
      saveStatus.dataset.state = state;
      if (saveStatus.textContent !== text) saveStatus.textContent = text;
    }

    function record() {
      history.record(snapshot());
      failed = false;
      recovery.update();
      update();
    }
    function apply({ data, week, legend }) {
      const content = D.Format.formatLegend(legend);
      data.schedule = Object.assign(Object.create(null), data.schedule);
      store.replace(data);
      weekSelect.value = week;
      legendContent.replaceChildren(content);
      editor.reset(false);
      updateHeaders();
      D.Print.syncLegendPrintState(legendContent);
      refresh();
    }
    function move(forward) {
      if (!editor.canDiscard()) return;
      const next = forward ? history.redo() : history.undo();
      if (!next) return;
      apply(JSON.parse(next));
      failed = false;
      recovery.update();
      update();
    }
    function load(plan, name) {
      if (
        dirty() &&
        !confirm("Ungespeicherte Änderungen verwerfen und die CSV öffnen?")
      )
        return false;
      apply(plan);
      savedName = D.Files.baseName(name);
      exportFilename.value = savedName;
      history.load(snapshot());
      failed = false;
      recovery.update();
      update();
      workspace.notify("CSV importiert");
      return true;
    }

    undoBtn.addEventListener("click", () => move(false));
    redoBtn.addEventListener("click", () => move(true));
    weekSelect.addEventListener("change", record);
    els.weekPrevBtn.addEventListener("click", record);
    els.weekNextBtn.addEventListener("click", record);
    legendContent.addEventListener("input", record);
    exportFilename.addEventListener("input", update);
    els.scheduleForm.addEventListener("input", update);
    els.scheduleForm.addEventListener("change", update);
    els.scheduleForm.addEventListener("reset", () => queueMicrotask(update));
    window.addEventListener("beforeunload", (event) => {
      if (!dirty()) return;
      event.preventDefault();
      event.returnValue = true;
    });
    recovery.init(
      () =>
        history.dirty &&
        (store.hasEntries() ||
          weekSelect.value ||
          legendContent.innerHTML.trim())
          ? csv()
          : null,
      (plan, name) => {
        apply(plan);
        exportFilename.value = name ? D.Files.baseName(name) : "";
        record();
        workspace.notify("Plan wiederhergestellt. Bitte als CSV speichern.");
      },
    );
    update();
    return {
      record,
      load,
      csv,
      nameChanged,
      setReading(value) {
        reading = value;
        update();
      },
      beginSave() {
        saving = true;
        failed = false;
        update();
        return history.current;
      },
      finishSave(saved, error) {
        saving = false;
        failed = error;
        if (saved) {
          history.markSaved(saved);
          savedName = D.Files.baseName(exportFilename.value);
          recovery.update();
          workspace.notify("CSV gespeichert");
        }
        update();
      },
    };
  }

  D.setupDocument = setupDocument;
})(window.Dienstplan);
