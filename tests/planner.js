const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { createContext, runInContext } = require("node:vm");

function loadPlanner() {
  const context = createContext({ window: {} });
  const html = readFileSync(join(__dirname, "..", "index.html"), "utf8");
  for (const [, file] of html.matchAll(/<script src="(js\/[^"]+)"/g)) {
    if (file === "js/app.js") continue;
    const path = join(__dirname, "..", file);
    runInContext(readFileSync(path, "utf8"), context, { filename: path });
  }
  return context.window.Dienstplan;
}

module.exports = loadPlanner;
