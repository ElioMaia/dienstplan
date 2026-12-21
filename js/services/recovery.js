(function (D) {
  "use strict";

  function setupRecovery(els, notify) {
    const key = "dienstplan:recovery:" + window.location.pathname;
    const toggle = els.recoveryToggle;
    let getBackup;

    function update() {
      if (!toggle.checked) return;
      try {
        const csv = getBackup();
        if (csv) {
          localStorage.setItem(
            key,
            JSON.stringify({ csv, name: els.exportFilename.value }),
          );
        } else {
          localStorage.removeItem(key);
        }
      } catch {
        toggle.checked = false;
        notify("Lokale Sicherung nicht möglich. Bitte als CSV speichern.");
      }
    }

    toggle.addEventListener("change", () => {
      if (toggle.checked) {
        toggle.checked = confirm(
          "Ungespeicherte Einträge mit Namen und Abwesenheiten in diesem Browser sichern? Andere Nutzer desselben Browserprofils können sie lesen. Speichern oder Deaktivieren entfernt die Kopie.",
        );
        update();
      } else {
        try {
          localStorage.removeItem(key);
        } catch {
          notify("Lokale Kopie konnte nicht entfernt werden.");
        }
      }
    });

    function init(backup, restore) {
      getBackup = backup;
      let raw;
      try {
        raw = localStorage.getItem(key);
      } catch {
        return; // Local files and private tabs may have no browser storage.
      }
      if (!raw) return;
      try {
        if (
          confirm(
            "Ungespeicherten Wochenplan aus diesem Browser wiederherstellen? Abbrechen verwirft die lokale Kopie.",
          )
        ) {
          const { csv, name } = JSON.parse(raw);
          restore(D.parseSchedule(csv), name);
          toggle.checked = true;
        } else {
          localStorage.removeItem(key);
        }
      } catch {
        notify("Die lokale Kopie konnte nicht geladen werden.");
      }
    }
    return { init, update };
  }

  D.setupRecovery = setupRecovery;
})(window.Dienstplan);
