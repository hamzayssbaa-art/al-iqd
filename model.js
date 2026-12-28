/* العقد / The Necklace — JavaScript port of necklace_model.py (Hamza's file, sha256 6e353b30…a3cc7).
   The logic follows the Python line for line. Only the random number generator differs:
   numpy's PCG64 + ziggurat normals are replaced by xoshiro128** + Box–Muller, with a fixed seed.
   The same generator, written in Python and fed into the unchanged Python run(), gives the same
   numbers as this file (see tests/compare). Averages over 40 seeds are then compared with numpy's. */
"use strict";
(function (root) {
  const G = 7, S = 7, N = 49, M = 360;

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
    function next() {
      const r = Math.imul(rotl(Math.imul(b, 5) >>> 0, 7), 9) >>> 0;
      const t = (b << 9) >>> 0;
      c = (c ^ a) >>> 0; d = (d ^ b) >>> 0; b = (b ^ c) >>> 0; a = (a ^ d) >>> 0;
      c = (c ^ t) >>> 0; d = rotl(d, 11);
      return r;
    }
    function rotl(v, k) { return ((v << k) | (v >>> (32 - k))) >>> 0; }
    function random() { const hi = next() >>> 5, lo = next() >>> 6; return (hi * 67108864 + lo) / 9007199254740992; }
    function integers(lo, hi) { if (hi === undefined) { hi = lo; lo = 0; } return lo + Math.floor(random() * (hi - lo)); }
    function normal(loc, scale) {
      const u1 = random(), u2 = random();
      return loc + scale * (Math.sqrt(-2 * Math.log(1 - u1)) * Math.cos(2 * Math.PI * u2));
    }
    return { random, integers, normal };
  }

  // ---- run(): same arguments and defaults as the Python ----
  function run(mode, seed, o) {
    o = o || {};
    const hubfail = !!o.hubfail, world = !!o.world, loot = !!o.loot;
    const rep = o.rep === undefined ? 6 : o.rep, over = o.over === undefined ? 1.12 : o.over;
    const r = makeRng(seed);
    const res = new Float64Array(N * S), pool = new Float64Array(G), shock = new Float64Array(N * S);
    let centre = 0, late = 0, unmet = 0, bad = 0, worst = 0;
    const out = new Float64Array(N * S), gap = new Float64Array(N * S), ex = new Float64Array(N * S);
    const grp = (i) => Math.floor(i / 7);                       // np.repeat(np.arange(G),7)
    const gsum = (arr, q) => { let s = 0; for (let i = q * 7; i < q * 7 + 7; i++) for (let j = 0; j < S; j++) s += arr[i * S + j]; return s; };
    const gscale = (arr, q, f) => { for (let i = q * 7; i < q * 7 + 7; i++) for (let j = 0; j < S; j++) arr[i * S + j] *= f; };
    const sum = (arr) => { let s = 0; for (let k = 0; k < arr.length; k++) s += arr[k]; return s; };
    for (let m = 0; m < M; m++) {
      for (let q = 0; q < G; q++) {                             // regional shock: a sector loses 60% in a whole group
        if (r.random() < 0.006) {
          const s = r.integers(S), v = r.integers(6, 13);
          for (let i = 0; i < N; i++) if (grp(i) === q) shock[i * S + s] = Math.max(shock[i * S + s], v);
        }
      }
      const L = new Uint8Array(N * S);                          // local shock
      for (let k = 0; k < N * S; k++) L[k] = r.random() < 0.006 ? 1 : 0;
      const lv = r.integers(3, 10);
      for (let k = 0; k < N * S; k++) if (L[k]) shock[k] = Math.max(shock[k], lv);
      for (let k = 0; k < N * S; k++) out[k] = over * r.normal(1, 0.08);
      if (world && 180 <= m && m < 204) for (let k = 0; k < N * S; k++) out[k] *= 0.7;   // two hard years for everyone
      for (let k = 0; k < N * S; k++) { if (shock[k] > 0) out[k] = out[k] * 0.4; shock[k] = Math.max(0, shock[k] - 1); }
      const down = hubfail && 120 <= m && m < 144;              // the centre is out for two years
      if (mode === "none") {
        for (let k = 0; k < N * S; k++) gap[k] = Math.max(0, 1 - out[k]);
      } else {
        for (let k = 0; k < N * S; k++) {
          const tot = out[k] - 1;
          res[k] += Math.max(tot, 0);
          const need = Math.max(-tot, 0);
          const u = Math.min(res[k], need);
          res[k] -= u; gap[k] = need - u;
          ex[k] = Math.max(res[k] - rep, 0); res[k] -= ex[k];  // only the overflow leaves
        }
        if (mode === "hub") {
          if (!down) {
            centre += sum(ex);
            const gs = sum(gap), give = Math.min(centre, gs);
            if (gs > 0) { const f = 1 - give / gs; for (let k = 0; k < N * S; k++) gap[k] *= f; }
            centre -= give;
          }
        }
        if (mode === "web") {
          for (let q = 0; q < G; q++) {
            pool[q] += gsum(ex, q);
            const n = gsum(gap, q), a = Math.min(pool[q], n);
            if (n > 0) gscale(gap, q, 1 - a / n);
            pool[q] -= a;
          }
          for (let q = 0; q < G; q++) {                         // neighbours on the ring, then the rest through the ring
            let n = gsum(gap, q);
            for (const d of [1, -1, 2, -2, 3, -3]) {
              if (n <= 1e-9) break;
              const k = (((q + d) % G) + G) % G, a = Math.min(pool[k] * 0.5, n);
              pool[k] -= a; gscale(gap, q, 1 - a / n); n -= a;
            }
          }
        }
      }
      for (let q = 0; q < G; q++) pool[q] = Math.min(pool[q], 3 * 49);
      centre = Math.min(centre, 3 * 49 * 7);                  // nobody hoards more than 3 months
      if (loot && m >= 170) { centre = 0; pool[0] = 0; }        // the lost vault
      const gs = sum(gap);
      if (m >= 170) late += gs;
      unmet += gs;
      for (let k = 0; k < N * S; k++) if (gap[k] > 0.05) bad++;
      for (let i = 0; i < N; i++) { let s = 0; for (let j = 0; j < S; j++) s += gap[i * S + j]; if (s > worst) worst = s; }
    }
    return [unmet / (N * S * M) * 100, bad / (N * S * M) * 100, late / (N * S * (M - 170)) * 100];
  }

  // ---- runMany(): the same run(), for many cases at once ----
  // The random draws in run() never depend on mode or options, so every case with the same seed
  // sees the same shocks and the same normal draws. runMany() draws them once per month and applies
  // the unchanged per-case steps to each case. tests/compare checks runMany() == run() exactly.
  function runMany(seed, cases) {
    const r = makeRng(seed);
    const shock = new Float64Array(N * S), z = new Float64Array(N * S), L = new Uint8Array(N * S);
    const st = cases.map((c) => {
      const o = c.kw || {};
      return { mode: c.mode, hubfail: !!o.hubfail, world: !!o.world, loot: !!o.loot,
        rep: o.rep === undefined ? 6 : o.rep, over: o.over === undefined ? 1.12 : o.over,
        res: new Float64Array(N * S), pool: new Float64Array(G), centre: 0, late: 0, unmet: 0, bad: 0 };
    });
    const out = new Float64Array(N * S), gap = new Float64Array(N * S), ex = new Float64Array(N * S);
    const isShock = new Uint8Array(N * S);
    for (let m = 0; m < M; m++) {
      for (let q = 0; q < G; q++) {
        if (r.random() < 0.006) {
          const s = r.integers(S), v = r.integers(6, 13);
          for (let i = q * 7; i < q * 7 + 7; i++) shock[i * S + s] = Math.max(shock[i * S + s], v);
        }
      }
      for (let k = 0; k < N * S; k++) L[k] = r.random() < 0.006 ? 1 : 0;
      const lv = r.integers(3, 10);
      for (let k = 0; k < N * S; k++) if (L[k]) shock[k] = Math.max(shock[k], lv);
      for (let k = 0; k < N * S; k++) z[k] = r.normal(1, 0.08);
      for (let k = 0; k < N * S; k++) { isShock[k] = shock[k] > 0 ? 1 : 0; shock[k] = Math.max(0, shock[k] - 1); }
      for (const c of st) {
        const crisis = c.world && 180 <= m && m < 204;
        for (let k = 0; k < N * S; k++) {
          let o = c.over * z[k];
          if (crisis) o *= 0.7;
          out[k] = isShock[k] ? o * 0.4 : o;
        }
        const down = c.hubfail && 120 <= m && m < 144;
        const res = c.res, pool = c.pool;
        if (c.mode === "none") {
          for (let k = 0; k < N * S; k++) gap[k] = Math.max(0, 1 - out[k]);
        } else {
          for (let k = 0; k < N * S; k++) {
            const tot = out[k] - 1;
            res[k] += Math.max(tot, 0);
            const need = Math.max(-tot, 0), u = Math.min(res[k], need);
            res[k] -= u; gap[k] = need - u;
            ex[k] = Math.max(res[k] - c.rep, 0); res[k] -= ex[k];
          }
          if (c.mode === "hub" && !down) {
            let es = 0, gs = 0;
            for (let k = 0; k < N * S; k++) { es += ex[k]; gs += gap[k]; }
            c.centre += es;
            const give = Math.min(c.centre, gs);
            if (gs > 0) { const f = 1 - give / gs; for (let k = 0; k < N * S; k++) gap[k] *= f; }
            c.centre -= give;
          }
          if (c.mode === "web") {
            for (let q = 0; q < G; q++) {
              let es = 0, n = 0;
              for (let k = q * 49; k < q * 49 + 49; k++) { es += ex[k]; n += gap[k]; }
              pool[q] += es;
              const a = Math.min(pool[q], n);
              if (n > 0) { const f = 1 - a / n; for (let k = q * 49; k < q * 49 + 49; k++) gap[k] *= f; }
              pool[q] -= a;
            }
            for (let q = 0; q < G; q++) {
              let n = 0;
              for (let k = q * 49; k < q * 49 + 49; k++) n += gap[k];
              for (const d of NEIGH) {
                if (n <= 1e-9) break;
                const kk = (((q + d) % G) + G) % G, a = Math.min(pool[kk] * 0.5, n);
                pool[kk] -= a;
                const f = 1 - a / n;
                for (let k = q * 49; k < q * 49 + 49; k++) gap[k] *= f;
                n -= a;
              }
            }
          }
        }
        for (let q = 0; q < G; q++) pool[q] = Math.min(pool[q], 3 * 49);
        c.centre = Math.min(c.centre, 3 * 49 * 7);
        if (c.loot && m >= 170) { c.centre = 0; pool[0] = 0; }
        let gs = 0, bad = 0;
        for (let k = 0; k < N * S; k++) { gs += gap[k]; if (gap[k] > 0.05) bad++; }
        if (m >= 170) c.late += gs;
        c.unmet += gs; c.bad += bad;
      }
    }
    return st.map((c) => [c.unmet / (N * S * M) * 100, c.bad / (N * S * M) * 100, c.late / (N * S * (M - 170)) * 100]);
  }
  const NEIGH = [1, -1, 2, -2, 3, -3];

  // the six cases printed by the Python file, plus "vault lost" on its own (same run(), loot only)
  const SCENARIOS = [
    { id: "normal", kw: {} },
    { id: "crisis", kw: { world: true } },
    { id: "vault", kw: { loot: true } },
    { id: "vaultcrisis", kw: { world: true, loot: true } },
    { id: "nosurplus", kw: { over: 1.0 } },
    { id: "rep3", kw: { rep: 3 } },
    { id: "vaultcrisis3", kw: { world: true, loot: true, rep: 3 } }
  ];
  const MODES = ["none", "own", "hub", "web"];
  const SEEDS = 40;

  // all cases, averaged over seeds 0..39 (as the Python file does); onSeed reports progress
  function all(onSeed) {
    const cases = [];
    SCENARIOS.forEach((sc) => MODES.forEach((mode) => cases.push({ id: sc.id, mode: mode, kw: sc.kw })));
    const acc = cases.map(() => [0, 0, 0]);
    for (let s = 0; s < SEEDS; s++) {
      const v = runMany(s, cases);
      v.forEach((x, i) => { acc[i][0] += x[0]; acc[i][1] += x[1]; acc[i][2] += x[2]; });
      if (onSeed) onSeed(s + 1);
    }
    const outp = {};
    cases.forEach((c, i) => { (outp[c.id] = outp[c.id] || {})[c.mode] = acc[i].map((x) => x / SEEDS); });
    return outp;
  }

  function scenario(id) {
    const sc = SCENARIOS.find((x) => x.id === id);
    const outp = {};
    MODES.forEach((mode) => {
      const acc = [0, 0, 0];
      for (let s = 0; s < SEEDS; s++) { const v = run(mode, s, sc.kw); acc[0] += v[0]; acc[1] += v[1]; acc[2] += v[2]; }
      outp[mode] = acc.map((x) => x / SEEDS);
    });
    return outp;
  }

  root.NecklaceModel = { run, runMany, all, scenario, SCENARIOS, MODES, SEEDS, makeRng, consts: { G, S, N, M } };
})(typeof self !== "undefined" ? self : globalThis);
