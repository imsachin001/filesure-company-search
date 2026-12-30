# FileSure search quality baseline

Run `npm run benchmark` from the project root. The command prints a summary and replaces the ignored `benchmarks/results.json` with the latest measurements. Each row includes the source, query, edit, target field, first correct rank (null if absent), result count, first result when present, and elapsed milliseconds. The benchmark runs separately from `npm test`.

## Retrieval

Seed 42 selects one deletion, one substitution, and one adjacent transposition per distinct nonempty source value. Deletions and substitutions target letters or digits. Substitutions preserve case and character class. Transpositions swap unequal adjacent alphanumeric characters. Each input is a complete name or CIN with one change. The sample covers all distinct source values, but only one position per edit type. It does not estimate the mix of real user searches.

Any company with the original value in the target CSV field counts. For example, all five companies named Manthan Logistics Private Limited are correct for that name. Duplicate source names receive the same weight as unique ones. Top-5 uses the first five returned records, including duplicates. A current name identical to another company's old name does not satisfy a historical lookup unless the returned record also has the target old name.

| Target | Queries | Top-1 | Top-5 |
| --- | ---: | ---: | ---: |
| Current name | 1,272 | 904 (71.07%) | 1,265 (99.45%) |
| Old name | 258 | 57 (22.09%) | 231 (89.53%) |
| Both name fields combined | 1,530 | 961 (62.81%) | 1,496 (97.78%) |
| CIN | 1,800 | 1,800 (100%) | 1,800 (100%) |
| Overall | 3,330 | 2,761 (82.91%) | 3,296 (98.98%) |

| Edit | Queries | Top-1 | Top-5 |
| --- | ---: | ---: | ---: |
| Deletion | 1,110 | 924 (83.24%) | 1,098 (98.92%) |
| Substitution | 1,110 | 918 (82.70%) | 1,100 (99.10%) |
| Adjacent transposition | 1,110 | 919 (82.79%) | 1,098 (98.92%) |

## Where retrieval failed

Of the 569 top-1 misses, 535 succeeded at ranks 2–5. For example, `Girnar Tradng Limited` returned Girnar Trading India Limited first and Girnar Trading Limited second. Both require one edit. Extra company words incur no penalty, leaving alphabetical order to break the tie.

All 34 top-5 misses fall into four groups.

| Count | Observed failure | Example |
| ---: | --- | --- |
| 6 | Deleting a letter from Agro leaves a three-letter query token with zero allowed edits. | `Parvatiya Ago Private Limited` returned nothing. |
| 18 | Damaged Pvt or Ltd abbreviations no longer expand to the stored words. | `Girnar Foods vPt Ltd` returned nothing for the old name Girnar Foods Pvt Ltd. |
| 1 | Indra is one edit from both India and Infra. | `Zephyrus Indra Private Limited` put Zephyrus Chemicals India Private Limited first and Zephyrus Infra Private Limited sixth. |
| 9 | Current-name results occupied the first five slots ahead of three historical names, each tested with all three edits. | `Harbourly Electricals Limitd` placed the old-name owner Yashodeep Foods Limited seventh. The other two historical names were Devgiri Chemicals Limited and Kaveriya Chemicals Private Limited. |

A separate space-deletion check removed one space from each of the 510 distinct current and old name sources. Only 11 (2.16%) succeeded at either cutoff. The other 499 produced no results, including `Lotusfield HealthcarePrivate Limited`. These queries are excluded from the main totals.

## Warm search latency

Each run used 100 untimed warm-ups followed by one timed call per query in a deterministic shuffled order. The timer covers the unfiltered `searchCompanies` call on 600 preprocessed records, including ranking. It excludes CSV loading, query generation, scoring the returned list, and rendering. Percentiles use nearest rank. Measurements were taken under Node.js 23.5.0 on Windows with an Intel Core i3-1115G4.

| Queries | Median ms, runs 1 / 2 | p95 ms, runs 1 / 2 |
| --- | ---: | ---: |
| Current names | 0.40 / 0.69 | 8.81 / 11.29 |
| Old names | 0.50 / 0.82 | 10.59 / 20.15 |
| CINs | 10.18 / 16.32 | 14.56 / 38.20 |
| Overall | 9.40 / 11.75 | 12.81 / 31.73 |

Both runs produced identical non-timing output. Latency varied between runs, especially for CINs. These figures describe this local environment only.
