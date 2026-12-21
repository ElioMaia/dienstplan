const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { createContext, runInContext } = require("node:vm");

function loadPlanner() {
  class FileReader {
    readAsText(file) {
      this.result = file.text;
      this.onload();
    }
  }

  const context = createContext({ window: {}, FileReader });
  for (const module of ["config", "domain/time", "domain/break-rules", "domain/week", "csv", "state", "import"]) {
    const path = join(__dirname, "..", "js", `${module}.js`);
    runInContext(readFileSync(path, "utf8"), context, { filename: path });
  }
  const planner = context.window.Dienstplan;
  planner.Render = { renderTable() {} };
  planner.Export = { syncLegendPrintState() {} };
  return planner;
}

module.exports = loadPlanner;
