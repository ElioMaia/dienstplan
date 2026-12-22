const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { JSDOM, VirtualConsole } = require("jsdom");

const header =
  "Typ;Mitarbeitende;Tag;Startzeit;Endzeit;Rolle/Notizen;Ereignis;Stunden (dezimal)";
const first = "Dienst;Alex;Montag;08:00;14:00;;;6.00";
const second = "Dienst;Alex;Montag;14:00;14:15;;;0.00";
const tick = () => new Promise((resolve) => setImmediate(resolve));

function openPlanner(t, prepare = () => {}) {
  const root = join(__dirname, "..");
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => errors.push(error));
  const { window } = new JSDOM(readFileSync(join(root, "index.html"), "utf8"), {
    url: "https://planner.test/",
    runScripts: "outside-only",
    virtualConsole,
  });
  const { document } = window;
  t.after(() => {
    window.close();
    assert.deepEqual(errors, []);
  });
  prepare(window);
  window.requestAnimationFrame = (callback) => callback();
  for (const script of document.querySelectorAll("script[src]")) {
    window.eval(readFileSync(join(root, script.getAttribute("src")), "utf8"));
  }

  const get = (id) => document.getElementById(id);
  const find = (selector) => document.querySelector(selector);
  const set = (id, value) => {
    const field = get(id);
    field.value = value;
    for (const type of ["input", "change"])
      field.dispatchEvent(new window.Event(type, { bubbles: true }));
  };
  const writes = [];
  async function load(name, ...rows) {
    window.showOpenFilePicker = async () => [
      {
        getFile: async () => ({
          name,
          text: async () => [header, ...rows].join("\n"),
        }),
        createWritable: async () => ({
          write: async (csv) => writes.push({ name, csv }),
          close: async () => {},
        }),
      },
    ];
    get("csvImportBtn").click();
    await tick();
  }
  return { window, get, find, set, load, writes };
}

test("all-days submit, smart end, cell toggle, deletion and clear", (t) => {
  const { window, get, find, set } = openPlanner(t);
  set("memberName", "Alex");
  set("startTime", "08:00");
  assert.equal(get("endTime").value, "16:18");
  get("allDaysToggle").click();
  get("submitBtn").click();
  assert.equal(get("scheduleBody").querySelectorAll(".entry-line").length, 5);
  assert.equal(find(".total-cell").textContent, "39 h");
  find(".entry-line").click();
  assert.equal(get("deleteBtn").disabled, false);
  find(".entry-line").click();
  assert.equal(get("deleteBtn").disabled, true);
  find(".entry-line").click();
  get("deleteBtn").click();
  assert.equal(get("scheduleBody").querySelectorAll(".entry-line").length, 4);
  window.confirm = () => true;
  get("clearBtn").click();
  assert.equal(find(".entry-line"), null);
  assert.equal(get("memberList").children.length, 0);
});

test("reimport during an edit preserves both shifts and saves the next edit to the right file", async (t) => {
  const { get, find, set, load, writes, window } = openPlanner(t);
  await load("old.csv", first);
  find(".entry-line").click();
  await load("new.csv", first, second);
  assert.equal(get("deleteBtn").disabled, true);
  assert.equal(get("scheduleBody").querySelectorAll(".entry-line").length, 2);
  assert.equal(find(".duration-text").textContent, " (5 h 45 min)");
  assert.equal(
    find('[data-entry-index="1"]').nextElementSibling.textContent,
    "Pause",
  );
  find(".entry-line").click();
  set("location", "Team A");
  const alerts = [];
  window.alert = (text) => alerts.push(text);
  await load("invalid.csv", first, "broken");
  assert.equal(alerts.length, 1);
  assert.equal(get("exportFilename").value, "new");
  assert.equal(get("location").value, "Team A");
  get("saveBtn").click();
  await tick();
  assert.equal(writes.length, 1);
  assert.equal(writes[0].name, "new.csv");
  assert.match(writes[0].csv, /Team A;;5.75/);
  assert.match(writes[0].csv, /14:00;14:15;;;0.00/);
});

