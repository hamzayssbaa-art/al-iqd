/* Averages over seeds 0..39 from model.js vs Hamza's necklace_results_v4.json.
   Tolerance per value: 0.05 percentage points or 10% of the Python value, whichever is larger.
   Run: node tests/compare/compare_v4.js model.js path/to/necklace_results_v4.json */
const path = require("path"), fs = require("fs");
require(path.resolve(process.argv[2]));
const M = globalThis.NecklaceModel, py = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const cases = [];
M.CASES.forEach(([name, kw]) => M.MODES.forEach((mode) => cases.push({ name, mode, kw })));
const t = Date.now(), avg = M.average(cases);
let n = 0, miss = [], maxAbs = 0, booksWorst = 0, booksOk = true;
const rows = [];
cases.forEach((c, i) => {
  const js = avg[i].unmet, p = py[c.name][c.mode], d = Math.abs(js - p), tol = Math.max(0.05, 0.10 * p);
  n++; maxAbs = Math.max(maxAbs, d); booksWorst = Math.max(booksWorst, avg[i].maxRelErr); booksOk = booksOk && avg[i].booksOk;
  rows.push({ name: c.name, mode: c.mode, python: p, js: +js.toFixed(4), diff: +d.toFixed(4), tol: +tol.toFixed(4), ok: d <= tol });
  if (d > tol) miss.push(rows[rows.length - 1]);
});
// runMany must equal run exactly
let rmax = 0;
for (const s of [0, 13]) for (const [name, kw] of M.CASES.slice(0, 8)) for (const mode of M.MODES) {
  const a = M.run(mode, s, kw).unmet, b = M.runMany(s, [{ mode, kw }])[0].unmet; rmax = Math.max(rmax, Math.abs(a - b));
}
console.log(JSON.stringify({ compared: n, misses: miss.length, maxAbsDiff: +maxAbs.toFixed(4), booksOk, booksWorstRelErr: booksWorst,
  runVsRunMany: rmax, ms: Date.now() - t, missList: miss, rows }, null, 1));
