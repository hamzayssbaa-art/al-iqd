# Port check: necklace_model.py v4 vs model.js

Run on 2026-12-29.

1. **Same generators, exact match.** `compare_exact_v4.py` takes the model's code (everything before its case list, unchanged) and swaps only `np.random.default_rng` for the generators used in `model.js` (xoshiro128**, Box–Muller normals, Fisher–Yates permutation). For seeds 0 and 7, six cases and all five systems (60 runs), the largest difference from `model.js` was 1.8e-15. The Python run() also passed its own books assert in every run.
   Run: `python3 -I compare_exact_v4.py necklace_model.py 0,7 > py.json && node compare_exact_v4.js ../../model.js py.json`

2. **numpy's own generators, averages over seeds 0–39** against `necklace_results_v4.json` (written by the original file). Tolerance per value: 0.05 percentage points or 10% of the Python value, whichever is larger.
   Result: 100 values compared, 0 outside the tolerance, largest difference 0.0106 points. Books balanced in every JS run (largest relative gap 2.1e-15). `runMany()` equals `run()` exactly (difference 0).
   Run: `node compare_v4.js ../../model.js necklace_results_v4.json`

| case | system | Python (numpy) | page (model.js) | difference | limit | within |
|---|---|---|---|---|---|---|
| normal | none | 2.7358 | 2.7321 | 0.0037 | 0.2736 | yes |
| normal | own | 0.1611 | 0.1615 | 0.0004 | 0.05 | yes |
| normal | hub | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| normal | web | 0.0329 | 0.0362 | 0.0033 | 0.05 | yes |
| normal | hybrid | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| world crisis | none | 4.2278 | 4.2227 | 0.0051 | 0.4228 | yes |
| world crisis | own | 0.5089 | 0.4983 | 0.0106 | 0.0509 | yes |
| world crisis | hub | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| world crisis | web | 0.0329 | 0.0362 | 0.0033 | 0.05 | yes |
| world crisis | hybrid | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| crisis + centre down | none | 4.2278 | 4.2227 | 0.0051 | 0.4228 | yes |
| crisis + centre down | own | 0.5089 | 0.4983 | 0.0106 | 0.0509 | yes |
| crisis + centre down | hub | 0.2657 | 0.2671 | 0.0014 | 0.05 | yes |
| crisis + centre down | web | 0.0329 | 0.0362 | 0.0033 | 0.05 | yes |
| crisis + centre down | hybrid | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| crisis + 3 neighbouring vaults down | none | 4.2278 | 4.2227 | 0.0051 | 0.4228 | yes |
| crisis + 3 neighbouring vaults down | own | 0.5089 | 0.4983 | 0.0106 | 0.0509 | yes |
| crisis + 3 neighbouring vaults down | hub | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| crisis + 3 neighbouring vaults down | web | 0.0329 | 0.0362 | 0.0033 | 0.05 | yes |
| crisis + 3 neighbouring vaults down | hybrid | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| crisis + centre AND 3 vaults down | none | 4.2278 | 4.2227 | 0.0051 | 0.4228 | yes |
| crisis + centre AND 3 vaults down | own | 0.5089 | 0.4983 | 0.0106 | 0.0509 | yes |
| crisis + centre AND 3 vaults down | hub | 0.2657 | 0.2671 | 0.0014 | 0.05 | yes |
| crisis + centre AND 3 vaults down | web | 0.0329 | 0.0362 | 0.0033 | 0.05 | yes |
| crisis + centre AND 3 vaults down | hybrid | 0.0442 | 0.0476 | 0.0034 | 0.05 | yes |
| one region loses everything once + crisis | none | 4.2278 | 4.2227 | 0.0051 | 0.4228 | yes |
| one region loses everything once + crisis | own | 0.6858 | 0.6753 | 0.0105 | 0.0686 | yes |
| one region loses everything once + crisis | hub | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| one region loses everything once + crisis | web | 0.0329 | 0.0362 | 0.0033 | 0.05 | yes |
| one region loses everything once + crisis | hybrid | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| 3-month reserves: crisis + centre down | none | 4.2278 | 4.2227 | 0.0051 | 0.4228 | yes |
| 3-month reserves: crisis + centre down | own | 1.6195 | 1.616 | 0.0035 | 0.162 | yes |
| 3-month reserves: crisis + centre down | hub | 0.887 | 0.8877 | 0.0007 | 0.0887 | yes |
| 3-month reserves: crisis + centre down | web | 0.1201 | 0.1134 | 0.0067 | 0.05 | yes |
| 3-month reserves: crisis + centre down | hybrid | 0.4526 | 0.4527 | 0.0001 | 0.05 | yes |
| 3-month reserves: crisis + 3 vaults down | none | 4.2278 | 4.2227 | 0.0051 | 0.4228 | yes |
| 3-month reserves: crisis + 3 vaults down | own | 1.6195 | 1.616 | 0.0035 | 0.162 | yes |
| 3-month reserves: crisis + 3 vaults down | hub | 0.19 | 0.1831 | 0.0069 | 0.05 | yes |
| 3-month reserves: crisis + 3 vaults down | web | 0.398 | 0.399 | 0.001 | 0.05 | yes |
| 3-month reserves: crisis + 3 vaults down | hybrid | 0.2417 | 0.2417 | 0 | 0.05 | yes |
| crisis, surplus 0% | none | 7.5035 | 7.5026 | 0.0009 | 0.7504 | yes |
| crisis, surplus 0% | own | 4.7478 | 4.7484 | 0.0006 | 0.4748 | yes |
| crisis, surplus 0% | hub | 4.7478 | 4.7484 | 0.0006 | 0.4748 | yes |
| crisis, surplus 0% | web | 4.7478 | 4.7484 | 0.0006 | 0.4748 | yes |
| crisis, surplus 0% | hybrid | 4.7478 | 4.7484 | 0.0006 | 0.4748 | yes |
| crisis, surplus 2% | none | 6.6295 | 6.6271 | 0.0024 | 0.663 | yes |
| crisis, surplus 2% | own | 3.1991 | 3.1986 | 0.0005 | 0.3199 | yes |
| crisis, surplus 2% | hub | 3.1981 | 3.198 | 0.0001 | 0.3198 | yes |
| crisis, surplus 2% | web | 3.1981 | 3.198 | 0.0001 | 0.3198 | yes |
| crisis, surplus 2% | hybrid | 3.1981 | 3.198 | 0.0001 | 0.3198 | yes |
| crisis, surplus 3% | none | 6.2543 | 6.2513 | 0.003 | 0.6254 | yes |
| crisis, surplus 3% | own | 2.51 | 2.5084 | 0.0016 | 0.251 | yes |
| crisis, surplus 3% | hub | 2.4809 | 2.4799 | 0.001 | 0.2481 | yes |
| crisis, surplus 3% | web | 2.479 | 2.478 | 0.001 | 0.2479 | yes |
| crisis, surplus 3% | hybrid | 2.4799 | 2.4789 | 0.001 | 0.248 | yes |
| crisis, surplus 4% | none | 5.9169 | 5.9136 | 0.0033 | 0.5917 | yes |
| crisis, surplus 4% | own | 1.9606 | 1.9556 | 0.005 | 0.1961 | yes |
| crisis, surplus 4% | hub | 1.7609 | 1.7605 | 0.0004 | 0.1761 | yes |
| crisis, surplus 4% | web | 1.7486 | 1.7484 | 0.0002 | 0.1749 | yes |
| crisis, surplus 4% | hybrid | 1.755 | 1.7548 | 0.0002 | 0.1755 | yes |
| crisis, surplus 5% | none | 5.6146 | 5.6109 | 0.0037 | 0.5615 | yes |
| crisis, surplus 5% | own | 1.5634 | 1.557 | 0.0064 | 0.1563 | yes |
| crisis, surplus 5% | hub | 1.0926 | 1.085 | 0.0076 | 0.1093 | yes |
| crisis, surplus 5% | web | 1.0617 | 1.0542 | 0.0075 | 0.1062 | yes |
| crisis, surplus 5% | hybrid | 1.0779 | 1.0703 | 0.0076 | 0.1078 | yes |
| crisis, surplus 6% | none | 5.3444 | 5.3403 | 0.0041 | 0.5344 | yes |
| crisis, surplus 6% | own | 1.2731 | 1.2653 | 0.0078 | 0.1273 | yes |
| crisis, surplus 6% | hub | 0.4885 | 0.4792 | 0.0093 | 0.05 | yes |
| crisis, surplus 6% | web | 0.4324 | 0.4259 | 0.0065 | 0.05 | yes |
| crisis, surplus 6% | hybrid | 0.4608 | 0.4521 | 0.0087 | 0.05 | yes |
| crisis, surplus 8% | none | 4.8875 | 4.8831 | 0.0044 | 0.4888 | yes |
| crisis, surplus 8% | own | 0.891 | 0.8821 | 0.0089 | 0.0891 | yes |
| crisis, surplus 8% | hub | 0.0995 | 0.0987 | 0.0008 | 0.05 | yes |
| crisis, surplus 8% | web | 0.0996 | 0.0988 | 0.0008 | 0.05 | yes |
| crisis, surplus 8% | hybrid | 0.0995 | 0.0987 | 0.0008 | 0.05 | yes |
| crisis, surplus 10% | none | 4.5225 | 4.5178 | 0.0047 | 0.4523 | yes |
| crisis, surplus 10% | own | 0.6608 | 0.6503 | 0.0105 | 0.0661 | yes |
| crisis, surplus 10% | hub | 0.0577 | 0.0609 | 0.0032 | 0.05 | yes |
| crisis, surplus 10% | web | 0.0579 | 0.061 | 0.0031 | 0.05 | yes |
| crisis, surplus 10% | hybrid | 0.0578 | 0.0609 | 0.0031 | 0.05 | yes |
| crisis, surplus 12% | none | 4.2278 | 4.2227 | 0.0051 | 0.4228 | yes |
| crisis, surplus 12% | own | 0.5089 | 0.4983 | 0.0106 | 0.0509 | yes |
| crisis, surplus 12% | hub | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| crisis, surplus 12% | web | 0.0329 | 0.0362 | 0.0033 | 0.05 | yes |
| crisis, surplus 12% | hybrid | 0.0327 | 0.0361 | 0.0034 | 0.05 | yes |
| crisis, surplus 5%, centre loses 2% | none | 5.6146 | 5.6109 | 0.0037 | 0.5615 | yes |
| crisis, surplus 5%, centre loses 2% | own | 1.5634 | 1.557 | 0.0064 | 0.1563 | yes |
| crisis, surplus 5%, centre loses 2% | hub | 1.0572 | 1.0493 | 0.0079 | 0.1057 | yes |
| crisis, surplus 5%, centre loses 2% | web | 1.0617 | 1.0542 | 0.0075 | 0.1062 | yes |
| crisis, surplus 5%, centre loses 2% | hybrid | 1.0603 | 1.0525 | 0.0078 | 0.106 | yes |
| crisis, surplus 5%, centre loses 10% | none | 5.6146 | 5.6109 | 0.0037 | 0.5615 | yes |
| crisis, surplus 5%, centre loses 10% | own | 1.5634 | 1.557 | 0.0064 | 0.1563 | yes |
| crisis, surplus 5%, centre loses 10% | hub | 1.0926 | 1.085 | 0.0076 | 0.1093 | yes |
| crisis, surplus 5%, centre loses 10% | web | 1.0617 | 1.0542 | 0.0075 | 0.1062 | yes |
| crisis, surplus 5%, centre loses 10% | hybrid | 1.0779 | 1.0703 | 0.0076 | 0.1078 | yes |
| crisis, surplus 5%, centre loses 25% | none | 5.6146 | 5.6109 | 0.0037 | 0.5615 | yes |
| crisis, surplus 5%, centre loses 25% | own | 1.5634 | 1.557 | 0.0064 | 0.1563 | yes |
| crisis, surplus 5%, centre loses 25% | hub | 1.1594 | 1.1525 | 0.0069 | 0.1159 | yes |
| crisis, surplus 5%, centre loses 25% | web | 1.0617 | 1.0542 | 0.0075 | 0.1062 | yes |
| crisis, surplus 5%, centre loses 25% | hybrid | 1.1112 | 1.1039 | 0.0073 | 0.1111 | yes |

Note: the Python files are Hamza's and are not stored in this repository; pass their paths to the scripts.
