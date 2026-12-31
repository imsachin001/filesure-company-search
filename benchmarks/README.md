# FileSure search quality

Run `npm run benchmark` from the project root. The command prints a summary and replaces the ignored `benchmarks/results.json` with the latest measurements. Each row includes the source, query, edit, target field, first correct rank (null if absent), result count, first result when present, and elapsed milliseconds. The benchmark runs separately from `npm test`.

## Partial search and CIN format checks

The original 3,840 queries ran first in the same order on both versions. Two additional
sets ran afterward, using the 260 distinct normalized first-two-word pairs in current names.
The joined set removes the space between words and stops before any remaining name tokens.
The mixed set deletes the third character of the first word and keeps the first three
characters of the second. For example, Manthan Logistics gives `manthanlogistics` and
`mathan log`. A hit requires the source pair in the **current** name.

| Queries | Count | Top-1 before → after | Top-5 before → after | Median ms before → after | p95 ms before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Joined prefix | 260 | 0 → 260 | 0 → 260 | 0.22 → 0.25 | 7.83 → 0.72 |
| Typo and prefix | 260 | 0 → 248 | 0 → 260 | 0.35 → 0.37 | 0.61 → 0.84 |
| Original main set | 3,330 | 3,140 → 3,153 | 3,330 → 3,330 | 9.37 → 0.33 | 11.20 → 0.69 |
| Current names | 1,272 | 1,238 → 1,251 | 1,272 → 1,272 | 0.43 → 0.35 | 9.08 → 0.70 |
| Old names | 258 | 102 → 102 | 258 → 258 | 0.48 → 0.38 | 10.36 → 0.69 |
| CINs | 1,800 | 1,800 → 1,800 | 1,800 → 1,800 | 9.99 → 0.32 | 12.87 → 0.68 |
| Original full-name space deletion | 510 | 452 → 452 | 510 → 510 | 0.27 → 0.33 | 9.32 → 0.65 |

The `partial` entries in the JSON include `otherPairs`, the CINs with neither a current nor
a historical name starting with the expected pair. This list was empty in all 520 trials.
In 12 mixed trials a historical name ranked ahead of the intended current name.
For example, `ginar foo` ranked the former Girnar Foods Pvt Ltd first and Girnar Foods
India Private Limited second. Both match the requested words.

Across the original queries, comparing the complete result sets to the previous version
found no added or removed companies. A separate unit test checks 260 joined pairs with
an invalid trailing `zzz` and 25 attempts to reuse a misspelled first word as a prefix.
These checks cover specific failure modes. Short prefixes can still match multiple
words, including legal suffixes. Timings are one local run per version.

## Earlier ranking and whitespace changes

The same seed and generator produced identical ordered queries, sources, fields, and edit types across the two runs. The main set excludes the separate missing-space check. Duplicate handling is unchanged.

| Target | Queries | Top-1 before → after | Top-5 before → after | Median ms before → after | p95 ms before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current name | 1,272 | 71.07% → 97.33% | 99.45% → 100% | 0.51 → 0.63 | 11.42 → 11.77 |
| Old name | 258 | 22.09% → 39.53% | 89.53% → 100% | 0.68 → 0.82 | 16.51 → 18.52 |
| Names combined | 1,530 | 62.81% → 87.58% | 97.78% → 100% | 0.53 → 0.66 | 13.27 → 14.73 |
| CIN | 1,800 | 100% → 100% | 100% → 100% | 14.38 → 15.09 | 22.83 → 24.88 |
| Main set | 3,330 | 82.91% → 94.29% | 98.98% → 100% | 11.72 → 12.28 | 20.28 → 22.05 |
| Missing space | 510 | 2.16% → 88.63% | 2.16% → 100% | 0.31 → 0.40 | 12.66 → 12.44 |

Among the main queries, 379 additional targets reached first place. All previous first-place hits remained first. Top-1 rose from 83.24% to 93.33% for deletions, 82.70% to 94.77% for substitutions, and 82.79% to 94.77% for transpositions. The sample measures known-target retrieval. It cannot establish the rate of false positives on unrelated inputs.

`Girnar Tradng Limited` moved from second to first, and `Zephyrus Indra Private Limited` from sixth to first. The historical target for `Harbourly Electricals Limitd` improved from seventh to second. For `Girnar Food Pvt Ltd`, a current-name token prefix still beats the intended historical fuzzy match. These comparisons use one fresh run per version. The original baseline runs below illustrate the variation in latency between runs.

## Original baseline retrieval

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

## Where baseline retrieval failed

Of the 569 top-1 misses, 535 succeeded at ranks 2–5. For example, `Girnar Tradng Limited` returned Girnar Trading India Limited first and Girnar Trading Limited second. Both require one edit. Extra company words incur no penalty, leaving alphabetical order to break the tie.

All 34 top-5 misses fall into four groups.

| Count | Observed failure | Example |
| ---: | --- | --- |
| 6 | Deleting a letter from Agro leaves a three-letter query token with zero allowed edits. | `Parvatiya Ago Private Limited` returned nothing. |
| 18 | Damaged Pvt or Ltd abbreviations no longer expand to the stored words. | `Girnar Foods vPt Ltd` returned nothing for the old name Girnar Foods Pvt Ltd. |
| 1 | Indra is one edit from both India and Infra. | `Zephyrus Indra Private Limited` put Zephyrus Chemicals India Private Limited first and Zephyrus Infra Private Limited sixth. |
| 9 | Current-name results occupied the first five slots ahead of three historical names, each tested with all three edits. | `Harbourly Electricals Limitd` placed the old-name owner Yashodeep Foods Limited seventh. The other two historical names were Devgiri Chemicals Limited and Kaveriya Chemicals Private Limited. |

A separate space-deletion check removed one space from each of the 510 distinct current and old name sources. Only 11 (2.16%) succeeded at either cutoff. The other 499 produced no results, including `Lotusfield HealthcarePrivate Limited`. These queries are excluded from the main totals.

## Original baseline warm search latency

Each run used 100 untimed warm-ups followed by one timed call per query in a deterministic shuffled order. The timer covers the unfiltered `searchCompanies` call on 600 preprocessed records, including ranking. It excludes CSV loading, query generation, scoring the returned list, and rendering. Percentiles use nearest rank. Measurements were taken under Node.js 23.5.0 on Windows with an Intel Core i3-1115G4.

| Queries | Median ms, runs 1 / 2 | p95 ms, runs 1 / 2 |
| --- | ---: | ---: |
| Current names | 0.40 / 0.69 | 8.81 / 11.29 |
| Old names | 0.50 / 0.82 | 10.59 / 20.15 |
| CINs | 10.18 / 16.32 | 14.56 / 38.20 |
| Overall | 9.40 / 11.75 | 12.81 / 31.73 |

Both runs produced identical non-timing output. Latency varied between runs, especially for CINs. These figures describe this local environment only.
