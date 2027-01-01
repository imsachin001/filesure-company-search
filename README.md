# FileSure company search

**[Open the live demo](https://filesure-company-search-three-rho.vercel.app/)**

Search 600 demonstration records by current name, previous name or Corporate Identification Number (CIN). An empty query lists companies alphabetically. State and status filters work together and preserve relevance order.

## Run locally

Use **Node.js 24 LTS** (recommended) and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Try `Manthn Log` for a typo with an unfinished word, `Girnar Foods Pvt Ltd` for a previous name, or `U63241UP2023PTC100001` for an approximate CIN.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Vitest suite once |
| `npm run benchmark` | Measure retrieval and latency, writing per-query results to `benchmarks/results.json` |
| `npm run build` | Type-check with TypeScript and build the static site in `dist/` |

## Deploy to Vercel

Import the repository using the Vite preset. Use the repository root as the project directory, `npm run build` as the build command and `dist` as the output directory.

## Architecture

The [CSV](data/companies.csv) is small enough to scan in memory on each keystroke without a server or database. Vite bundles the full dataset for every visitor. Data updates require a rebuild.

```text
companies.csv → Papa Parse → prepared records
                                  ↓
query + filters ──────────→ searchCompanies
                                  ↓ ranked results and match reasons
                            CompanySearch
                              ├─ CompanyCard
                              └─ Pagination
```

[Data preparation](src/search/parseCompanies.ts) runs once on import, validates CIN format and uniqueness, and keeps original display values. [CompanySearch](src/CompanySearch.tsx) passes query and filter state to the [React-independent TypeScript engine](src/search/searchCompanies.ts) and renders ten results per page.

## Matching and ranking

- **Names.** Normalization folds case, punctuation and whitespace, expands `Pvt` and `Ltd`, and retains distinguishing words such as `India`. Each company appears once under its strongest match. Companies sharing a name remain separate by CIN.
- **Priority.** Exact CIN wins. Next come exact and normalized current names, then previous names, partial CINs, partial names, approximate CINs, joined words and fuzzy names. Within a partial-name tier, fewer unmatched words win. Status never boosts a result.
- **Fuzzy names.** Each word must match a distinct token within one current or previous name. [Damerau–Levenshtein distance](src/search/fuzzy.ts) counts adjacent swaps as one edit. Tokens of 1–3, 4–7 and 8+ characters allow 0, 1 and 2 edits respectively, with narrow exceptions for otherwise exact full names. The final word can be a prefix. Fewer total edits rank first, then fewer extra words, then current names. Name, state and CIN break remaining ties.
- **CINs.** A letter followed by a digit enables prefix search. Six digits match the registration suffix. Only plausible 20–22 character inputs qualify for a single insertion, deletion, substitution or adjacent swap. An exact CIN suppresses approximate alternatives even when filters hide it.

## Validation and limits

Vitest covers parsing, duplicate names, historical collisions, ranking, filters, typo handling and negative queries. The [benchmark](benchmarks/README.md) uses seed 42 to generate one deletion, substitution and adjacent swap per distinct source value. Any record sharing the original value in the target field counts as correct.

| Latest comparison | Queries | First-place hits before → after | Top-five hits after |
| --- | ---: | ---: | ---: |
| Full names and CINs with one typo | 3,330 | 3,140 → 3,153 | 3,330 |
| Joined partial names | 260 | 0 → 260 | 260 |
| Typo plus final prefix | 260 | 0 → 248 | 260 |

After the partial-search and CIN changes, the main set's median search time fell from 9.37 to 0.33 ms in local Node.js runs. Timings exclude CSV loading and rendering. These synthetic queries measure known-target retrieval. Historical targets ranked first in only 102 of 258 typo queries, and short prefixes can match legal suffixes.

Keyboard navigation, enlarged text and accessibility labels were checked in Chrome. Screen-reader speech and formal accessibility conformance remain unverified.
