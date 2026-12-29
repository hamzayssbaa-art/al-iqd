/* العقد / The Necklace — JavaScript port of necklace_model.py v4 (Hamza's file).
   run() follows the Python line for line. Only the random number generators differ:
   numpy's PCG64 + ziggurat normals are replaced by xoshiro128** + Box–Muller, with fixed seeds 0..39,
   and numpy's permutation by a Fisher–Yates shuffle on a second stream (seed + 1,000,000), as in the Python.
   Averages over the 40 seeds are compared with necklace_results_v4.json (tests/compare). */
"use strict";
(function (root) {
  const G = 7, S = 7, N = 49, M = 360, SEEDS = 40, WARM = 24;
  const HUB_LOSS = 0.10, LOCAL_LOSS = 0.02, HOP_LOSS = 0.04;   // ASSUMED share lost: centre route, inside a group, per ring hop
  const HELD = 3;                                              // months of overflow a city can hold while its vault is down
  const MODES = ["none", "own", "hub", "web", "hybrid"];
  const NEIGH = [1, -1, 2, -2, 3, -3];
  const NS = N * S;

  // ---- fixed-seed generator: splitmix32 seeding + xoshiro128** ----
  function makeRng(seed) {
    let x = seed >>> 0;
    function sm() {
      x = (x + 0x9e3779b9) >>> 0;
      let z = x;
      z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
      z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
      return (z ^ (z >>> 16)) >>> 0;
    }
    let a = sm(), b = sm(), c = sm(), d = sm();
    function rotl(v, k) { return ((v << k) | (v >>> (32 - k))) >>> 0; }
    function next() {
      const r = Math.imul(rotl(Math.imul(b, 5) >>> 0, 7), 9) >>> 0;
      const t = (b << 9) >>> 0;
      c = (c ^ a) >>> 0; d = (d ^ b) >>> 0; b = (b ^ c) >>> 0; a = (a ^ d) >>> 0;
      c = (c ^ t) >>> 0; d = rotl(d, 11);
      return r;
    }
    function random() { const hi = next() >>> 5, lo = next() >>> 6; return (hi * 67108864 + lo) / 9007199254740992; }
    function integers(lo, hi) { if (hi === undefined) { hi = lo; lo = 0; } return lo + Math.floor(random() * (hi - lo)); }
    function normal(loc, scale) {
      const u1 = random(), u2 = random();
      return loc + scale * (Math.sqrt(-2 * Math.log(1 - u1)) * Math.cos(2 * Math.PI * u2));
    }
    function permutation(n) {                                  // Fisher–Yates
      const p = []; for (let i = 0; i < n; i++) p.push(i);
      for (let i = n - 1; i > 0; i--) { const j = integers(i + 1); const t = p[i]; p[i] = p[j]; p[j] = t; }
      return p;
    }
    return { random, integers, normal, permutation };
  }

  function opts(o) {
    o = o || {};
    return { csh: o.csh === undefined ? 0.5 : o.csh, over: o.over === undefined ? 1.12 : o.over, rep: o.rep === undefined ? 6 : o.rep,
      world: !!o.world, hubfail: !!o.hubfail, vaults_down: !!o.vaults_down, loot_once: !!o.loot_once,
      fail_at: o.fail_at === undefined ? 180 : o.fail_at, hub_loss: o.hub_loss === undefined ? HUB_LOSS : o.hub_loss };
  }

  function makeCase(mode, o) {
    const ring = mode === "web" || mode === "hybrid", hub = mode === "hub" || mode === "hybrid";
    const caps = mode === "hybrid" ? [3 * N * (1 - o.csh), 3 * N * G * o.csh] : [3 * N, 3 * N * G];   // equal total storage in every shared system
    return { mode, o, ring, hub, pcap: caps[0], ccap: caps[1],
      holdCap: HELD * Math.max(o.over - 1, 0.032),             // .032 = mean overflow from noise alone when there is no surplus
      res: new Float64Array(NS), held: new Float64Array(NS), pool: new Float64Array(G), centre: 0,
      made: 0, used: 0, transit: 0, looted: 0, spilled: 0, short: 0 };
  }
  const out = new Float64Array(NS), gap = new Float64Array(NS), ex = new Float64Array(NS), send = new Float64Array(NS);
  function gsum(arr, q) { let s = 0; for (let k = q * 49; k < q * 49 + 49; k++) s += arr[k]; return s; }
  function gscale(arr, q, f) { for (let k = q * 49; k < q * 49 + 49; k++) arr[k] *= f; }

  // the body of Python's monthly loop, after the random draws
  function step(c, m, z, isShock, order) {
    const o = c.o, res = c.res, pool = c.pool;
    let held = c.held;
    for (let k = 0; k < NS; k++) out[k] = Math.max(0, o.over * z[k]);
    if (o.world && 180 <= m && m < 204) for (let k = 0; k < NS; k++) out[k] *= 0.7;
    let ms = 0;
    for (let k = 0; k < NS; k++) { if (isShock[k]) out[k] = out[k] * 0.4; ms += out[k]; }
    c.made += ms;
    const window = o.fail_at <= m && m < o.fail_at + 24;
    const cup = !(o.hubfail && window);                       // is the centre up?
    const vup = [true, true, true, true, true, true, true];
    if (o.vaults_down && window) { vup[0] = false; vup[1] = false; vup[2] = false; }
    for (let k = 0; k < NS; k++) gap[k] = Math.max(0, 1 - out[k]);
    if (c.mode === "none") {
      let s = 0; for (let k = 0; k < NS; k++) s += Math.max(0, out[k] - 1); c.spilled += s;
    } else {
      for (let k = 0; k < NS; k++) res[k] += Math.max(0, out[k] - 1);
      for (const st of [res, held]) {                          // own reserve first, then what is waiting in the city
        for (let k = 0; k < NS; k++) { const u = Math.min(st[k], gap[k]); st[k] -= u; gap[k] = gap[k] - u; }
      }
      for (let k = 0; k < NS; k++) { ex[k] = Math.max(res[k] - o.rep, 0); res[k] -= ex[k]; }
      if (c.mode === "own") {
        let s = 0; for (let k = 0; k < NS; k++) s += ex[k]; c.spilled += s;
      } else {
        for (let k = 0; k < NS; k++) send[k] = held[k] + ex[k];
        held = c.held = new Float64Array(NS);
        for (let q = 0; q < G; q++) {
          const as = gsum(send, q), vu = c.ring && vup[q], hu = c.hub && cup;
          if (vu && hu) { pool[q] += as * (1 - o.csh); c.centre += as * o.csh; }
          else if (vu) pool[q] += as;
          else if (hu) c.centre += as;
          else for (let k = q * 49; k < q * 49 + 49; k++) held[k] += send[k];
        }
        let w = 0;
        for (let k = 0; k < NS; k++) { const x = Math.max(held[k] - c.holdCap, 0); held[k] -= x; w += x; }
        c.spilled += w;
        if (c.ring) {
          for (const q of order) {                             // own group's vault
            const n = gsum(gap, q);
            if (n > 1e-12 && vup[q]) {
              const a = Math.min(pool[q] * (1 - LOCAL_LOSS), n), t = a / (1 - LOCAL_LOSS);
              pool[q] -= t; c.transit += t - a; gscale(gap, q, 1 - a / n);
            }
          }
          for (const d of NEIGH) {                             // then neighbours; all groups take turns at each distance
            for (const q of order) {
              const n = gsum(gap, q), k = (((q + d) % G) + G) % G;
              if (n > 1e-12 && vup[k]) {
                const keep = 1 - HOP_LOSS * Math.abs(d), a = Math.min(pool[k] * 0.5 * keep, n), t = a / keep;
                pool[k] -= t; c.transit += t - a; gscale(gap, q, 1 - a / n);
              }
            }
          }
        }
        if (c.hub && cup) {
          let n = 0; for (let k = 0; k < NS; k++) n += gap[k];
          if (n > 1e-12) {
            const a = Math.min(c.centre * (1 - o.hub_loss), n), t = a / (1 - o.hub_loss);
            c.centre -= t; c.transit += t - a;
            const f = 1 - a / n; for (let k = 0; k < NS; k++) gap[k] *= f;
          }
        }
        w = 0;
        for (let q = 0; q < G; q++) { const x = Math.max(pool[q] - c.pcap, 0); pool[q] -= x; w += x; }
        c.spilled += w;
        const wc = Math.max(c.centre - c.ccap, 0); c.centre -= wc; c.spilled += wc;
      }
    }
    if (o.loot_once && m === 170) {
      let s = 0;
      for (let k = 0; k < 49; k++) { s += res[k] + held[k]; res[k] = 0; held[k] = 0; }
      c.looted += s + pool[0] + c.centre / 7;
      pool[0] = 0; c.centre *= 6 / 7;
    }
    let gs = 0; for (let k = 0; k < NS; k++) gs += gap[k];
    c.used += NS - gs;
    if (m >= WARM) c.short += gs;
  }

  // made = used + stored + lost in transit + looted + spilled
  function finish(c) {
    let stored = c.centre;
    for (let k = 0; k < NS; k++) stored += c.res[k] + c.held[k];
    for (let q = 0; q < G; q++) stored += c.pool[q];
    const err = c.made - (c.used + stored + c.transit + c.looted + c.spilled);
    let mn = c.centre;
    for (let k = 0; k < NS; k++) mn = Math.min(mn, c.res[k], c.held[k]);
    for (let q = 0; q < G; q++) mn = Math.min(mn, c.pool[q]);
    return { unmet: c.short / (NS * (M - WARM)) * 100, made: c.made, used: c.used, stored: stored, transit: c.transit,
      looted: c.looted, spilled: c.spilled, err: err, relErr: Math.abs(err) / c.made, booksOk: Math.abs(err) < 1e-6 * c.made && mn > -1e-6 };
  }

  // one month of random numbers, in the Python order; the shock array is shared by all cases of a seed
  function drawMonth(r, turn, shock, z, isShock) {
    for (let q = 0; q < G; q++) {                              // one sector fails across a whole group
      if (r.random() < 0.006) {
        const s = r.integers(S), v = r.integers(6, 13);
        for (let i = q * 7; i < q * 7 + 7; i++) shock[i * S + s] = Math.max(shock[i * S + s], v);
      }
    }
    const hit = new Uint8Array(NS);                            // local failures
    for (let k = 0; k < NS; k++) hit[k] = r.random() < 0.006 ? 1 : 0;
    const lv = r.integers(3, 10);
    for (let k = 0; k < NS; k++) if (hit[k]) shock[k] = Math.max(shock[k], lv);
    for (let k = 0; k < NS; k++) z[k] = r.normal(1, 0.08);
    for (let k = 0; k < NS; k++) { isShock[k] = shock[k] > 0 ? 1 : 0; shock[k] = Math.max(0, shock[k] - 1); }
    return turn.permutation(G);
  }

  // run(mode, seed, options): one run, same arguments and defaults as the Python run()
  function run(mode, seed, o) {
    const r = makeRng(seed), turn = makeRng(seed + 1000000);
    const shock = new Float64Array(NS), z = new Float64Array(NS), isShock = new Uint8Array(NS);
    const c = makeCase(mode, opts(o));
    for (let m = 0; m < M; m++) { const order = drawMonth(r, turn, shock, z, isShock); step(c, m, z, isShock, order); }
    return finish(c);
  }
  // runMany(seed, cases): the random draws never depend on mode or options, so all cases of one seed
  // share them: drawn once per month, applied to each case. tests/compare checks runMany == run exactly.
  function runMany(seed, cases) {
    const r = makeRng(seed), turn = makeRng(seed + 1000000);
    const shock = new Float64Array(NS), z = new Float64Array(NS), isShock = new Uint8Array(NS);
    const cs = cases.map((x) => makeCase(x.mode, opts(x.kw)));
    for (let m = 0; m < M; m++) { const order = drawMonth(r, turn, shock, z, isShock); for (const c of cs) step(c, m, z, isShock, order); }
    return cs.map(finish);
  }
  function average(cases, onSeed) {
    const acc = cases.map(() => ({ unmet: 0, made: 0, used: 0, stored: 0, transit: 0, looted: 0, spilled: 0, maxRelErr: 0, booksOk: true }));
    for (let s = 0; s < SEEDS; s++) {
      runMany(s, cases).forEach((v, i) => {
        const a = acc[i];
        ["unmet", "made", "used", "stored", "transit", "looted", "spilled"].forEach((k) => { a[k] += v[k] / SEEDS; });
        a.maxRelErr = Math.max(a.maxRelErr, v.relErr); a.booksOk = a.booksOk && v.booksOk;
      });
      if (onSeed) onSeed(s + 1);
    }
    return acc;
  }
  // the five systems for one setting, averaged over seeds 0..39
  function config(kw, onSeed) {
    const res = average(MODES.map((mode) => ({ mode, kw })), onSeed);
    const outp = {}; MODES.forEach((m, i) => { outp[m] = res[i]; });
    return outp;
  }
  // the cases printed by the Python file, by its own names
  const C = { world: true };
  const SCEN = [["normal", {}], ["world crisis", C], ["crisis + centre down", Object.assign({}, C, { hubfail: true })],
    ["crisis + 3 neighbouring vaults down", Object.assign({}, C, { vaults_down: true })],
    ["crisis + centre AND 3 vaults down", Object.assign({}, C, { hubfail: true, vaults_down: true })],
    ["one region loses everything once + crisis", Object.assign({}, C, { loot_once: true })],
    ["3-month reserves: crisis + centre down", Object.assign({}, C, { hubfail: true, rep: 3 })],
    ["3-month reserves: crisis + 3 vaults down", Object.assign({}, C, { vaults_down: true, rep: 3 })]];
  const SWEEP = [0, 2, 3, 4, 5, 6, 8, 10, 12].map((x) => ["crisis, surplus " + x + "%", Object.assign({}, C, { over: 1 + x / 100 })]);
  const LOSS = [2, 10, 25].map((x) => ["crisis, surplus 5%, centre loses " + x + "%", Object.assign({}, C, { over: 1.05, hub_loss: x / 100 })]);

  root.NecklaceModel = { run, runMany, average, config, makeRng, MODES, SEEDS, WARM, CASES: SCEN.concat(SWEEP, LOSS),
    consts: { G, S, N, M, HUB_LOSS, LOCAL_LOSS, HOP_LOSS, HELD } };
})(typeof self !== "undefined" ? self : globalThis);
