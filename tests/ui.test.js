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

function openPlanner(t) {
  const root = join(__dirname, "..");
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => errors.push(error));
  const { window } = new JSDOM(readFileSync(join(root, "index.html"), "utf8"), {
    runScripts: "outside-only",
    virtualConsole,
  });
  const { document } = window;
  t.after(() => {
    window.close();
    assert.deepEqual(errors, []);
  });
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
  const { get, find, load } = openPlanner(t);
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
  await load("other.csv", second);
  assert.equal(get("legendContent").innerHTML, "");
  assert.equal(get("weekSelect").value, "");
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
    mode = [window.document.title, get("printStyles").media];
    window.dispatchEvent(new window.Event("afterprint"));
  };
  get("pdfBtn").click();
  assert.deepEqual(mode, ["Plan-03", "all"]);
  assert.equal(window.document.title, title);
  assert.equal(get("printStyles").media, "print");
  assert.equal(
    window.document.body.style.getPropertyValue("--print-scale"),
    "",
  );
});
