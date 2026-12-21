(function (D) {
  "use strict";

  function setupWorkspace(els) {
    const {
      editorPanel,
      dayTabs,
      scheduleTable,
      toolbar,
      planView,
      legendContent,
    } = els;
    const narrow = window.matchMedia?.("(max-width: 1259px)");
    const mobile = window.matchMedia?.("(max-width: 768px)");
    let selectedDay = D.Config.weekDays[0];
    let lastTrigger;
    let timer;

    function syncPanel() {
      const overlay = !editorPanel.hidden && narrow?.matches;
      editorPanel.setAttribute("role", overlay ? "dialog" : "complementary");
      if (overlay) editorPanel.setAttribute("aria-modal", "true");
      else editorPanel.removeAttribute("aria-modal");
      for (const element of [toolbar, planView, legendContent.parentElement]) {
        element.inert = Boolean(overlay);
      }
    }
    narrow?.addEventListener("change", syncPanel);
    function show(trigger) {
      lastTrigger = trigger;
      editorPanel.hidden = false;
      editorPanel.querySelector(".panel").scrollTop = 0;
      syncPanel();
    }
    function hide() {
      if (editorPanel.hidden) return;
      editorPanel.hidden = true;
      syncPanel();
      lastTrigger?.focus({ preventScroll: true });
    }

    function updateDay() {
      scheduleTable.classList.toggle("single-day", Boolean(selectedDay));
      for (const cell of scheduleTable.querySelectorAll("[data-day]")) {
        cell.classList.toggle("current-day", cell.dataset.day === selectedDay);
      }
      for (const button of dayTabs.children) {
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.day === selectedDay),
        );
      }
    }
    for (const day of [...D.Config.weekDays, ""]) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.day = day;
      button.setAttribute("aria-label", day || "Ganze Woche");
      button.textContent = day.slice(0, 2) || "Woche";
      button.addEventListener("click", () => {
        selectedDay = day;
        updateDay();
        scheduleTable.parentElement.scrollLeft = 0;
      });
      dayTabs.append(button);
    }

    els.emptyEntryBtn.addEventListener("click", () => els.newEntryBtn.click());

    const menus = toolbar.querySelectorAll(".tool-menu");
    document.addEventListener("click", (event) => {
      for (const menu of menus) {
        if (!menu.contains(event.target) || event.target.closest("button"))
          menu.open = false;
      }
    });
    function closeMenus() {
      const menu = toolbar.querySelector(".tool-menu[open]");
      if (!menu) return false;
      menu.open = false;
      menu.querySelector("summary").focus();
      return true;
    }
    function notify(message) {
      clearTimeout(timer);
      els.notice.textContent = message;
      els.notice.hidden = false;
      timer = setTimeout(() => {
        els.notice.hidden = true;
      }, 3200);
    }
    return {
      show,
      hide,
      updateDay,
      closeMenus,
      notify,
      get day() {
        return mobile?.matches ? selectedDay : "";
      },
    };
  }
  D.setupWorkspace = setupWorkspace;
})(window.Dienstplan);
