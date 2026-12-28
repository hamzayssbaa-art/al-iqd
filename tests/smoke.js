/* Logic smoke test. Serve the repo root with: python3 -m http.server 8765, then: npm i jsdom@24 && node tests/smoke.js . */
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const dir = process.argv[2];
const errs = [];
const vc = new VirtualConsole();
vc.on("jsdomError", e => errs.push("jsdomError " + e.message));
vc.on("error", e => errs.push("console.error " + e));
vc.on("warn", e => errs.push("console.warn " + e));
async function run(hash, reduce) {
  const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  const dom = new JSDOM(html, { url: "http://localhost:8765/index.html" + hash, runScripts: "dangerously", resources: "usable", virtualConsole: vc, pretendToBeVisual: true,
    beforeParse(w) {
      w.matchMedia = q => ({ matches: reduce && /reduce/.test(q), addEventListener() {} });
      w.Worker = class { constructor(u){ this.u=u; } postMessage(){ setTimeout(()=>{ if(!global.__RES){ require(path.resolve(dir,"model.js")); global.__RES=globalThis.NecklaceModel.all(); } this.onmessage && this.onmessage({data:{status:"loading",done:3,of:40}}); this.onmessage && this.onmessage({data:{status:"ready",results:global.__RES}}); },5);} };
      Object.defineProperty(w.HTMLElement.prototype, "clientWidth", { get(){ return 380; } });
      Object.defineProperty(w.HTMLElement.prototype, "clientHeight", { get(){ return 330; } });
    } });
  // load local scripts
  await new Promise(r => dom.window.addEventListener("load", r));
  await new Promise(r => setTimeout(r, 8000));
  const d = dom.window.document, out = [];
  for (let i = 0; i < 8; i++) {
    d.querySelectorAll("#scenes button")[i].click();
    const svg = d.getElementById("map");
    out.push(`s${i+1} lvl=${d.querySelector("#levels .on").textContent} svgEls=${svg.querySelectorAll("*").length} panel=${d.getElementById("panel").textContent.length}`);
  }
  for (const b of d.querySelectorAll("#levels button")) { b.click(); out.push("level " + b.textContent + " " + d.getElementById("map").querySelectorAll("circle,polyline,rect").length); }
  d.querySelectorAll("#scenes button")[2].click();
  d.querySelector("#panel .row button").click();
  out.push("proposals lines=" + d.querySelectorAll("#map .proposal").length + " legend=" + d.getElementById("legend").textContent);
  d.querySelectorAll("#scenes button")[4].click();
  const sb=[...d.querySelectorAll("#panel .row button")]; out.push("scen buttons=" + sb.length + " disabled=" + sb.filter(b=>b.disabled).length);
  sb[4].click(); out.push("nosurplus: " + d.querySelector("#panel .tbl").textContent.slice(0,200) + " | " + d.querySelector("#panel .warn, #panel p:not(.mapnote)")?.textContent);
  d.querySelectorAll("#scenes button")[0].click(); out.push("s1: " + d.querySelector("#panel .modelbox").textContent);
  d.querySelectorAll("#scenes button")[1].click(); out.push("s2: " + d.querySelector("#panel .modelbox").textContent);
  out.push("dir=" + d.documentElement.dir + " anim=" + d.body.classList.contains("anim") + " model=" + d.querySelector(".modelbox p").textContent.slice(0,50));
  d.getElementById("btn-lang").click();
  out.push("after lang dir=" + d.documentElement.dir + " title=" + d.title + " hash=" + dom.window.location.hash);
  return out;
}
process.on("exit",()=>console.log("ERRS",errs.slice(0,5)));
(async () => {
  for (const [h, r] of [["#lang=ar&s=1", false], ["#lang=en&s=5", true]]) console.log(h, r, "\n " + (await run(h, r)).join("\n "));
  console.log("ERRORS:", errs.length ? errs : "none");
})();
