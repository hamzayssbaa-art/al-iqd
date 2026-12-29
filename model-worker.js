/* Runs the necklace model (v4 port) off the main thread, with fixed seeds 0..39 as in the Python file. */
"use strict";
importScripts("model.js");
self.onmessage = function (ev) {
  const M = self.NecklaceModel, msg = ev.data || {};
  if (!M) { self.postMessage({ status: "pending" }); return; }
  try {
    if (msg.cmd === "config") {
      const result = M.config(msg.kw, (done) => self.postMessage({ status: "loading", key: msg.key, done: done, of: M.SEEDS }));
      self.postMessage({ status: "ready", key: msg.key, result: result });
    }
  } catch (e) {
    self.postMessage({ status: "error", key: msg.key, message: String(e && e.message || e) });
  }
};
