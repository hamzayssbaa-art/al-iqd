require(process.argv[2]);
const M = globalThis.NecklaceModel, py = JSON.parse(require("fs").readFileSync(process.argv[3], "utf8"));
let maxd = 0, maxrel = 0, n = 0, worst = "";
for (const k in py) {
  const [id, mode, s] = k.split("|"); const sc = M.SCENARIOS.find(x => x.id === id);
  const js = M.run(mode, +s, sc.kw);
  for (let i = 0; i < 3; i++) { const d = Math.abs(js[i] - py[k][i]); if (d > maxd) { maxd = d; worst = k + " " + i + " py=" + py[k][i] + " js=" + js[i]; } maxrel = Math.max(maxrel, d / Math.max(1e-12, Math.abs(py[k][i]))); n++; }
}
console.log("compared", n, "numbers; max abs diff", maxd, "max rel diff", maxrel, worst);
