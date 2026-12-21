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

  function setupFiles(els, store, editor, refresh, updateHeaders) {
    const {
      csvImportBtn,
      csvFileInput,
      exportFilename,
      weekSelect,
      legendContent,
      saveBtn,
      csvExportBtn,
    } = els;
    let importedHandle = null;

    async function importFile(file, handle = null) {
      csvImportBtn.disabled = true;
      try {
        const { data, week, legend } = D.parseSchedule(await file.text());
        const content = D.Format.formatLegend(legend);
        store.replace(data);
        importedHandle = handle;
        saveBtn.disabled = false;
        exportFilename.value = baseName(file.name);
        weekSelect.value = week;
        legendContent.replaceChildren(content);
        editor.reset(false);
        updateHeaders();
        D.Print.syncLegendPrintState(legendContent);
        refresh();
      } catch (error) {
        alert("CSV-Import fehlgeschlagen: " + error.message);
      } finally {
        csvImportBtn.disabled = false;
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

    function getCsv() {
      return D.Csv.generateCsvContent({
        ...store.data,
        week: weekSelect.value,
        legend: legendContent.innerHTML.trim(),
      });
    }

    async function save() {
      if (!editor.commitPendingEdit()) return;
      const csv = getCsv();
      const name = baseName(exportFilename.value) + ".csv";
      if (importedHandle) {
        try {
          await write(importedHandle, csv);
          return;
        } catch (error) {
          if (error.name === "AbortError") return;
          importedHandle = null;
        }
      }
      if (window.showSaveFilePicker) {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: name,
            types,
          });
          await write(handle, csv);
          return;
        } catch (error) {
          if (error.name === "AbortError") return;
        }
      }
      download(csv, name);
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
        download(getCsv(), baseName(exportFilename.value) + ".csv");
    });
    saveBtn.addEventListener("click", save);
  }

  D.Files = { setupFiles, baseName };
})(window.Dienstplan);
