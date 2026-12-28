# العقد · The Necklace

نموذج فكري ثنائي اللغة لنظام مالي تدويري، تراه وتختبره في المتصفح.
A bilingual thought model of a circular financial system you can see and test in the browser.

**هذا ليس بنكاً ولا عملة ولا رمزاً رقمياً ولا استثماراً ولا فتوى دينية، ولا يعد بأي ربح أو عائد.**
**This is not a bank, currency, token, investment or religious ruling, and it promises no profit or return.**

- HTML, CSS and JavaScript only. No libraries, no server, no storage, no tracking, no outside requests.
- `data.js`: map beads, rail lines and their dated sources. `i18n.js`: all words (Arabic first). `app.js`: page logic.
- `model.js` + `model-worker.js`: the necklace model runs in a Web Worker with a fixed seed. `model.js` is empty until `necklace_model.py` is ported line for line; the page shows no model numbers until then.
- Every real-world fact on the page links to a dated source.
