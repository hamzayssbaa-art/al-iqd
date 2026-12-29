# العقد · The Necklace

نموذج فكري ثنائي اللغة لنظام مالي تدويري، تراه وتختبره في المتصفح.
A bilingual thought model of a circular financial system you can see and test in the browser.

**هذا ليس بنكاً ولا عملة ولا رمزاً رقمياً ولا استثماراً ولا فتوى دينية، ولا يعد بأي ربح أو عائد.**
**This is not a bank, currency, token, investment or religious ruling, and it promises no profit or return.**

- HTML, CSS and JavaScript only. No libraries, no server, no storage, no tracking, no outside requests.
- `data.js`: map beads, rail lines and their dated sources. `i18n.js`: all words (Arabic first). `app.js`: page logic.
- `model.js` + `model-worker.js`: a line-for-line port of `necklace_model.py` v4, run in a Web Worker with fixed seeds 0–39. Only the random generators differ from numpy; see `tests/compare/COMPARE.md` for how the port was checked.
- `i18n-v3.js`: words for the controls, the five systems and the real Algerian data.
- Every real-world fact on the page links to a dated source.