test("names stay text, legend keeps supported formatting and removes attributes", async (t) => {
  const { get, find, load, window } = openPlanner(t);
  await load(
    "plan.csv",
    first.replace("Alex", "<i>Alex</i>"),
    "Meta;;;;;Legend;<b class=old>Info</b><br><span>Details</span>;",
    "Meta;;;;;Week;2026-W53;",
  );
  assert.equal(find("tr[data-member] strong").textContent, "<i>Alex</i>");
  assert.equal(get("legendContent").innerHTML, "<b>Info</b><br>Details");
  assert.equal(find(".day-date").textContent, "28.12.2026");
  get("weekNextBtn").click();
  assert.equal(get("weekSelect").value, "2027-W01");
  window.confirm = () => false;
  await load("other.csv", second);
  assert.equal(get("weekSelect").value, "2027-W01");
  assert.equal(get("exportFilename").value, "plan");
  window.confirm = () => true;
  await load("other.csv", second);
  assert.equal(get("legendContent").innerHTML, "");
  assert.equal(get("weekSelect").value, "");
});

test("event details start collapsed and reveal a missing title on submit", (t) => {
  const { get, find, set } = openPlanner(t);
  const details = find(".form-details");
  get("newEventBtn").click();
  assert.equal(details.open, false);
  set("weekday", "Montag");
  get("submitBtn").click();
  assert.equal(details.open, true);
  set("eventTitle", "Teamrunde");
  get("submitBtn").click();
  find(".event-item").click();
  assert.equal(details.open, false);
  assert.equal(get("eventTitle").value, "Teamrunde");
  details.querySelector("summary").click();
  assert.equal(details.open, true);
  get("closeEditorBtn").click();
  find(".events-cell").click();
  assert.equal(details.open, false);
});

test("events require a complete valid range or no times and support multiline text", (t) => {
  const { get, find, set } = openPlanner(t);
  find(".events-cell").click();
  set("eventTitle", "**Team**\nBesprechung");
  set("startTime", "12:00");
  get("submitBtn").click();
  assert.equal(find(".event-item"), null);
  set("endTime", "11:00");
  get("submitBtn").click();
  assert.equal(find(".event-item"), null);
  set("endTime", "13:00");
  get("submitBtn").click();
  assert.equal(find(".event-item strong").textContent, "Team");
  assert.ok(find(".event-item br"));
  find(".event-item").click();
  get("deleteBtn").click();
  assert.equal(find(".event-item"), null);
});

test("a gap between shifts appears in the cell without reducing exported hours", async (t) => {
  const { get, find, load, writes } = openPlanner(t);
  await load("plan.csv", first, "Dienst;Alex;Montag;14:45;16:45;;;2.00");
  const divider = find(".break-divider");
  assert.equal(divider.textContent, "Pause");
  assert.equal(divider.previousElementSibling.dataset.entryIndex, "0");
  assert.equal(divider.nextElementSibling.dataset.entryIndex, "1");
  assert.equal(
    divider.nextElementSibling.querySelector(".duration-text").textContent,
    " (2 h)",
  );
  get("saveBtn").click();
  await tick();
  assert.match(writes[0].csv, /08:00;14:00;;;6.00/);
  assert.match(writes[0].csv, /14:45;16:45;;;2.00/);
});

test("overlap checks skip the edited shift and allow touching times", async (t) => {
  const { get, find, set, load, writes } = openPlanner(t);
  await load("plan.csv", first, second);
  find(".entry-line").click();
  set("endTime", "14:30");
  get("saveBtn").click();
  await tick();
  assert.equal(writes.length, 0);
  assert.match(get("endTime").validationMessage, /Alex.*Montag.*14:00.*14:15/);
  set("endTime", "14:00");
  set("startTime", "09:00");
  get("saveBtn").click();
  await tick();
  assert.match(writes[0].csv, /09:00;14:00/);
});

