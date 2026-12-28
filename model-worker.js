/* Runs the necklace model off the main thread with fixed seeds (0 to 39, as in the Python file). */
"use strict";
importScripts("model.js");
self.onmessage = function (ev) {
  const M = self.NecklaceModel, msg = ev.data || {};
  if (!M) { self.postMessage({ status: "pending" }); return; }
  try {
    if (msg.cmd === "all") {
      const results = M.all((done) => self.postMessage({ status: "loading", done: done, of: M.SEEDS }));
      self.postMessage({ status: "ready", seeds: M.SEEDS, results: results });
    }
  } catch (e) {
    self.postMessage({ status: "error", message: String(e && e.message || e) });
  }
};
