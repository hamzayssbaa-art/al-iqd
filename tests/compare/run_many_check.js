require(process.argv[2]);
const M = globalThis.NecklaceModel;
let t = Date.now(); const A = M.all(); const tAll = Date.now() - t;
// exactness: runMany vs run on a few seeds
let maxd = 0;
for (const s of [0, 7, 23]) for (const sc of M.SCENARIOS) for (const mode of M.MODES) {
  const a = M.run(mode, s, sc.kw), b = M.runMany(s, [{ mode, kw: sc.kw }])[0];
  for (let i = 0; i < 3; i++) maxd = Math.max(maxd, Math.abs(a[i] - b[i]));
}
console.log("all() ms", tAll, "max |run-runMany|", maxd);
console.log(JSON.stringify(A));
