(function (D) {
  "use strict";

  const types = [{ description: "CSV", accept: { "text/csv": [".csv"] } }];

  function baseName(name) {
    const filename = name.split(/[\\/]/).pop().trim();
    const stem = filename.replace(/(?:\.(?:csv|pdf))+$/i, "").trim();
    return (stem || "dienstplan").replace(/[:*?"<>|]+/g, "-");
  }

  function download(csv, name) {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  }

  async function write(handle, csv) {
    const writable = await handle.createWritable();
    await writable.write(csv);
    await writable.close();
  }

  function setupFiles(els, editor, plan, notify) {
    const {
      csvImportBtn,
      csvFileInput,
      exportFilename,
      saveBtn,
      csvExportBtn,
    } = els;
    let importedHandle = null;

    async function importFile(file, handle = null) {
      plan.setReading(true);
      try {
        const parsed = D.parseSchedule(await file.text());
        if (plan.load(parsed, file.name)) importedHandle = handle;
      } catch (error) {
        alert("CSV-Import fehlgeschlagen: " + error.message);
      } finally {
        plan.setReading(false);
      }
    }

    async function open() {
      if (window.showOpenFilePicker) {
        try {
          const [handle] = await window.showOpenFilePicker({
            multiple: false,
            types,
          });
          await importFile(await handle.getFile(), handle);
          return;
        } catch (error) {
          if (error.name === "AbortError") return;
        }
      }
      csvFileInput.value = "";
      csvFileInput.click();
    }

    function downloadCopy(csv, name) {
      download(csv, name);
      notify("CSV-Download gestartet");
    }

    async function save() {
      if (!editor.commitPendingEdit()) return;
      if (editor.hasDraft()) {
        notify("Bitte den neuen Eintrag zuerst hinzufügen.");
        return;
      }
      const csv = plan.csv();
      const name = baseName(exportFilename.value) + ".csv";
      const snapshot = plan.beginSave();
      let saved = false;
      let failed = false;
      try {
        if (importedHandle && !plan.nameChanged()) {
          try {
            await write(importedHandle, csv);
            saved = true;
            return;
          } catch (error) {
            if (error.name === "AbortError") return;
            importedHandle = null;
            failed = true;
          }
        }
        if (window.showSaveFilePicker) {
          const handle = await window.showSaveFilePicker({
            suggestedName: name,
            types,
          });
          await write(handle, csv);
          importedHandle = handle;
          exportFilename.value = baseName(handle.name || name);
          saved = true;
          failed = false;
        } else {
          downloadCopy(csv, name);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          failed = true;
          download(csv, name);
          notify("Speichern fehlgeschlagen. CSV-Download gestartet.");
        }
      } finally {
        plan.finishSave(saved ? snapshot : null, failed);
      }
    }

    exportFilename.addEventListener("change", () => {
      if (exportFilename.value)
        exportFilename.value = baseName(exportFilename.value);
    });
    csvImportBtn.addEventListener("click", open);
    csvFileInput.addEventListener("change", () => {
      const file = csvFileInput.files[0];
      if (file) importFile(file);
    });
    csvExportBtn.addEventListener("click", () => {
      if (editor.commitPendingEdit())
        downloadCopy(plan.csv(), baseName(exportFilename.value) + ".csv");
    });
    saveBtn.addEventListener("click", save);
  }

  D.Files = { setupFiles, baseName };
})(window.Dienstplan);