test("conflicts on a later weekday prevent partial all-days changes", async (t) => {
  const { get, find, set, load } = openPlanner(t);
  await load("plan.csv", first.replace("Montag", "Freitag"));
  get("newEntryBtn").click();
  set("memberName", "Alex");
  set("startTime", "10:00");
  set("endTime", "12:00");
  get("allDaysToggle").click();
  get("submitBtn").click();
  assert.match(get("timeFeedback").textContent, /Freitag/);
  assert.equal(find('[data-day="Montag"] .entry-line'), null);
  assert.equal(get("editorPanel").hidden, false);
  set("memberName", "Sam");
  get("submitBtn").click();
  assert.equal(
    find('[data-member="Sam"]').querySelectorAll(".entry-line").length,
    5,
  );
});

test("an overlapping CSV row is rejected without replacing the open file", async (t) => {
  const { get, window, load, writes } = openPlanner(t);
  await load("original.csv", second);
  const alerts = [];
  window.alert = (message) => alerts.push(message);
  await load("other.csv", first, "Dienst;Alex;Montag;07:00;09:00;;;2.00");
  assert.match(alerts[0], /Datensatz 2.*Alex.*Montag.*08:00.*14:00/);
  get("saveBtn").click();
  await tick();
  assert.equal(writes[0].name, "original.csv");
  assert.match(writes[0].csv, /14:00;14:15/);
});

test("an invalid selected shift blocks saving without discarding the edit", async (t) => {
  const { get, find, set, load, writes } = openPlanner(t);
  await load("plan.csv", first);
  find(".entry-line").click();
  set("endTime", "07:00");
  get("saveBtn").click();
  await tick();
  assert.equal(writes.length, 0);
  assert.equal(get("deleteBtn").disabled, false);
  assert.equal(
    get("endTime").validationMessage,
    "Die Endzeit darf nicht vor der Startzeit liegen.",
  );
  set("endTime", "09:00");
  get("saveBtn").click();
  await tick();
  assert.match(writes[0].csv, /08:00;09:00;;;1.00/);
});

test("import and CSV download keep only the filename on Windows and macOS", async (t) => {
  const { get, window, load, set } = openPlanner(t);
  await load("C:\\fakepath\\Team Nord\\KW 03.csv", first);
  assert.equal(get("exportFilename").value, "KW 03");

  let download;
  window.URL.createObjectURL = () => "blob:plan";
  window.URL.revokeObjectURL = () => {};
  window.HTMLAnchorElement.prototype.click = function () {
    download = this.download;
  };
  set("exportFilename", "/Users/test/Pläne/KW 04.CSV");
  assert.equal(get("exportFilename").value, "KW 04");
  get("csvExportBtn").click();
  assert.equal(download, "KW 04.csv");
});

test("renaming prompts for Save As and switches files only after a successful write", async (t) => {
  const { get, window, load, set, writes } = openPlanner(t);
  await load("KW01.csv", first);
  set("exportFilename", "KW02");
  assert.equal(get("saveStatus").dataset.state, "dirty");
  const suggestions = [];
  window.showSaveFilePicker = async ({ suggestedName }) => {
    suggestions.push(suggestedName);
    if (suggestions.length === 1)
      throw new window.DOMException("Cancelled", "AbortError");
    return {
      name: "Team KW02.csv",
      createWritable: async () => ({
        write: async (csv) => writes.push({ name: "Team KW02.csv", csv }),
        close: async () => {},
      }),
    };
  };
  get("saveBtn").click();
  await tick();
  assert.equal(writes.length, 0);
  assert.equal(get("saveStatus").dataset.state, "dirty");
  set("exportFilename", "KW01.csv");
  assert.equal(get("saveStatus").dataset.state, "saved");
  get("saveBtn").click();
  await tick();
  assert.equal(writes[0].name, "KW01.csv");

  set("exportFilename", "KW02");
  get("saveBtn").click();
  await tick();
  assert.equal(get("exportFilename").value, "Team KW02");
  assert.equal(get("saveStatus").dataset.state, "saved");
  set("weekSelect", "2026-W02");
  get("saveBtn").click();
  await tick();
  assert.deepEqual(suggestions, ["KW02.csv", "KW02.csv"]);
  assert.deepEqual(
    writes.map((w) => w.name),
    ["KW01.csv", "Team KW02.csv", "Team KW02.csv"],
  );
  assert.match(writes[2].csv, /2026-W02/);
});

