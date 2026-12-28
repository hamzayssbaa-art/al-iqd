# Port check: necklace_model.py vs model.js

Two checks, run on 2026-12-28.

1. **Same generator, exact match.** `compare_exact.py` takes the model's code (everything before its printing loop, unchanged) and swaps only `np.random.default_rng` for the xoshiro128** generator used in `model.js`. For seeds 0, 1 and 2, all 7 cases and all 4 systems (252 numbers), the largest difference from `model.js` was 1.8e-15.
   Run: `python3 compare_exact.py necklace_model.py 0,1,2 > py.json && node compare_exact.js ../../model.js py.json`

2. **numpy's own generator, averages over seeds 0–39.** Output of the original file (numpy 2.5.3) next to the page's numbers. Columns: need not met %, months with a shortfall %, need not met after month 170 %.

| case | system | numpy (Python file) | page (model.js) | largest difference |
|---|---|---|---|---|
| normal | none | (2.71, 7.03, 2.73) | (2.71, 7.03, 2.74) | 0.01 |
| normal | own | (0.23, 0.49, 0.12) | (0.24, 0.51, 0.12) | 0.02 |
| normal | hub | (0.11, 0.24, 0.0) | (0.12, 0.26, 0) | 0.02 |
| normal | web | (0.11, 0.24, 0.0) | (0.13, 0.26, 0) | 0.02 |
| world crisis | none | (4.1, 13.19, 5.37) | (4.11, 13.18, 5.37) | 0.01 |
| world crisis | own | (0.56, 1.53, 0.74) | (0.56, 1.51, 0.71) | 0.03 |
| world crisis | hub | (0.11, 0.24, 0.0) | (0.12, 0.26, 0) | 0.02 |
| world crisis | web | (0.11, 0.24, 0.0) | (0.13, 0.26, 0) | 0.02 |
| vault lost + world crisis | none | (4.1, 13.19, 5.37) | (4.11, 13.18, 5.37) | 0.01 |
| vault lost + world crisis | own | (0.56, 1.53, 0.74) | (0.56, 1.51, 0.71) | 0.03 |
| vault lost + world crisis | hub | (0.45, 1.3, 0.63) | (0.44, 1.28, 0.61) | 0.02 |
| vault lost + world crisis | web | (0.11, 0.24, 0.0) | (0.13, 0.26, 0) | 0.02 |
| no surplus | none | (5.61, 29.69, 5.63) | (5.62, 29.76, 5.64) | 0.07 |
| no surplus | own | (2.71, 8.01, 2.61) | (2.73, 8.06, 2.63) | 0.05 |
| no surplus | hub | (2.71, 8.01, 2.61) | (2.73, 8.06, 2.63) | 0.05 |
| no surplus | web | (2.71, 8.01, 2.61) | (2.73, 8.06, 2.63) | 0.05 |
| normal, 3-month reserves | none | (2.71, 7.03, 2.73) | (2.71, 7.03, 2.74) | 0.01 |
| normal, 3-month reserves | own | (0.75, 1.57, 0.71) | (0.76, 1.58, 0.71) | 0.01 |
| normal, 3-month reserves | hub | (0.07, 0.16, 0.0) | (0.08, 0.17, 0) | 0.01 |
| normal, 3-month reserves | web | (0.07, 0.16, 0.0) | (0.08, 0.17, 0) | 0.01 |
| vault lost+crisis, 3-month reserves | none | (4.1, 13.19, 5.37) | (4.11, 13.18, 5.37) | 0.01 |
| vault lost+crisis, 3-month reserves | own | (1.6, 4.98, 2.31) | (1.6, 4.97, 2.31) | 0.01 |
| vault lost+crisis, 3-month reserves | hub | (1.0, 3.75, 1.76) | (1.0, 3.74, 1.74) | 0.02 |
| vault lost+crisis, 3-month reserves | web | (0.29, 0.87, 0.4) | (0.28, 0.88, 0.39) | 0.01 |

Largest difference: 0.07 points. The differences come only from the two random generators.

`runMany()` in model.js draws each month's random numbers once and applies them to every case; `run_many_check.js` checks that it equals `run()` exactly (difference 0).
