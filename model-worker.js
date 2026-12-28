/* Runs the necklace model off the main thread with a fixed seed. */
"use strict";
importScripts("model.js");
self.onmessage = function (ev) {
  const M = self.NecklaceModel;
  if (!M) { self.postMessage({ status: "pending" }); return; }
  try {
    const out = M.run(ev.data || {});
    self.postMessage({ status: "ready", result: out });
  } catch (e) {
    self.postMessage({ status: "error", message: String(e && e.message || e) });
  }
};