test("Save As suggests a CSV filename without directories", async (t) => {
  const { get, window } = openPlanner(t);
  const file = {
    name: "Team.csv",
    text: async () => [header, first].join("\n"),
  };
  const input = get("csvFileInput");
  Object.defineProperty(input, "files", { value: [file] });
  input.dispatchEvent(new window.Event("change"));
  await tick();
  let suggestedName;
  window.showSaveFilePicker = async (options) => {
    suggestedName = options.suggestedName;
    throw new window.DOMException("Cancelled", "AbortError");
  };
  get("exportFilename").value = "C:\\Pläne\\Team.KW03.csv";
  get("saveBtn").click();
  await tick();
  assert.equal(suggestedName, "Team.KW03.csv");
});

test("print mode uses only the filename and restores the original title and stylesheet", (t) => {
  const { get, window } = openPlanner(t);
  const title = window.document.title;
  let mode;
  get("exportFilename").value = "/Users/test/Pläne/Plan-03.pdf";
  window.print = () => {
    mode = [
      window.document.title,
      get("printStyles").media,
      get("workspaceStyles").media,
    ];
    window.dispatchEvent(new window.Event("afterprint"));
  };
  get("pdfBtn").click();
  assert.deepEqual(mode, ["Plan-03", "all", "not all"]);
  assert.equal(get("workspaceStyles").media, "screen");
  assert.equal(window.document.title, title);
  assert.equal(get("printStyles").media, "print");
  assert.equal(
    window.document.body.style.getPropertyValue("--print-scale"),
    "",
  );
});

test("mobile day switch, form, undo and redo keep the whole week", async (t) => {
  const { window, get, find, set, load, writes } = openPlanner(t, (w) => {
    w.matchMedia = () => ({ matches: true, addEventListener() {} });
  });
  await load("plan.csv", first);
  const leaving = () =>
    !window.dispatchEvent(
      new window.Event("beforeunload", { cancelable: true }),
    );
  assert.equal(leaving(), false);
  assert.ok(get("editorPanel").hidden);
  find('#dayTabs [data-day="Mittwoch"]').click();
  get("newEntryBtn").click();
  assert.equal(get("weekday").value, "Mittwoch");
  assert.equal(get("editorPanel").hidden, false);
  assert.equal(get("planView").inert, true);
  set("memberName", "Sam");
  set("startTime", "08:00");
  assert.ok(leaving());
  get("submitBtn").click();
  assert.ok(get("editorPanel").hidden);
  assert.equal(get("planView").inert, false);
  assert.equal(get("saveStatus").dataset.state, "dirty");
  assert.equal(
    get("scheduleBody").querySelectorAll(".current-day .entry-line").length,
    1,
  );
  assert.equal(get("scheduleBody").querySelectorAll(".entry-line").length, 2);
  get("undoBtn").click();
  assert.equal(get("saveStatus").dataset.state, "saved");
  assert.equal(leaving(), false);
  assert.equal(find('[data-member="Sam"]'), null);
  get("redoBtn").click();
  get("saveBtn").click();
  assert.equal(get("saveStatus").dataset.state, "busy");
  await tick();
  assert.equal(get("saveStatus").dataset.state, "saved");
  assert.match(writes[0].csv, /Alex;Montag/);
  assert.match(writes[0].csv, /Sam;Mittwoch/);
  find('#dayTabs [data-day=""]').click();
  assert.equal(get("scheduleTable").classList.contains("single-day"), false);
});

