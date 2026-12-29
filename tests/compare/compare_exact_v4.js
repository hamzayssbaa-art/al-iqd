/* Compare model.js run() with compare_exact_v4.py output (same generators): node compare_exact_v4.js model.js py.json */
const path = require("path"), fs = require("fs");
require(path.resolve(process.argv[2]));
const M = globalThis.NecklaceModel, py = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
let mx = 0, n = 0;
for (const k in py) {
  const [name, mode, s] = k.split("|"), kw = M.CASES.find((c) => c[0] === name)[1];
  mx = Math.max(mx, Math.abs(M.run(mode, +s, kw).unmet - py[k])); n++;
}
console.log("compared", n, "runs; largest difference", mx);
