/* العقد / The Necklace — page logic. No libraries, no storage, no outside requests. */
"use strict";
(function () {
  const D = window.IQD_DATA, TT = window.IQD_T;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  const SCENE_LEVEL = ["city", "region", "algeria", "world", "region", "world", "city", "world"];
  const LEVELS = ["world", "region", "algeria", "city", "sector"];
  const reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  const st = { lang: "ar", scene: 0, level: "city", motion: !reduceQuery.matches, proposals: false, model: { status: "loading", done: 0, of: 40 },
    ctl: { surplus: 12, rep: 6, centre: false, vaults: false, region: false, crisis: true }, cache: {}, want: "" };
  const MODES = ["none", "own", "hub", "web", "hybrid"];
  const pct = (x) => x.toFixed(2) + "%";

  // ---------- hash state (no storage) ----------
  function readHash() {
    const h = new URLSearchParams(location.hash.replace(/^#/, ""));
    if (h.get("lang") === "en") st.lang = "en";
    const s = parseInt(h.get("s"), 10);
    if (s >= 1 && s <= 8) st.scene = s - 1;
    st.level = SCENE_LEVEL[st.scene];
  }
  function writeHash() {
    const v = "lang=" + st.lang + "&s=" + (st.scene + 1);
    if (location.hash.replace(/^#/, "") === v) return;
    try { history.replaceState(null, "", "#" + v); } catch (e) { /* some file:// pages refuse; the page still works */ }
  }
  const T = () => TT[st.lang];
  const nm = (o) => (st.lang === "ar" ? o.ar : o.en);

  // ---------- helpers ----------
  function el(tag, attrs, kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach((c) => c && e.appendChild(c));
    return e;
  }
  function s(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) {
      if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  }
  const srcIndex = Object.keys(D.SOURCES);
  function cite(ids) {
    const f = document.createDocumentFragment();
    ids.forEach((id) => {
      f.appendChild(document.createTextNode(" "));
      f.appendChild(el("a", { href: "#src-" + id, text: "[" + (srcIndex.indexOf(id) + 1) + "]" }));
    });
    return f;
  }

  // ---------- projection ----------
  function fitter(pts, W, H, pad, coslat) {
    let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
    pts.forEach(([la, lo]) => {
      const x = lo * coslat, y = -la;
      minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y);
    });
    const k = Math.min((W - 2 * pad) / Math.max(1e-6, maxx - minx), (H - 2 * pad) / Math.max(1e-6, maxy - miny));
    const ox = (W - (maxx - minx) * k) / 2, oy = (H - (maxy - miny) * k) / 2;
    return (la, lo) => [ox + (lo * coslat - minx) * k, oy + (-la - miny) * k];
  }
  function defs(svg) {
    const d = s("defs", {}, svg);
    const g = s("radialGradient", { id: "gBead", cx: "35%", cy: "30%", r: "70%" }, d);
    s("stop", { offset: "0%", "stop-color": "#fff6d6" }, g);
    s("stop", { offset: "45%", "stop-color": "#e8c36a" }, g);
    s("stop", { offset: "100%", "stop-color": "#8a6a22" }, g);
    const g2 = s("radialGradient", { id: "gSilver", cx: "35%", cy: "30%", r: "70%" }, d);
    s("stop", { offset: "0%", "stop-color": "#ffffff" }, g2);
    s("stop", { offset: "100%", "stop-color": "#7f8a96" }, g2);
    const g3 = s("linearGradient", { id: "gWater", x1: "0", y1: "0", x2: "0", y2: "1" }, d);
    s("stop", { offset: "0%", "stop-color": "#7ff0c2" }, g3);
    s("stop", { offset: "100%", "stop-color": "#1c8c63" }, g3);
    const f = s("filter", { id: "fGlow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, d);
    s("feGaussianBlur", { stdDeviation: "3", result: "b" }, f);
    const m = s("feMerge", {}, f); s("feMergeNode", { in: "b" }, m); s("feMergeNode", { in: "SourceGraphic" }, m);
  }
  function label(parent, x, y, text, cls, anchor) {
    s("text", { x: x, y: y, class: "m-label " + (cls || ""), "text-anchor": anchor || "middle", text: text }, parent);
  }
  function polyline(parent, pts, cls) {
    return s("polyline", { points: pts.map((p) => p.join(",")).join(" "), class: cls }, parent);
  }

  // ---------- map levels ----------
  function drawMap() {
    const svg = $("map"), wrap = $("mapwrap");
    const W = Math.max(280, wrap.clientWidth), H = Math.max(200, wrap.clientHeight);
    while (svg.lastChild && svg.lastChild.tagName !== "title") svg.removeChild(svg.lastChild);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    $("map-title").textContent = T().title + " — " + T().levels[st.level];
    defs(svg);
    const g = s("g", {}, svg);
    const badge = $("map-badge"); badge.hidden = true;
    const legend = $("legend"); legend.hidden = true; legend.innerHTML = "";
    ({ world: drawWorld, region: drawRegion, algeria: drawAlgeria, city: drawCity, sector: drawSector })[st.level](g, W, H);
    if (st.level === "world" || st.level === "region") { badge.hidden = false; badge.textContent = T().sample; }
  }

  function ringOrder() {
    const order = ["g1", "g2", "g3", "g4", "g5", "g7", "g6"];
    const out = [];
    order.forEach((gid) => {
      const gr = D.GROUPS.find((x) => x.id === gid);
      let b = gr.beads.map((x) => ({ g: gid, ar: x[0], en: x[1], la: x[2], lo: x[3] }));
      if (gid === "g7") { const by = (n) => b.find((x) => x.en === n);
        b = ["Sydney", "Buenos Aires", "São Paulo", "Lima", "Bogotá", "Mexico City", "Montréal"].map(by); }
      out.push(...b);
    });
    return out;
  }

  function drawWorld(g, W, H) {
    if (W < 560) return drawWorldRing(g, W, H);
    const beads = ringOrder();
    const P = fitter(beads.map((b) => [b.la, b.lo]).concat([[62, -125], [-40, 160]]), W, H, 16, 1);
    const pts = beads.map((b) => P(b.la, b.lo));
    // ring, with the Pacific link drawn as two halves so it never crosses the map
    const segs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = beads[i], b = beads[(i + 1) % beads.length], pa = pts[i], pb = pts[(i + 1) % pts.length];
      if (Math.abs(a.lo - b.lo) > 180) {
        const left = P(0, -125)[0] - 8, right = P(0, 160)[0] + 8, ym = (pa[1] + pb[1]) / 2;
        segs.push([pa, [a.lo > 0 ? right : left, ym]]); segs.push([[b.lo > 0 ? right : left, ym], pb]);
      } else segs.push([pa, pb]);
    }
    segs.forEach((sg) => { polyline(g, sg, "m-ring"); polyline(g, sg, "m-flow"); });
    beads.forEach((b, i) => {
      const [x, y] = pts[i];
      s("circle", { cx: x, cy: y, r: b.en === "Algiers" ? 5.5 : 3.6, class: "m-bead" + (b.en === "Algiers" ? " first" : "") }, g);
    });
    D.GROUPS.forEach((gr) => {
      let cx = 0, cy = 0; gr.beads.forEach((b) => { const p = P(b[2], b[3]); cx += p[0]; cy += p[1]; });
      cx /= 7; cy /= 7;
      if (W > 520) label(g, cx, cy - 12, nm(gr), "gold");
    });
    const a = P(36.75, 3.06); label(g, a[0], a[1] - 9, st.lang === "ar" ? "الجزائر" : "Algeria", "big");
  }

  // phones: the same 49 beads as a symbolic necklace, seven clusters of seven
  function drawWorldRing(g, W, H) {
    const order = ["g1", "g2", "g3", "g4", "g5", "g7", "g6"];
    const cx = W / 2, cy = H / 2 + 6, R = Math.min(W, H) * 0.33, r = Math.min(W, H) * 0.075;
    const pts = [], meta = [];
    order.forEach((gid, gi) => {
      const gr = D.GROUPS.find((x) => x.id === gid);
      const a = -Math.PI / 2 + gi * 2 * Math.PI / 7, gx = cx + R * Math.cos(a), gy = cy + R * Math.sin(a);
      gr.beads.forEach((b, bi) => {
        const t = a + Math.PI + (bi - 3) * 0.55;            // beads on an arc that follows the ring
        pts.push([gx + r * Math.cos(t + Math.PI), gy + r * Math.sin(t + Math.PI)]);
        meta.push({ first: gid === "g1" && bi === 0 });
      });
      // group number, matching the numbered list of groups in scene 4
      const rr = R + r + 12, lx = cx + rr * Math.cos(a), ly = cy + rr * Math.sin(a) + 5;
      label(g, lx, ly, gid.slice(1), "gold big");
    });
    const ring = pts.concat([pts[0]]);
    polyline(g, ring, "m-ring"); polyline(g, ring, "m-flow");
    pts.forEach((p, i) => s("circle", { cx: p[0], cy: p[1], r: meta[i].first ? 5.5 : 3.6, class: "m-bead" + (meta[i].first ? " first" : "") }, g));
  }

  function drawRegion(g, W, H) {
    // seven beads drawn on a circle (symbolic, not geographic)
    const gr = D.GROUPS[0];
    const beads = gr.beads.map((x) => ({ ar: x[0], en: x[1] }));
    const cx = W / 2, cy = H / 2 + 4, R = Math.min(W * 0.36, H * 0.36);
    const pts = beads.map((b, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 7; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
    polyline(g, pts.concat([pts[0]]), "m-ring");
    pts.forEach((p) => { polyline(g, [p, [cx, cy]], "m-ring"); polyline(g, [p, [cx, cy]], "m-flow"); });
    // links to the neighbouring regions around the ring
    const nb = [D.GROUPS[5], D.GROUPS[1]];
    const ends = [[8, 14], [W - 8, H - 8]];
    nb.forEach((n, i) => {
      const from = i === 0 ? pts[5] : pts[3];
      polyline(g, [from, ends[i]], "m-ring"); polyline(g, [from, ends[i]], "m-flow");
      label(g, ends[i][0], i === 0 ? ends[i][1] + 12 : ends[i][1] - 6, nm(n), "gold", i === 0 ? "start" : "end");
    });
    const v = 11;
    s("rect", { x: cx - v, y: cy - v, width: 2 * v, height: 2 * v, transform: "rotate(45 " + cx + " " + cy + ")", class: "m-vault m-glow", filter: "url(#fGlow)" }, g);
    label(g, cx, cy + 30, T().vault, "big");
    beads.forEach((b, i) => {
      const [x, y] = pts[i];
      s("circle", { cx: x, cy: y, r: i === 0 ? 9 : 7, class: "m-bead" + (i === 0 ? " first" : "") }, g);
      const dy = y < cy - 4 ? -13 : 22;
      label(g, x, y + dy, nm(b), i === 0 ? "big" : "");
    });
  }

  function drawAlgeria(g, W, H) {
    const pts = Object.values(D.DZ);
    const P = fitter(pts.map((p) => [p[0], p[1]]), W, H, 26, 0.86);
    const xy = (k) => P(D.DZ[k][0], D.DZ[k][1]);
    if (st.proposals) D.PROPOSALS.forEach((pr) => polyline(g, pr.path.map(xy), "m-line proposal"));
    D.LINES.forEach((ln) => {
      const pl = polyline(g, ln.path.map(xy), "m-line " + ln.status);
      s("title", { text: nm(ln) }, pl);
      if (ln.status === "existing") polyline(g, ln.path.map(xy), "m-flow");
    });
    const big = ["algiers", "oran", "bechar", "tindouf", "gara", "laghouat", "tam", "ghardaia", "insalah"];
    const mid = W > 520 ? ["annaba", "tlemcen", "djelfa", "meniaa", "ainsefra"] : [];
    // label placement per place: [dx, dy, anchor] (the map is drawn left-to-right in both languages)
    const POS = { tindouf: [0, -9, "middle"], gara: [0, 18, "middle"], oran: [0, -9, "middle"], algiers: [0, -9, "middle"],
      tlemcen: [-7, 4, "end"], annaba: [-6, -8, "end"], constantine: [0, 17, "middle"], ainsefra: [-7, 4, "end"] };
    Object.keys(D.DZ).forEach((k) => {
      const [x, y] = xy(k), p = D.DZ[k];
      s("circle", { cx: x, cy: y, r: big.indexOf(k) >= 0 ? 4.6 : 2.8, class: "m-bead" + (k === "algiers" ? " first" : "") }, g);
      if (big.indexOf(k) >= 0 || mid.indexOf(k) >= 0) {
        const o = POS[k] || [7, 4, "start"];
        label(g, x + o[0], y + o[1], k === "algiers" ? (st.lang === "ar" ? "الجزائر" : "Algiers") : (st.lang === "ar" ? p[2] : p[3]), big.indexOf(k) >= 0 ? "big" : "", o[2]);
      }
    });
    drawLegend();
  }
  function drawLegend() {
    const L = $("legend"); L.hidden = false; L.innerHTML = "";
    L.appendChild(el("strong", { text: T().legendTitle + ":" }));
    ["existing", "building", "planned", "unclear"].concat(st.proposals ? ["proposal"] : []).forEach((k) => {
      const sv = document.createElementNS(NS, "svg"); sv.setAttribute("width", "34"); sv.setAttribute("height", "10");
      sv.setAttribute("aria-hidden", "true");
      s("line", { x1: 2, y1: 5, x2: 32, y2: 5, class: "m-line " + k }, sv);
      L.appendChild(el("span", {}, [sv, document.createTextNode(" " + T().st[k] + (k === "proposal" ? ": " + D.PROPOSALS.map(nm).join(st.lang === "ar" ? "، " : ", ") : ""))]));
    });
  }

  function tanksRow(g, W, H, x0, y0, w, h, n, label1) {
    const gap = Math.min(10, w * 0.15), tw = (w - gap * (n - 1)) / n;
    const out = [];
    for (let i = 0; i < n; i++) {
      const pos = st.lang === "ar" ? n - 1 - i : i;
      const x = x0 + pos * (tw + gap);
      s("rect", { x: x, y: y0, width: tw, height: h, rx: 5, class: "m-tank" }, g);
      const f = s("rect", { x: x + 2, y: y0 + h * 0.18, width: tw - 4, height: h * 0.82 - 2, rx: 3, class: "m-water m-fill f" + i,
        style: "transform-box:fill-box;transform-origin:50% 100%" }, g);
      s("line", { x1: x, y1: y0 + h * 0.18, x2: x + tw, y2: y0 + h * 0.18, class: "m-cap" }, g);
      label(g, x + tw / 2, y0 + h + 16, (i + 1) + "", "gold");
      label(g, x + tw / 2, y0 + h + 31, nm(D.SECTORS[i]), tw < 48 ? "" : "big");
      out.push([x, tw, f]);
    }
    return out;
  }
  function drawCity(g, W, H) {
    const cx = W / 2, by = Math.min(38, H * 0.15);
    s("circle", { cx: cx, cy: by, r: 16, class: "m-bead first m-glow", filter: "url(#fGlow)" }, g);
    label(g, st.lang === "ar" ? cx - 24 : cx + 24, by + 5, st.lang === "ar" ? "خرزة: مدينة" : "Bead: a city", "big", st.lang === "ar" ? "end" : "start");
    const x0 = 12, w = W - 24, y0 = by + 40, h = Math.max(60, H - y0 - 62);
    const tanks = tanksRow(g, W, H, x0, y0, w, h, 7);
    // income enters at the first tank, overflow leaves after the last
    const first = tanks[0], last = tanks[6];
    polyline(g, [[cx, by + 16], [first[0] + first[1] / 2, y0 - 4]], "m-flow");
    polyline(g, [[cx, by + 16], [first[0] + first[1] / 2, y0 - 4]], "m-ring");
    const rtl = st.lang === "ar";
    label(g, rtl ? x0 + w - 2 : x0 + 2, y0 + h * 0.18 - 6, T().sixMonths, "gold", rtl ? "end" : "start");
    const ox = last[0] + last[1] / 2, edge = rtl ? 4 : W - 4;
    polyline(g, [[ox, y0], [ox, by + 8], [edge, by + 8]], "m-flow");
    const ov = rtl ? "← " + T().overflow : T().overflow + " →";
    if (W > 420) label(g, edge + (rtl ? 2 : -2), by - 2, ov, "", rtl ? "start" : "end");
    else label(g, edge, by + 24, T().overflow, "", rtl ? "start" : "end");
  }
  function drawSector(g, W, H) {
    const tw = Math.min(170, W * 0.42), th = H - 70, x = (W - tw) / 2, y = 36;
    s("rect", { x: x, y: y, width: tw, height: th, rx: 10, class: "m-tank" }, g);
    s("rect", { x: x + 3, y: y + th * 0.2, width: tw - 6, height: th * 0.8 - 3, rx: 7, class: "m-water m-fill f9",
      style: "transform-box:fill-box;transform-origin:50% 100%" }, g);
    s("line", { x1: x - 14, y1: y + th * 0.2, x2: x + tw + 14, y2: y + th * 0.2, class: "m-cap" }, g);
    label(g, x - 18, y + th * 0.2 + 4, T().sixMonths, "gold", "end");
    polyline(g, [[x + tw, y + th * 0.2], [x + tw + 26, y + th * 0.2], [x + tw + 26, y + th * 0.75]], "m-flow");
    label(g, x + tw + 30, y + th * 0.75 + 16, T().overflow, "", "middle");
    label(g, W / 2, y + th + 22, "1 · " + nm(D.SECTORS[0]), "big");
  }

  // ---------- panel ----------
  function modelBox() {
    const box = el("div", { class: "modelbox" });
    box.appendChild(el("h3", { text: T().modelBox }));
    const m = st.model;
    let txt = T().modelPending;
    if (m.status === "loading") txt = T().computing.replace("{d}", m.done || 0).replace("{n}", m.of || 40);
    else if (m.status === "ready") txt = T().modelReady;
    else if (m.status === "error") txt = T().modelError + m.message;
    box.appendChild(el("p", { text: txt }));
    return box;
  }
  const kwOf = (c) => ({ over: 1 + c.surplus / 100, rep: c.rep, world: c.crisis, hubfail: c.centre, vaults_down: c.vaults, loot_once: c.region });
  const keyOf = (c) => [c.surplus, c.rep, +c.centre, +c.vaults, +c.region, +c.crisis].join("-");
  const R = () => st.cache[keyOf(st.ctl)] || null;
  function miniTable(lead, rows) {
    const f = el("div", { class: "modelbox" });
    f.appendChild(el("p", { text: lead }));
    f.appendChild(el("div", { class: "bars" }, rows.map(([name, v, max]) => {
      const tr = el("div", { class: "track", role: "img", "aria-label": name + ": " + v.toFixed(3) + "%" });
      tr.appendChild(el("div", { class: "take", style: "width:" + Math.max(0.5, v / max * 100) + "%" }));
      return el("div", { class: "bar wide" }, [el("span", { text: name }), el("div", { class: "barval" }, [tr, el("b", { text: v.toFixed(3) + "%" })])]);
    })));
    return f;
  }
  const SYS = (k) => T().systems5[k];
  function controls(P) {
    const c = st.ctl, box = el("div", { class: "controls" });
    const val = el("output", { class: "big", text: c.surplus + "%" });
    const sl = el("input", { type: "range", min: "0", max: "12", step: "1", value: String(c.surplus), id: "ctl-surplus", "aria-describedby": "ctl-surplus-hint" });
    sl.addEventListener("input", () => { val.textContent = sl.value + "%"; });
    sl.addEventListener("change", () => { c.surplus = +sl.value; requestModel(); renderPanel(); });
    box.appendChild(el("div", { class: "ctl first" }, [el("label", { for: "ctl-surplus", class: "ctl-h" }, [document.createTextNode(T().ctlSurplus + " "), val]),
      sl, el("p", { class: "mapnote", id: "ctl-surplus-hint", text: T().ctlSurplusHint + " (0% – 12%)" })]));
    const seg = el("div", { class: "row", role: "group", "aria-label": T().ctlReserve });
    [3, 6].forEach((m) => seg.appendChild(el("button", { type: "button", class: "chip" + (c.rep === m ? " on" : ""), "aria-pressed": String(c.rep === m),
      text: m + " " + T().months, onclick: () => { c.rep = m; requestModel(); renderPanel(); } })));
    box.appendChild(el("div", { class: "ctl" }, [el("div", { class: "ctl-h", text: T().ctlReserve }), seg]));
    const fl = el("div", { class: "checks" });
    [["centre", "fCentre"], ["vaults", "fVaults"], ["region", "fRegion"], ["crisis", "fCrisis"]].forEach(([k, t]) => {
      const id = "ctl-" + k, cb = el("input", { type: "checkbox", id: id });
      cb.checked = !!c[k];
      cb.addEventListener("change", () => { c[k] = cb.checked; requestModel(); renderPanel(); });
      fl.appendChild(el("label", { for: id, class: "check" }, [cb, document.createTextNode(" " + T()[t])]));
    });
    box.appendChild(el("div", { class: "ctl" }, [el("div", { class: "ctl-h", text: T().ctlFailures }), fl]));
    P.appendChild(box);
  }
  function resultsView(P) {
    const res = R();
    if (!res) { P.appendChild(modelBox()); return; }
    P.appendChild(el("h3", { class: "sub", text: T().unmetTitle }));
    const max = Math.max.apply(null, MODES.map((k) => res[k].unmet)) || 1;
    P.appendChild(el("div", { class: "bars" }, MODES.map((k) => {
      const v = res[k].unmet, tr = el("div", { class: "track", role: "img", "aria-label": SYS(k) + ": " + v.toFixed(3) + "%" });
      tr.appendChild(el("div", { class: "take", style: "width:" + Math.max(0.5, v / max * 100) + "%" }));
      return el("div", { class: "bar wide" }, [el("span", { text: SYS(k) }), el("div", { class: "barval" }, [tr, el("b", { text: v.toFixed(3) + "%" })])]);
    })));
    P.appendChild(el("p", { class: "mapnote", text: T().unmetNote }));
    if (st.ctl.surplus === 0) P.appendChild(el("p", { class: "warn", text: T().noSurplusNote }));
    const pairs = [["hub", "web"], ["web", "hybrid"], ["hub", "hybrid"], ["own", "web"]];
    P.appendChild(el("h3", { class: "sub", text: T().pairsTitle }));
    P.appendChild(el("ul", {}, pairs.map(([a, b]) => {
      const d = res[a].unmet - res[b].unmet, ad = Math.abs(d);
      const txt = ad <= 0.02 ? SYS(a) + " / " + SYS(b) + ": " + T().noDiff + " (" + ad.toFixed(3) + " " + T().pts + ")"
        : SYS(d < 0 ? a : b) + " " + T().lowerBy + " " + ad.toFixed(3) + " " + T().pts + " (" + SYS(a) + " / " + SYS(b) + ")";
      return el("li", { text: txt });
    })));
    P.appendChild(el("p", { class: "mapnote", text: T().noWinnerNote }));
    P.appendChild(el("p", { class: "mapnote", text: T().droughtNote }));
    const worst = Math.max.apply(null, MODES.map((k) => res[k].maxRelErr)), ok = MODES.every((k) => res[k].booksOk);
    const w = res.web;
    P.appendChild(el("div", { class: "modelbox" }, [el("h3", { text: T().booksTitle }), el("p", { text: T().booksLine }),
      el("p", { class: ok ? "" : "warn", text: (ok ? T().booksOk : T().booksBad).replace("{e}", worst.toExponential(1)) }),
      el("p", { class: "mapnote", text: T().booksFor }),
      el("table", { class: "tbl num" }, [el("thead", {}, [el("tr", {}, T().booksRow.map((h) => el("th", { text: h })))]),
        el("tbody", {}, [el("tr", {}, [w.made, w.used, w.stored, w.transit, w.looted, w.spilled].map((x) => el("td", { text: x.toFixed(1) })))])])]));
  }
  function realBox() {
    const R0 = D.REAL, t = T(), mo = (R0.wheatEnd / (R0.wheatUse / 12)).toFixed(1);
    const card = (h, l, v, ids, extra) => {
      const p = el("p", {}, [el("strong", { text: h + ": " }), document.createTextNode(l + ": " + v)]);
      p.appendChild(cite(ids));
      return el("div", { class: "realrow" }, [p].concat(extra || []));
    };
    const gauge = (v, max, cls, label) => {
      const tr = el("div", { class: "track", role: "img", "aria-label": label });
      tr.appendChild(el("div", { class: cls, style: "width:" + Math.min(100, v / max * 100) + "%" }));
      return tr;
    };
    const flow = el("div", { class: "flow", role: "img", "aria-label": t.desalL }, [el("span", { class: "flowline" }), el("span", { class: "flowtxt", text: "→ " + R0.desalFlow + (st.lang === "ar" ? " مليون م³/يوم" : " million m³/day") })]);
    return el("div", { class: "realbox" }, [
      el("h3", { text: t.realTitle }),
      el("p", { class: "mapnote", text: t.realNational }),
      card(t.wheatH, t.wheatL, t.wheatV.replace("{m}", mo), ["s_wheat"], [gauge(+mo, R0.wheatTarget, "take", mo + " / " + R0.wheatTarget),
        el("p", { class: "mapnote", text: t.wheatT + ". " + t.wheatCalc })]),
      card(t.damsH, t.damsL, t.damsV, ["s_water_tsa"], [gauge(R0.damsPct, 100, "keep", R0.damsPct + "%")]),
      card(t.desalH, t.desalL, t.desalV, ["s_water_tsa", "s_desal_share"], [flow, el("p", { class: "mapnote", text: t.desalNote + " " + t.desalShareDate })]),
      el("p", { class: "mapnote", text: t.modelVsReal })
    ]);
  }
  function renderPanel() {
    const sc = T().scenes[st.scene], P = $("panel"); P.innerHTML = "";
    P.appendChild(el("h2", { text: (st.scene + 1) + ". " + sc.t }));
    sc.p.forEach((t) => P.appendChild(el("p", { text: t })));
    const n = st.scene;
    if (n === 0) {
      P.appendChild(el("p", { text: T().tanksOrder + ":" }));
      P.appendChild(el("ol", {}, D.SECTORS.map((x) => el("li", { text: nm(x) }))));
      const res = R();
      if (res) P.appendChild(miniTable(T().s1lead, [[T().s1model[0], res.none.unmet, res.none.unmet], [T().s1model[1], res.own.unmet, res.none.unmet]]));
      else P.appendChild(modelBox());
      P.appendChild(el("p", { class: "mapnote", text: T().s1honest }));
      P.appendChild(realBox());
    } else if (n === 1) {
      const res = R();
      if (res) P.appendChild(miniTable(T().s2lead, [[T().s2rows[0], res.own.unmet, res.own.unmet], [T().s2rows[1], res.web.unmet, res.own.unmet]]));
      else P.appendChild(modelBox());
      P.appendChild(el("p", { class: "mapnote", text: T().s2honest }));
    } else if (n === 2) {
      const row = el("div", { class: "row" });
      row.appendChild(el("button", { type: "button", class: "chip" + (st.proposals ? " on" : ""), "aria-pressed": String(st.proposals),
        text: st.proposals ? T().hideProposals : T().showProposals,
        onclick: () => { st.proposals = !st.proposals; renderAll(); } }));
      P.appendChild(row);
      const ul = el("ul", { class: "src" });
      D.LINES.forEach((ln) => {
        const li = el("li", {}, [el("strong", { text: T().st[ln.status] + ": " }), document.createTextNode(nm(ln))]);
        li.appendChild(cite(ln.src)); ul.appendChild(li);
      });
      D.PROPOSALS.forEach((pr) => ul.appendChild(el("li", {}, [document.createTextNode(nm(pr)), el("span", { class: "tag prop", text: T().proposal })])));
      P.appendChild(ul);
      P.appendChild(realBox());
    } else if (n === 3) {
      P.appendChild(el("ol", {}, D.GROUPS.map((gr) => el("li", {}, [el("strong", { text: nm(gr) + ": " }),
        document.createTextNode(gr.beads.map((b) => (st.lang === "ar" ? b[0] : b[1])).join(st.lang === "ar" ? "، " : ", "))]))));
      P.appendChild(el("span", { class: "tag", text: T().sample }));
    } else if (n === 4) {
      controls(P);
      resultsView(P);
    } else if (n === 5) {
      P.appendChild(el("div", { class: "cards" }, T().layers.map((l) => el("div", { class: "card " + l.c }, [el("h3", { text: l.h }), el("p", { text: l.p })]))));
    } else if (n === 6) {
      const tbl = el("table", { class: "tbl" });
      tbl.appendChild(el("thead", {}, [el("tr", {}, T().gamesHead.map((h) => el("th", { text: h })))]));
      tbl.appendChild(el("tbody", {}, T().games.map((r) => el("tr", {}, r.map((c, i) => {
        const td = el("td", { text: c }); if (i === 2 || i === 3) td.appendChild(el("span", { class: "tag", text: T().example })); return td;
      })))));
      P.appendChild(tbl);
    } else if (n === 7) {
      P.appendChild(el("div", { class: "stack" }, T().risks.map((r) => el("div", { class: "risk" }, [
        el("h3", { text: r[0] }),
        el("p", {}, [el("strong", { text: T().riskHead[1] + ": " }), document.createTextNode(r[1])]),
        el("p", { class: "lim" }, [el("strong", { text: T().riskHead[2] + ": " }), document.createTextNode(r[2])])
      ]))));
    }
  }

  function renderBlocks() {
    const R = $("rules"); R.innerHTML = "";
    R.appendChild(el("h2", { text: T().rulesTitle }));
    R.appendChild(el("ol", {}, T().rules.map((r) => el("li", { text: r }))));

    const N = $("nature"); N.innerHTML = "";
    N.appendChild(el("h2", { text: T().natureTitle }));
    N.appendChild(el("p", { class: "mapnote", text: T().natureNote }));
    // shares of the yearly renewal: allowed (gold), kept for future generations (green), the rest left in nature
    const shares = [[45, 25], [35, 30], [40, 30], [20, 80]];
    N.appendChild(el("div", { class: "bars" }, T().nature.map((row, i) => {
      const tr = el("div", { class: "track", role: "img", "aria-label": row[0] + ": " + row[1] + ", " + row[2] + ", " + row[3] });
      tr.appendChild(el("div", { class: "take", style: "width:" + shares[i][0] + "%" }));
      tr.appendChild(el("div", { class: "keep", style: "width:" + shares[i][1] + "%" }));
      if (shares[i][0] + shares[i][1] < 100) tr.appendChild(el("div", { class: "rest", style: "width:" + (100 - shares[i][0] - shares[i][1]) + "%" }));
      return el("div", { class: "bar" }, [el("span", { text: row[0] }), tr]);
    })));
    const lg = T().natureLegend;
    N.appendChild(el("div", { class: "keyrow" }, [
      el("span", {}, [el("i", { style: "background:var(--gold)" }), document.createTextNode(lg[1])]),
      el("span", {}, [el("i", { style: "background:var(--green)" }), document.createTextNode(lg[2])]),
      el("span", {}, [el("i", { style: "background:rgba(201,211,222,.35)" }), document.createTextNode(lg[0])])
    ]));

    const M = $("model"); M.innerHTML = "";
    M.appendChild(el("h2", { text: T().modelTitle }));
    M.appendChild(el("ul", {}, T().modelRules.map((r) => el("li", { text: r }))));
    M.appendChild(el("ol", {}, T().modelRulesPlain.map((r) => el("li", { text: r }))));
    M.appendChild(el("p", { class: "warn", text: T().v1Removed }));
    M.appendChild(el("h3", { text: T().assumptionsTitle }));
    M.appendChild(el("ul", {}, (T().assumptions || []).concat([T().leftOut]).map((r) => el("li", { text: r }))));
    M.appendChild(el("h3", { text: T().checkTitle }));
    T().checkText.forEach((t) => M.appendChild(el("p", { text: t })));
    M.appendChild(modelBox());

    const S = $("sources"); S.innerHTML = "";
    S.appendChild(el("h2", { text: T().sourcesTitle }));
    S.appendChild(el("p", { class: "mapnote", text: T().checked + " " + D.CHECKED }));
    S.appendChild(el("ol", { class: "src" }, srcIndex.map((id) => {
      const x = D.SOURCES[id];
      return el("li", { id: "src-" + id }, [document.createTextNode(x.pub + " (" + x.date + "): "),
        el("a", { href: x.url, rel: "noopener noreferrer", target: "_blank", lang: /[éèàç']/.test(x.title) ? "fr" : "en", text: x.title })]);
    })));
  }

  function renderChrome() {
    const t = T();
    document.documentElement.lang = st.lang;
    document.documentElement.dir = st.lang === "ar" ? "rtl" : "ltr";
    document.title = t.title + " · " + (st.lang === "ar" ? "The Necklace" : "العقد");
    $("t-title").textContent = t.title; $("t-subtitle").textContent = t.subtitle;
    $("t-disclaimer").textContent = t.disclaimer; $("t-mapnote").textContent = t.mapNote; $("t-footer").textContent = t.footer;
    $("btn-lang").textContent = t.langBtn;
    $("btn-lang").setAttribute("lang", st.lang === "ar" ? "en" : "ar");
    $("btn-motion").textContent = st.motion ? t.motionOn : t.motionOff;
    $("btn-motion").setAttribute("aria-pressed", String(!st.motion));
    document.body.classList.toggle("anim", st.motion && !reduceQuery.matches);
    const L = $("levels"); L.innerHTML = "";
    LEVELS.forEach((lv, i) => {
      if (i) L.appendChild(el("span", { "aria-hidden": "true", class: "mapnote", text: st.lang === "ar" ? "‹" : "›" }));
      L.appendChild(el("button", { type: "button", class: "chip" + (st.level === lv ? " on" : ""), "aria-pressed": String(st.level === lv), text: t.levels[lv],
        onclick: () => { st.level = lv; drawMap(); renderChrome(); } }));
    });
    const SC = $("scenes"); SC.innerHTML = "";
    t.scenes.forEach((x, i) => SC.appendChild(el("button", { type: "button", class: "chip" + (i === st.scene ? " on" : ""),
      "aria-current": i === st.scene ? "step" : "false", text: (i + 1) + " · " + x.t,
      onclick: () => goScene(i) })));
    $("btn-prev").textContent = t.prev; $("btn-next").textContent = t.next;
    $("btn-prev").disabled = st.scene === 0; $("btn-next").disabled = st.scene === 7;
    $("pager-n").textContent = t.sceneN + " " + (st.scene + 1) + " / 8";
  }
  function goScene(i) { st.scene = i; st.level = SCENE_LEVEL[i]; renderAll(); }
  function renderAll() { writeHash(); renderChrome(); renderPanel(); renderBlocks(); drawMap(); }

  // ---------- model worker ----------
  let worker = null;
  function startModel() {
    try { worker = new Worker("model-worker.js"); } catch (e) { st.model = { status: "error", message: String(e.message || e) }; return; }
    worker.onmessage = (ev) => {
      const d = ev.data;
      if (d.status === "loading") {
        if (d.key !== st.want) return;
        st.model = { status: "loading", done: d.done, of: d.of };
        document.querySelectorAll(".modelbox p:last-child").forEach((p) => { if (p.parentNode.querySelector("h3")) p.textContent = T().computing.replace("{d}", d.done).replace("{n}", d.of); });
        return;
      }
      if (d.status === "ready") { st.cache[d.key] = d.result; if (d.key !== st.want) return; st.model = { status: "ready" }; }
      else st.model = d;
      renderPanel(); renderBlocks();
    };
    worker.onerror = (ev) => { ev.preventDefault(); st.model = { status: "error", message: ev.message || "worker" }; renderPanel(); renderBlocks(); };
    requestModel();
  }
  function requestModel() {
    const key = keyOf(st.ctl); st.want = key;
    if (st.cache[key]) { st.model = { status: "ready" }; return; }
    st.model = { status: "loading", done: 0, of: 40 };
    if (worker) worker.postMessage({ cmd: "config", key: key, kw: kwOf(st.ctl) });
  }

  // ---------- events ----------
  $("btn-lang").addEventListener("click", () => { st.lang = st.lang === "ar" ? "en" : "ar"; renderAll(); });
  $("btn-motion").addEventListener("click", () => { st.motion = !st.motion; renderChrome(); });
  $("btn-prev").addEventListener("click", () => st.scene > 0 && goScene(st.scene - 1));
  $("btn-next").addEventListener("click", () => st.scene < 7 && goScene(st.scene + 1));
  if (reduceQuery.addEventListener) reduceQuery.addEventListener("change", () => { st.motion = !reduceQuery.matches; renderChrome(); });
  let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(drawMap, 120); });
  window.addEventListener("hashchange", () => { const l = st.lang, sc = st.scene; readHash(); if (l !== st.lang || sc !== st.scene) renderAll(); });

  readHash(); renderAll(); startModel();
})();