test("keyboard shortcuts preserve native text editing, undo a clear and branch history", async (t) => {
  const { window, get, load, find, set } = openPlanner(t);
  const key = (target, shiftKey = false) =>
    target.dispatchEvent(
      new window.KeyboardEvent("keydown", {
        key: "z",
        metaKey: true,
        shiftKey,
        bubbles: true,
      }),
    );
  await load("plan.csv", first);
  window.confirm = () => true;
  get("clearBtn").click();
  assert.equal(find(".entry-line"), null);
  key(get("exportFilename"));
  assert.equal(find(".entry-line"), null);
  key(window.document);
  assert.ok(find(".entry-line"));
  key(window.document, true);
  assert.equal(find(".entry-line"), null);
  key(window.document);
  set("weekSelect", "2026-W38");
  assert.equal(get("redoBtn").disabled, true);
  get("legendContent").textContent = "Team";
  get("legendContent").dispatchEvent(new window.Event("input"));
  get("undoBtn").click();
  assert.equal(get("legendContent").textContent, "");
  get("undoBtn").click();
  assert.equal(get("weekSelect").value, "");
  assert.equal(get("saveStatus").dataset.state, "saved");
});

test("saving an earlier snapshot leaves later changes unsaved", async (t) => {
  const { window, get, set } = openPlanner(t);
  let finish;
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  window.showSaveFilePicker = async () => ({
    name: "Team.csv",
    createWritable: async () => ({
      write: async () => {},
      close: () => pending,
    }),
  });
  set("weekSelect", "2026-W38");
  get("saveBtn").click();
  await tick();
  get("weekNextBtn").click();
  finish();
  await tick();
  assert.equal(get("saveStatus").dataset.state, "dirty");
  get("undoBtn").click();
  assert.equal(get("saveStatus").dataset.state, "saved");
});

test("save cancellation leaves the plan dirty and a failed write reports the download fallback", async (t) => {
  const { window, get, set } = openPlanner(t);
  set("weekSelect", "2026-W38");
  window.showSaveFilePicker = async () => {
    throw new window.DOMException("Cancelled", "AbortError");
  };
  get("saveBtn").click();
  await tick();
  assert.equal(get("saveStatus").dataset.state, "dirty");
  let filename;
  window.URL.createObjectURL = () => "blob:plan";
  window.URL.revokeObjectURL = () => {};
  window.HTMLAnchorElement.prototype.click = function () {
    filename = this.download;
  };
  window.showSaveFilePicker = async () => {
    throw new Error("Write failed");
  };
  get("saveBtn").click();
  await tick();
  assert.equal(filename, "dienstplan.csv");
  assert.equal(get("saveStatus").dataset.state, "error");
});

test("recovery requires opt-in and restores a validated copy without a file handle", async (t) => {
  const { window, get, load } = openPlanner(t);
  await load("Team.csv", first);
  get("newEventBtn").click();
  get("weekday").value = "Freitag";
  get("eventTitle").value = "Teamrunde";
  get("eventTitle").dispatchEvent(new window.Event("input", { bubbles: true }));
  get("submitBtn").click();
  assert.equal(window.localStorage.length, 0);
  window.confirm = () => true;
  get("recoveryToggle").click();
  const storage = window.localStorage;
  const key = storage.key(0);
  assert.ok(key);
  const restored = openPlanner(t, (w) => {
    w.localStorage.setItem(key, storage.getItem(key));
    w.confirm = () => true;
  });
  assert.equal(restored.get("saveStatus").dataset.state, "dirty");
  assert.equal(restored.find(".event-item").textContent, "Teamrunde");
  assert.equal(restored.get("exportFilename").value, "Team");
  restored.get("recoveryToggle").click();
  assert.equal(restored.window.localStorage.length, 0);
  get("saveBtn").click();
  await tick();
  assert.equal(storage.length, 0);
});
