# Inspect FileSure workspace setup

> I'm working on a take-home engineering assignment for FileSure. Before making any changes, inspect the current workspace and confirm that you can access data/companies.csv. Check the available Node.js, npm and Git versions. Do not modify files, install dependencies or initialize any framework yet. Report your findings concisely.

<details><summary>1 previous message</summary>

> I’ll list the workspace, read the CSV header, and check the installed versions using read-only commands.
</details>

**Workspace inspection complete.**

- Workspace contains `.git/` and `data/`.
- `data/companies.csv` is accessible and readable (61,117 bytes).
- CSV contains seven columns: `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`.

| Tool | Installed version |
|---|---|
| Node.js | v23.5.0 |
| npm | 11.0.0 |
| Git | 2.47.1.windows.1 |

No files were modified, dependencies installed, or frameworks initialized.

> Before deciding the search approach, let's explore the CSV first. Check for duplicate company names, missing values, old-name collisions, similar names and company number patterns.
>
> I want to understand what edge cases we might face while searching and ranking results. Use actual examples from the dataset. Don't start implementing anything yet.

<details><summary>1 previous message</summary>

> I’ll profile the CSV in memory and check actual matches for cases that could affect search and ranking.
</details>

## CSV exploration findings

I inspected all **600 records** in `data/companies.csv`. The dataset contains several interesting edge cases that will affect search relevance and ranking.

### 1. Duplicate company names

There are **424 distinct company names** across 600 records.

| Frequency | Distinct company names |
|---|---:|
| Appears once | 292 |
| Appears twice | 100 |
| Appears three times | 24 |
| Appears four times | 4 |
| Appears five times | 4 |

**132 company names are shared by multiple records**, accounting for 308 records (51.3% of the dataset).

For example, `Manthan Logistics Private Limited` appears five times.

| Company number | State | Status |
|---|---|---|
| U16488TG1997PTC100685 | Telangana | Active |
| U41667KA1994PTC104110 | Karnataka | Active |
| U36240MH2012PTC125756 | Maharashtra | Amalgamated |
| U10578RJ2006PTC147813 | Rajasthan | Active |
| U98736TG2000PTC157129 | Telangana | Active |

**Search implication:** Even an exact company name combined with state and status can return multiple companies. Company numbers should establish record identity.

### 2. Missing values

| Column | Missing | Missing % |
|---|---:|---:|
| company_number | 0 | 0% |
| name | 0 | 0% |
| old_name | 510 | 85% |
| state | 0 | 0% |
| incorporated | 0 | 0% |
| status | 0 | 0% |
| paid_up_capital_inr | 0 | 0% |

Only 90 companies have an old name. All other fields are populated.

**Search implication:** Old names are optional, and their absence should have no negative effect on current-name relevance.

### 3. Old-name collisions

This is particularly important for ranking.

- 90 populated old names.
- 86 distinct old names.
- 4 old names shared by multiple companies.
- 30 records have an old name that exactly matches another company's current name.
- 53 records match a current name after expanding `Pvt Ltd` to `Private Limited`.

#### Example A — Current name versus old name

Searching for `Harbourly Electricals Private Limited`:

| Current company name | State | Match type |
|---|---|---|
| Harbourly Electricals Private Limited | Rajasthan | Exact current name |
| Manthan Logistics Private Limited | Telangana | Exact old name |

Both are relevant results, but they represent different companies.

#### Example B — Abbreviation collisions

Searching for `Aarohan Foods Pvt Ltd`:

| Current company name | State | Match type |
|---|---|---|
| Aarohan Foods Private Limited | Delhi | Normalized current name |
| Aarohan Foods Private Limited | Maharashtra | Normalized current name |
| Yashodeep Foods India Private Limited | Tamil Nadu | Exact old name |
| Parvatiya Packaging India Private Limited | Uttar Pradesh | Exact old name |

**Search implication:** We need to decide whether a normalized current-name match should outrank a literal old-name match. Showing why a result matched would also help users.

### 4. Similar company names

The dataset contains many closely related names that differ by just one or two words.

Actual examples:

| Company name |
|---|
| Manthan Logistics Limited |
| Manthan Logistics Private Limited |
| Manthan Logistics India Private Limited |
| Harbourly Electricals Limited |
| Harbourly Electricals Private Limited |
| Harbourly Electricals India Limited |
| Harbourly Electricals India Private Limited |

There are only **25 distinct first words** across all 600 current company names.

Potential search scenarios:

| Search query | Edge case |
|---|---|
| `Manthan` | Broad query with many candidates |
| `Manthan Logistics` | Multiple legitimate company variants |
| `Manthan Logistics Limited` | Exact match competing with longer names |
| `Manthan Logistics Pvt Ltd` | Abbreviation handling |
| `Manthan Logistcs` | Typographical error |
| `Logistics Manthan` | Reversed word order |
| `Private Limited` | Extremely common, low-information terms |
| `Chandika Textiles India` | Distinguishing names containing India |

**Search implication:** Aggressively removing words such as `India`, `Private` and `Limited` could make distinct companies indistinguishable. These words have limited discriminatory value but can still communicate search intent.

### 5. Company number patterns

All 600 company numbers are unique and follow a consistent 21-character CIN-style structure.

Example: `U63241UP2023PTC100000`

| Segment | Example | Meaning |
|---|---|---|
| 1 character | U | Listing indicator |
| 5 digits | 63241 | Industry code |
| 2 letters | UP | State code |
| 4 digits | 2023 | Incorporation year |
| 3 letters | PTC | Company type |
| 6 digits | 100000 | Registration number |

Additional observations:

- All 600 begin with `U`.
- 506 contain `PTC`.
- 94 contain `PLC`.
- All 600 registration-number suffixes are unique within this dataset.
- Every embedded incorporation year matches the `incorporated` column.

Potential search scenarios:

| Query | Interpretation |
|---|---|
| `U63241UP2023PTC100000` | Exact company number |
| `u63241up2023ptc100000` | Case-insensitive exact match |
| `U63241UP` | Prefix search |
| `100000` | Registration-number suffix |
| `2023` | Ambiguous numeric search |
| `PTC` | Very broad company-type match |

**Search implication:** Company-number searches have different characteristics from natural-language company-name searches. An exact identifier should have the highest possible relevance.

### 6. Company status and ranking

| Status | Records | Percentage |
|---|---:|---:|
| Active | 339 | 56.5% |
| Amalgamated | 91 | 15.2% |
| Strike Off | 85 | 14.2% |
| Under Liquidation | 85 | 14.2% |

The dataset contains identical names with different statuses.

For instance, `Chandika Textiles Private Limited` has three records:

- Uttar Pradesh — Strike Off
- West Bengal — Active
- Karnataka — Active

**Search implication:** Active status could serve as a tie-breaker between equally relevant matches. Whether it should influence broader relevance is a product decision.

## Key ranking questions to resolve

Based on the actual dataset, these are the most important decisions before implementation:

| Priority | Question |
|---|---|
| High | Should exact company-number matches always rank first? |
| High | Should current-name matches outrank old-name matches? |
| High | Should normalized current names outrank literal old names? |
| High | How should identical company names be ordered? |
| High | How much importance should legal suffixes receive? |
| Medium | Should Active companies receive a ranking boost? |
| Medium | Should word order affect relevance? |
| Medium | How much typo tolerance should be allowed? |
| Medium | Should partial company numbers be searchable? |

My main takeaway is that **ranking quality is likely to be a bigger challenge than finding matching records**. The dataset is small, but duplicate names, historical names and closely related variants create genuine ambiguity.

No files were modified, no dependencies were installed, and no search implementation was started.

> Since we only have 600 records and the dataset is static, I don't think we need a backend or database. I'm leaning towards React, TypeScript and Vite with client-side search.
>
> For search, I'm thinking of a hybrid approach rather than relying entirely on Fuse.js. Exact and normalized matches should have explicit priority, with separate logic for company numbers and fuzzy name matching.
>
> I also don't think Active companies should get a ranking boost since users might be looking for inactive companies specifically.
>
> What problems do you see with this approach? Would Fuse.js as a fuzzy matching layer be sufficient, or would custom edit distance and token matching make more sense for this dataset? Let's discuss the trade-offs before implementing.

<details><summary>2 previous messages</summary>

> I’ll check Fuse.js’s scoring behavior against the CSV examples and keep this to a design discussion.
>
> <details><summary>Searched the web</summary>
>
> Searched the web for `https://www.fusejs.io/concepts/scoring-theory.html`
>
> </details>
</details>

I think your proposed architecture is a good fit for this assignment. With 600 static records, I would focus engineering effort on **search relevance, predictable ranking, and a good user experience**.

## 1. Architecture — React + TypeScript + Vite

I would go with this stack.

| Component | Recommendation |
|---|---|
| Frontend | React + TypeScript |
| Build tool | Vite |
| Data source | Static CSV |
| CSV parsing | Papa Parse |
| Search | Custom ranking with fuzzy matching |
| State management | React hooks |
| Testing | Vitest |
| Backend | Unnecessary |
| Database | Unnecessary |

The CSV is approximately 60 KB. Parsing it once, preprocessing the records, and searching in memory should be inexpensive.

There are a few limitations worth acknowledging:

- Anyone can download the complete dataset.
- Data updates require replacing the CSV.
- Search performance will eventually become a concern if the dataset grows substantially.
- Every client performs its own search processing.

Assuming the assignment permits exposing the dataset, none of these justify introducing a backend today.

## 2. Problems I see with the hybrid approach

The hybrid approach is sensible, but there are a few traps.

### A. Combining incompatible scores

Suppose we assign scores like these:

- Exact match — 100
- Normalized match — 90
- Prefix match — 80
- Fuzzy match — calculated dynamically

What happens when a fuzzy match scores 95? Should it outrank a normalized match?

Arbitrary numerical weights can make ranking difficult to reason about and maintain.

I would use **explicit ranking tiers**, with similarity scores used to order results within a tier.

### B. Over-normalization

Consider these actual companies:

- Manthan Logistics Limited
- Manthan Logistics Private Limited
- Manthan Logistics India Private Limited

If we remove `Private`, `Limited` and `India`, all three become `manthan logistics`.

That loses information the user might have explicitly supplied.

I would distinguish between two kinds of normalization:

| Normalization | Example | Purpose |
|---|---|---|
| Conservative | `Manthan Logistics Pvt. Ltd.` → `manthan logistics private limited` | Equivalent names |
| Relaxed | `Manthan Logistics Private Limited` → `manthan logistics` | Broader discovery |

Conservative normalization should have higher priority. I would preserve `India` because it can meaningfully distinguish company names.

### C. Fuzzy matching can produce irrelevant results

Imagine a user searching for:

`Manthan Software`

A fuzzy algorithm might return `Manthan Logistics Private Limited` simply because the first word matches.

Similarly, a query such as `Healthcare Private Limited` could produce many weak matches driven by common suffixes.

We need to consider **how much of the meaningful query is actually matched**.

### D. Old names can distort relevance

We already found 53 records whose old names match current names after abbreviation expansion.

A single weighted fuzzy search over both fields could produce surprising ordering.

I would evaluate current names and old names independently, retain the strongest match for each company, and display a `Matched previous name` indicator where appropriate.

### E. Exact duplicates need deterministic ordering

I agree with excluding status from ranking.

A user searching for a struck-off company has just as legitimate a reason to search as someone looking for an active one.

For equally relevant results, I would use a predictable tie-breaker such as:

1. Company name alphabetically
2. State alphabetically
3. Company number alphabetically

Status can remain visible and potentially be available as a filter.

## 3. Fuse.js vs custom edit distance

There are three reasonable approaches.

### Option A — Fuse.js as the fuzzy layer

We implement explicit matching rules and delegate approximate matching to Fuse.js.

**Advantages**

- Established library.
- Minimal implementation effort.
- Configurable typo tolerance.
- Supports match indices for highlighting.
- Easy to experiment with.

**Disadvantages**

- Scoring can be harder to explain.
- Default fuzzy matching treats a multi-word query as a single pattern.
- Word order and additional words can affect relevance.
- Requires tuning for common company suffixes.
- Introduces a dependency.

Fuse.js also has a newer token-search capability that independently matches query terms and uses term-frequency-based weighting. The documentation currently references a beta release, so I would check compatibility before depending on that feature for the assignment. [Fuse.js token search documentation](https://www.fusejs.io/token-search.html)

### Option B — Custom edit distance over complete names

We calculate Levenshtein distance or Damerau-Levenshtein distance between normalized strings.

For example:

| Query | Target | Difference |
|---|---|---|
| `Manthan` | `Manthan` | Exact |
| `Manthn` | `Manthan` | Missing character |
| `Manthna` | `Manthan` | Transposed characters |
| `Logistcs` | `Logistics` | Missing character |

Damerau-Levenshtein is attractive because it can treat adjacent character transpositions as a single edit.

**Advantages**

- Transparent scoring.
- Deterministic behavior.
- Easy to unit test.
- No search dependency.

**Disadvantages**

- Whole-string comparisons penalize additional words.
- Poor handling of reversed word order.
- Short queries against long company names can score badly.
- Requires implementing additional matching logic anyway.

For example, `Manthan Logistcs` is a very reasonable query for `Manthan Logistics India Private Limited`, but comparing the complete strings introduces a large distance from the additional words.

I wouldn't choose whole-string edit distance as the primary fuzzy strategy.

### Option C — Custom token matching with edit distance

This is the approach I find most compelling for this particular dataset.

Break the query and company names into normalized tokens, compare individual tokens, and use the results to determine relevance.

Consider:

**Query:** `Manthn Logistcs`

**Company:** `Manthan Logistics India Private Limited`

| Query token | Matching company token | Edit distance |
|---|---|---:|
| Manthn | Manthan | 1 |
| Logistcs | Logistics | 1 |

Both meaningful query tokens have strong matches. The extra company words shouldn't prevent discovery.

This approach also handles reversed word order naturally.

| Query | Expected behavior |
|---|---|
| `Manthan Logistics` | Strong ordered match |
| `Logistics Manthan` | Strong unordered match |
| `Manthan Log` | Prefix match |
| `Manthn Logistics` | Single-token typo |
| `Manthn Logistcs` | Multiple-token typo |
| `Manthan Software` | Reject logistics results if Software is unmatched |

We could also apply length-dependent typo tolerance.

| Token length | Suggested maximum edits |
|---|---:|
| 1–3 characters | 0 |
| 4–7 characters | 1 |
| 8+ characters | 2 |

These are starting thresholds that should be validated against actual queries.

## 4. Comparison

| Capability | Fuse.js fuzzy layer | Whole-string edit distance | Token + edit distance |
|---|---|---|---|
| Typo tolerance | Good | Good | Excellent |
| Reversed word order | Requires configuration | Poor | Excellent |
| Partial company names | Good | Poor | Excellent |
| Domain-specific control | Moderate | High | High |
| Ranking explainability | Moderate | High | High |
| Implementation effort | Low | Medium | Medium |
| Dependency required | Yes | No | No |
| Performance at 600 records | Likely sufficient | Likely sufficient | Likely sufficient |
| Unit-test predictability | Moderate | High | High |

These are design assessments, not benchmark results.

## 5. How I would structure the ranking

I would start with the following hierarchy.

| Tier | Match type | Example query |
|---|---|---|
| 1 | Exact company number | `U16488TG1997PTC100685` |
| 2 | Exact current name | `Manthan Logistics Private Limited` |
| 3 | Normalized exact current name | `Manthan Logistics Pvt Ltd` |
| 4 | Exact or normalized old name | `Harbourly Electricals Private Limited` |
| 5 | Company number prefix or registration suffix | `U16488TG` |
| 6 | Current-name phrase prefix | `Manthan Logistics` |
| 7 | Current-name phrase substring | `Logistics India` |
| 8 | All meaningful tokens matched | `Logistics Manthan` |
| 9 | Partial old-name match | `Harbourly Electricals` |
| 10 | Fuzzy current-name match | `Manthn Logistcs` |
| 11 | Fuzzy old-name match | `Harbourly Electrcals` |

Within a tier, we can consider:

- Query token coverage.
- Number of spelling corrections.
- Word order.
- Additional unmatched company tokens.
- Deterministic alphabetical tie-breakers.

A company should appear only once, using its strongest matching tier.

One ranking decision worth discussing further is whether an exact old-name match should outrank a current-name prefix match. My initial preference is yes, because an exact historical name provides strong evidence of user intent.

## 6. Company number search should be independent

I would keep identifier search particularly strict.

| Input | Behavior |
|---|---|
| Full company number | Exact match |
| Lowercase company number | Case-insensitive match |
| Company number prefix | Prefix match |
| Six-digit registration number | Suffix match |
| Company number with a typo | No automatic fuzzy correction |

A one-character difference in a company number could identify a completely different legal entity. Fuzzy matching identifiers risks misleading users.

I would also avoid treating every numeric query as a company number without considering its format.

## 7. What I would test before committing to the algorithm

I would establish a small relevance test suite using actual dataset records.

| Test query | Expected outcome |
|---|---|
| `Manthan Logistics Private Limited` | All five exact records preserved at the top |
| `Manthan Logistics Pvt Ltd` | Same five normalized matches |
| `Manthan Logistics Limited` | Exact Limited variant first |
| `Logistics Manthan` | Relevant Manthan Logistics variants |
| `Manthn Logistcs` | Typo-tolerant discovery |
| `Harbourly Electricals Private Limited` | Current-name match before historical match |
| `Aarohan Foods Pvt Ltd` | Both current and historical matches |
| `Chandika Textiles` | Both active and inactive companies included |
| `U63241UP2023PTC100000` | One exact company |
| `100000` | Correct registration suffix match |
| `xyzqwerty` | No irrelevant results |
| Whitespace only | Defined empty-search behavior |

This gives us an objective way to evaluate the implementation instead of tuning the algorithm based on a few successful searches.

## My recommendation

For this assignment, I would choose **custom deterministic ranking with token-level fuzzy matching using Damerau-Levenshtein distance**.

Fuse.js would be sufficient as a fuzzy matching layer. However, once we implement normalization, identifier matching, historical-name handling, ranking tiers and token coverage ourselves, the remaining responsibility of Fuse.js becomes relatively small.

The dataset is small enough that we can prioritize clarity and correctness. A well-tested, compact custom search module could also demonstrate engineering judgment during the take-home review.

I would keep the search logic independent of React so that either fuzzy implementation could be substituted later without changing the UI.

The biggest risk with the custom approach is overengineering. I'd keep the matching rules small, explicit and supported by tests, and avoid introducing a complicated weighted scoring formula unless the relevance tests demonstrate a need for one.

**No implementation has been started and no workspace files have been modified.**

> I agree with the token-level Damerau-Levenshtein approach and explicit ranking tiers. But I think you're missing one requirement. The assignment also expects typo tolerance for company numbers.
>
> Instead of disabling fuzzy identifier matching entirely, can't we allow a strict edit distance of 1 for near-full-length CINs when no exact match exists and clearly label them as approximate matches?
>
> Also, we should make sure multiple query tokens can't match the same company token and inflate relevance. What do you think?

You're right about the company number requirement. My earlier recommendation was overly restrictive. We can support typo tolerance while keeping identifier matching precise.

Both of your suggestions improve the search design.

## 1. Fuzzy company number matching

I would make fuzzy CIN matching a **strict fallback mechanism**.

### Proposed rules

- Normalize casing and trim whitespace.
- Attempt an exact company number match first.
- If an exact match exists, skip fuzzy identifier matching.
- Allow fuzzy matching only for inputs between 20 and 22 characters, since every CIN in our dataset is 21 characters.
- Require a Damerau-Levenshtein distance of exactly 1.
- Clearly label approximate matches in the UI.
- Never silently substitute the user's input.

Using an actual CIN from our dataset:

**Original:** `U63241UP2023PTC100000`

| User input | Error type | Expected behavior |
|---|---|---|
| `U63241UP2023PTC100000` | None | Exact match |
| `u63241up2023ptc100000` | Casing | Exact normalized match |
| `U63241UP2023PTC100001` | Substitution | Approximate match |
| `U63241UP2023PTC10000` | Missing character | Approximate match |
| `U63241UP2023PTC1000000` | Extra character | Approximate match |
| `U63241UP2032PTC100000` | Transposition | Approximate match |
| `U63241UP2023PTC100099` | Two substitutions | No fuzzy match |
| `U63241UP` | Short prefix | Prefix matching only |

### UI treatment

I would display something like:

> **Chandika Textiles Private Limited**  
> `U63241UP2023PTC100000`  
> 🟠 Approximate CIN match · 1 character difference

If multiple companies are within one edit, display all of them with the same approximate-match indication.

One important edge case is a 20-character query that is also a valid prefix. I would prioritize the literal prefix match and deduplicate any approximate match for the same record.

## 2. Preventing token reuse

This is an important correctness issue in token-based search.

Consider the actual company:

**Manthan Logistics Private Limited**

And the query:

`Manthan Manthn`

A naive algorithm that independently finds the closest company token for each query token would produce:

| Query token | Company token | Distance |
|---|---|---:|
| Manthan | Manthan | 0 |
| Manthn | Manthan | 1 |

That incorrectly suggests that both query tokens have been satisfied.

With one-to-one token matching:

| Query token | Company token | Distance |
|---|---|---:|
| Manthan | Manthan | 0 |
| Manthn | Unmatched | — |

The second token remains unmatched, preventing inflated relevance.

**Each company token occurrence should be consumed at most once per candidate name.**

### Greedy matching vs optimal matching

There are two ways to enforce this.

| Approach | Advantage | Disadvantage |
|---|---|---|
| Greedy matching | Simple and fast | Can produce suboptimal assignments |
| Optimal token assignment | Finds the best valid combination | Slightly more implementation effort |

A greedy algorithm might consume a token that would have been a better match for another query token.

Given how short company names are in this dataset, I would favor a small backtracking algorithm that finds the best valid assignment.

Its priorities would be:

1. Maximize matched meaningful query tokens.
2. Maximize exact token matches.
3. Prefer prefix matches over spelling corrections.
4. Minimize total edit distance.
5. Prefer matches preserving query word order.

We can bound the search by rejecting impossible token pairs early and limiting the number of query tokens considered for fuzzy matching. There's no need for a general-purpose assignment library.

## 3. Keep current and previous names independent

There's another related edge case worth addressing.

Consider this actual record:

| Field | Value |
|---|---|
| Current name | Manthan Logistics Private Limited |
| Old name | Harbourly Electricals Private Limited |

Suppose someone searches for `Manthan Electricals`.

If we combine both names into one searchable token collection, the record could incorrectly satisfy the entire query.

Instead, we should:

- Match against the current name independently.
- Match against the old name independently.
- Keep the stronger result.
- Never combine token coverage across the two fields.

This also makes the match explanation accurate.

## 4. Revised search strategy

I would now separate identifier and name matching into two pipelines.

### Company number pipeline

| Priority | Match type |
|---|---|
| 1 | Exact normalized CIN |
| 2 | Literal CIN prefix |
| 3 | Registration number suffix |
| 4 | Approximate CIN, distance 1, near-full-length only |

### Company name pipeline

| Priority | Match type |
|---|---|
| 1 | Exact current name |
| 2 | Normalized exact current name |
| 3 | Exact or normalized old name |
| 4 | Current-name phrase prefix |
| 5 | Current-name phrase substring |
| 6 | One-to-one exact or prefix token matching |
| 7 | Partial old-name matching |
| 8 | One-to-one fuzzy current-name matching |
| 9 | One-to-one fuzzy old-name matching |

Both pipelines would preserve these invariants:

- No status-based ranking boost.
- No duplicate results for the same company number.
- No token reuse.
- No cross-field token matching.
- Deterministic ordering for ties.
- Explicit match reasons.

## 5. Additional tests we should include

| Test case | Expected behavior |
|---|---|
| Exact CIN with nearby fuzzy candidates | Exact match only |
| CIN with one missing character | Approximate match |
| CIN with adjacent transposition | Approximate match |
| CIN with two errors | No approximate match |
| Short CIN prefix | No fuzzy expansion |
| `Manthan Manthn` | Cannot reuse Manthan |
| `Logistics Logistics` | Cannot reuse Logistics |
| `Manthan Electricals` | Cannot combine current and old names |
| `Logistcs Manthn` | Reversed, misspelled tokens still match |
| Identical current names with different statuses | Equal textual relevance |

## Final recommendation

I think we've now settled on a strong search foundation for the assignment:

- **React + TypeScript + Vite**
- **Client-side CSV parsing and preprocessing**
- **Explicit, deterministic ranking tiers**
- **Token-level Damerau-Levenshtein matching**
- **One-to-one token assignment**
- **Strict approximate CIN matching**
- **Independent current-name and old-name evaluation**
- **Status-neutral ranking**
- **Explainable search results**

I would also reuse the same edit-distance utility for both names and CINs, with different tolerance rules. That keeps the implementation small and consistent.

No files have been modified or dependencies installed. We're still at the design stage.

> Let's initialize the project now with React, TypeScript, Vite, Tailwind CSS, Papa Parse, Vitest and Lucide React.
>
> Keep the existing CSV unchanged. I want the search engine to be independent of React, so we can test ranking and matching separately from the UI.
>
> Set up the basic project, TypeScript configuration, testing and gitignore. Avoid unnecessary dependencies and boilerplate. Don't implement the search engine or actual UI yet.
>
> Verify that the development server, build and test setup work. Don't commit anything automatically.

<details><summary>5 previous messages</summary>

> I’ll check the workspace and hash the CSV first, then set up a minimal project and verify the dev server, build, and tests.
>
> <details><summary>Created 8 files</summary>
>
> - Wrote `./.gitignore` (+7 -0)
> - Wrote `./package.json` (+27 -0)
> - Wrote `./index.html` (+12 -0)
> - Wrote `./src/main.tsx` (+4 -0)
> - Wrote `./src/search/companies.test.ts` (+14 -0)
> - Wrote `./src/styles.css` (+1 -0)
> - Wrote `./tsconfig.json` (+16 -0)
> - Wrote `./vite.config.ts` (+7 -0)
>
> </details>
>
> The scaffold is in place. React renders a blank page, and the first Vitest test reads the existing CSV with Papa Parse and checks its search fields without loading React. Dependency installation is still running.
>
> <details><summary>Edited a file</summary>
>
> - Wrote `./package.json` (+2 -2)
>
> </details>
>
> The first install reported three npm advisories. Updating Vitest cleared them, though Vitest 4 excludes the installed Node 23 from its supported versions. I’ll check whether the tests run here and verify the dependency tree after npm’s resolver error.
</details>

Project initialized successfully with React, TypeScript, Vite, Tailwind CSS, Papa Parse, Vitest and Lucide React.

### Project structure

```text
FileSure/
├── data/
│   └── companies.csv
├── src/
│   ├── search/
│   │   └── companies.test.ts
│   ├── main.tsx
│   └── styles.css
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

Strict TypeScript is enabled. The `src/search/` directory is reserved for React-independent search logic and tests.

### Verification

| Check | Result |
|---|---|
| Development server | ✅ HTTP 200 |
| TypeScript compilation | ✅ Passed |
| Production build | ✅ Passed |
| Vitest | ✅ 1 test passed |
| npm audit | ✅ 0 vulnerabilities |
| Original CSV checksum | ✅ Unchanged |

The initial test verifies CSV parsing and required search columns.

### Available commands

```bash
npm run dev
npm run build
npm test
```

**Compatibility note:** Vitest 4 officially excludes your installed Node.js v23.5.0, although all checks passed. I recommend Node.js 24 LTS for future development.

No search engine or UI has been implemented. The development server was stopped after verification. Nothing has been committed.

> Let's start with data loading and normalization before implementing search.
>
> I think we should parse the CSV once and preprocess the searchable fields instead of normalizing every record on each keystroke. Keep the original values for display.
>
> Use proper TypeScript types, handle missing old names, and validate the company numbers as unique identifiers.
>
> For normalization, handle casing, whitespace, punctuation and Pvt Ltd abbreviations, but preserve meaningful words like India, Private and Limited. Keep company number normalization separate from name normalization.
>
> Implement this with unit tests using the actual dataset. Keep everything independent of React. Don't implement ranking or fuzzy matching yet.

<details><summary>3 previous messages</summary>

> I’ll check the current files and CSV formats, then add a React-independent loader and tests for normalization, missing old names, and duplicate identifiers.
>
> <details><summary>Created 3 files, edited a file</summary>
>
> - Wrote `./src/search/companies.test.ts` (+59 -8)
> - Wrote `./src/search/companies.ts` (+5 -0)
> - Wrote `./src/search/normalize.ts` (+12 -0)
> - Wrote `./src/search/parseCompanies.ts` (+59 -0)
>
> </details>
>
> The loader now keeps each original row alongside normalized names and tokens. I’m checking the dataset counts and testing malformed and duplicate CINs on in-memory copies of the CSV.
</details>

Implemented data loading and normalization in `src/search/`, entirely independent of React.

### Files

| File | Responsibility |
|---|---|
| `companies.ts` | Loads and preprocesses the CSV once on import |
| `parseCompanies.ts` | TypeScript types, CSV parsing and validation |
| `normalize.ts` | Separate name and company number normalization |
| `companies.test.ts` | Unit tests using the actual dataset |

### Normalization examples

| Input | Normalized output |
|---|---|
| `Everline Foods Pvt Ltd` | `everline foods private limited` |
| `Indrayani Packaging (India) Private Limited` | `indrayani packaging india private limited` |
| `  Manthan   Logistics Pvt. Ltd. ` | `manthan logistics private limited` |
| `u63241up2023ptc100000` | `U63241UP2023PTC100000` |

Each record retains its original display values alongside precomputed normalized names and tokens. Missing old names are represented as `null` in the searchable fields.

Company numbers are validated for format and uniqueness after normalization. Invalid or duplicate identifiers produce explicit errors.

### Verification

| Check | Result |
|---|---|
| Records loaded | ✅ 600 |
| Unique company numbers | ✅ 600 |
| Missing old names handled | ✅ 510 |
| Unit tests | ✅ 10/10 passed |
| TypeScript compilation | ✅ Passed |
| Production build | ✅ Passed |
| Original CSV checksum | ✅ Unchanged |

No ranking, fuzzy matching, UI changes, new dependencies or commits.

> Now let's implement exact and partial search before adding fuzzy matching.
>
> Use explicit ranking tiers for company numbers, current names, normalized names, old names and partial matches. Support prefix and six-digit registration number searches too.
>
> I want the results to include the match type and matched field so the UI can explain why a company appeared.
>
> Preserve companies with identical names and use deterministic ordering for ties. Add tests for the actual collision cases we discovered earlier.
>
> Keep the implementation simple and independent of React. We'll add fuzzy matching separately.

<details><summary>6 previous messages</summary>

> I’ll check the current search files and the collision records, then implement the ranking tiers and test which company and match reason appear at each position.
>
> <details><summary>Created a file, edited 2 files</summary>
>
> - Wrote `./src/search/companies.test.ts` (+1 -0)
> - Wrote `./src/search/parseCompanies.ts` (+3 -1)
> - Wrote `./src/search/searchCompanies.ts` (+87 -0)
>
> </details>
>
> I found a third result for `Harbourly Electricals Private Limited`. One company has that exact current name, another has it as an exact old name, and a third has `Harbourly Electricals Pvt Ltd` as its old name. I’ll test that order and verify that each company appears only once.
>
> <details><summary>Created a file</summary>
>
> - Wrote `./src/search/searchCompanies.test.ts` (+77 -0)
>
> </details>
>
> Two tests missed valid partial results. Both Manthan and Harbourly have an `India` variant containing every query token. I’ll update the tests to verify those variants appear after the full-name matches and carry the `tokens` label.
>
> <details><summary>Edited 2 files</summary>
>
> - Wrote `./src/search/searchCompanies.test.ts` (+6 -1)
> - Wrote `./src/search/searchCompanies.ts` (+3 -6)
>
> </details>
</details>

Implemented exact and partial search in `src/search/searchCompanies.ts`, independent of React.

### Ranking priority

| Priority | Match type |
|---|---|
| 1 | Exact CIN |
| 2 | Exact current name |
| 3 | Normalized current name |
| 4 | Exact old name |
| 5 | Normalized old name |
| 6 | CIN prefix or six-digit registration suffix |
| 7–9 | Current-name prefix, substring, token matches |
| 10–12 | Old-name prefix, substring, token matches |

Each result includes `company`, `matchType`, and `matchedField` so the UI can explain its relevance.

### Search behavior

- Preserves companies with identical names.
- Returns each company once, using its strongest match.
- Supports reordered tokens without token reuse.
- Evaluates current and old names independently.
- Resolves ties alphabetically by name, state, then CIN.
- Applies no status-based ranking boost.

### Verification

| Check | Result |
|---|---|
| Unit tests | ✅ 21/21 passed |
| Actual dataset collision cases | ✅ Passed |
| Deterministic ordering | ✅ Passed |
| TypeScript compilation | ✅ Passed |
| Production build | ✅ Passed |

The tests also verify that the five exact Manthan Logistics matches rank above the additional India variant.

No fuzzy matching, UI changes, new dependencies or commits. The CSV remains unchanged.

> Let's add fuzzy matching now using token-level edit distance with adjacent transposition support.
>
> I'm thinking of allowing 0 edits for tokens up to 3 characters, 1 for 4–7 characters, and 2 for longer tokens. Make sure every query token matches and company tokens aren't reused.
>
> Keep the existing exact and partial ranking intact. Apply fuzzy matching to both current and old names.
>
> For near-full-length CIN queries, allow a maximum distance of 1 if no exact CIN exists, and identify the results as approximate matches.
>
> Add regression tests for misspellings, transpositions, unrelated queries and false positives. Also test unusually long input so it doesn't cause excessive computation.

<details><summary>4 previous messages</summary>

> I’ll check the current ranking code and tests, then add fuzzy matching as a lower tier. I’ll also bound the work for long inputs and verify that exact CINs suppress approximate results.
>
> <details><summary>Created a file, edited a file</summary>
>
> - Wrote `./src/search/fuzzy.ts` (+64 -0)
> - Wrote `./src/search/searchCompanies.ts` (+19 -7)
>
> </details>
>
> Fuzzy matches now come after all existing tiers. The token matcher can reassign an earlier match when two query words compete for the same company word. I’ll test that case alongside repeated tokens, CIN typos, and unusually long queries.
>
> <details><summary>Edited a file</summary>
>
> - Wrote `./src/search/searchCompanies.test.ts` (+47 -2)
>
> </details>
</details>

Implemented fuzzy matching using token-level Damerau-Levenshtein distance with adjacent transposition support.

### Name matching

| Query token length | Maximum edits |
|---|---:|
| 1–3 characters | 0 |
| 4–7 characters | 1 |
| 8+ characters | 2 |

- Every query token must match a distinct company token.
- Current and historical names are evaluated independently.
- Existing exact and partial ranking tiers retain priority.
- Fuzzy results include `matchType: 'fuzzy'` and the matched field.

### Company number matching

Near-full-length CINs (20–22 characters) allow one edit when no exact CIN exists. Results are labeled `matchType: 'approximate'`.

### Regression tests

| Query | Verified behavior |
|---|---|
| `Manthn Logistcs` | All seven relevant variants |
| `Logistics Manthna` | Transposition and reversed order |
| `Harbourly Electrcals` | Current and historical matches |
| `Manthan Manthn` | Rejected token reuse |
| `Manthn Logistics Banana` | Rejected unmatched token |
| `U63241UP2032PTC100000` | Approximate CIN match |
| 100,000-character input | Safely rejected |

Added query-level comparison caching and a 256-character normalized input limit to prevent excessive computation.

### Verification

- ✅ 37/37 tests passed
- ✅ TypeScript compilation passed
- ✅ Production build passed
- ✅ Existing ranking regression tests passed

The implementation remains independent of React. No new dependencies, UI changes, CSV modifications or commits.

> Let's finish the search engine by adding state and status filters. Both should work together without changing relevance ranking. An empty query should allow browsing all companies or filtering them.
>
> One edge case I noticed is that filtering out an exact CIN match shouldn't trigger approximate CIN matching.
>
> Also, check whether fuzzy results are ranked by the quality of the match within their tier. A one-edit match should generally rank above a two-edit match.
>
> Add tests for these cases and combined filters. Keep everything independent of the UI.

<details><summary>5 previous messages</summary>

> I’ll check how fuzzy ties are ordered, then add filters that preserve relevance and keep exact CIN detection independent of the filtered results.
>
> Fuzzy matches currently sort alphabetically within each tier because the matcher returns only yes or no. I’ll have it compute the lowest total edit count across valid token assignments, then use alphabetical order for ties.
>
> <details><summary>Edited 3 files</summary>
>
> - Wrote `./src/search/fuzzy.ts` (+31 -23)
> - Wrote `./src/search/searchCompanies.ts` (+42 -8)
> - Wrote `./src/search/searchCompanies.test.ts` (+58 -7)
>
> </details>
>
> All 41 tests pass. I noticed the state-filter test used a nearby CIN that differed by two characters, so it couldn’t trigger the one-edit fallback. I’ll change that fixture to a one-character difference and verify the fallback is possible when the exact record is absent.
>
> <details><summary>Edited a file</summary>
>
> - Wrote `./src/search/searchCompanies.test.ts` (+5 -2)
>
> </details>
</details>

Implemented state and status filters, empty-query browsing, and fuzzy relevance improvements.

### Search API

```typescript
searchCompanies(companies, 'Manthan Logistics', {
  state: 'Telangana',
  status: 'Active',
})
```

Both filters are optional and combine using AND logic.

### Behavior

- Empty or whitespace-only queries browse all 600 companies alphabetically.
- Filters work independently or together without changing relevance.
- Filtering out an exact CIN returns no results, even when approximate alternatives exist.
- Browse results use `matchType: 'browse'` and `matchedField: null`.

### Fuzzy ranking improvement

Previously, fuzzy matches were ordered alphabetically within their tier.

They now use the minimum total edit distance across valid one-to-one token assignments. Fewer edits rank higher, with alphabetical ordering retained for ties. Fuzzy results also expose `editDistance`.

Existing ranking tiers remain unchanged.

### Verification

| Check | Result |
|---|---|
| Unit tests | ✅ 41/41 passed |
| Combined filters | ✅ Passed |
| Empty-query browsing | ✅ Passed |
| Filtered exact CIN regression | ✅ Passed |
| Fuzzy relevance ordering | ✅ Passed |
| TypeScript and production build | ✅ Passed |

The search engine remains independent of React. No UI changes, new dependencies, CSV modifications or commits.

> Can we measure search quality using the actual dataset? Generate reproducible queries with single-character deletions, substitutions and transpositions. Measure top-1 and top-5 retrieval accuracy and search latency. Account for duplicate company names when defining correct results.
>
> Report any failures with actual examples. Don't tune the algorithm yet.

<details><summary>7 previous messages</summary>

> I’ll build a reproducible benchmark against the actual CSV, with duplicate-aware scoring and timed searches. I’ll keep the search engine unchanged and inspect misses to see why they happen.
>
> I’ll generate one deletion, substitution, and adjacent transposition for each distinct current name, old name, and CIN. Any record sharing the source name in the same field will count as correct. I’ll measure missing spaces separately, since they merge words and can behave differently from typos within a word.
>
> <details><summary>Created 2 files, edited 3 files</summary>
>
> - Wrote `./.gitignore` (+1 -0)
> - Wrote `./benchmarks/searchQuality.ts` (+106 -0)
> - Wrote `./benchmarks/vitest.config.ts` (+5 -0)
> - Wrote `./package.json` (+2 -1)
> - Wrote `./tsconfig.json` (+1 -1)
>
> </details>
>
> The first run found all 1,800 CIN targets at rank 1. Name searches were less consistent. I found 24 queries with no results and 10 where the intended name ranked sixth or seventh. I’ll verify the examples and rerun the benchmark to confirm the same queries produce the same ranks.
>
> <details><summary>Edited 2 files</summary>
>
> - Wrote `./benchmarks/searchQuality.ts` (+20 -7)
> - Wrote `./benchmarks/vitest.config.ts` (+5 -1)
>
> </details>
>
> Both runs produced identical queries, ranks, and top results. Latency varied substantially, so I’ll report both runs. I’ll also separate names from CINs in the report because perfect CIN retrieval raises the combined score.
>
> <details><summary>Created a file</summary>
>
> - Wrote `./benchmarks/README.md` (+51 -0)
>
> </details>
</details>

## Search quality benchmark

I ran **3,330 reproducible typo queries** against the actual 600-company dataset, plus 510 additional missing-space queries. I ran the benchmark twice and confirmed identical retrieval results.

The search algorithm remains unchanged.

### 1. Retrieval accuracy

| Search field | Queries | Top-1 | Top-5 |
|---|---:|---:|---:|
| Current company name | 1,272 | 71.07% | 99.45% |
| Old company name | 258 | 22.09% | 89.53% |
| Company number | 1,800 | 100% | 100% |
| **Names combined** | **1,530** | **62.81%** | **97.78%** |
| **Overall** | **3,330** | **82.91%** | **98.98%** |

The most encouraging result is that **99.45% of current-name typo queries retrieve the intended company within the first five results**. Top-1 ranking has considerably more room for improvement.

### 2. Accuracy by typo type

| Mutation | Queries | Top-1 | Top-5 |
|---|---:|---:|---:|
| Character deletion | 1,110 | 83.24% | 98.92% |
| Character substitution | 1,110 | 82.70% | 99.10% |
| Adjacent transposition | 1,110 | 82.79% | 98.92% |

All three mutation types have comparable accuracy.

### 3. Benchmark methodology

- Fixed random seed of `42`.
- All 424 distinct current names.
- All 86 distinct nonempty old names.
- All 600 unique CINs.
- One reproducible mutation of each type per source value.
- No filters applied.

**Duplicate-aware scoring:** For `Manthan Logistics Private Limited`, any of the five companies sharing that name counts as correct. Each distinct source name receives equal weight.

Historical-name queries require a company actually carrying that historical name. This evaluates whether the engine retrieves the intended historical entity.

### 4. Search latency

Measured using `performance.now()` after 100 warm-up searches, excluding CSV loading and UI rendering.

| Search field | Median latency | P95 latency |
|---|---:|---:|
| Current name | 0.40–0.69 ms | 8.81–11.29 ms |
| Old name | 0.50–0.82 ms | 10.59–20.15 ms |
| CIN | 10.18–16.32 ms | 14.56–38.20 ms |
| Overall | 9.40–11.75 ms | 12.81–31.73 ms |

Ranges reflect the two benchmark runs on your machine. CIN searches are noticeably more expensive. These measurements are from Node.js, so browser performance still needs separate verification.

## 5. Actual failure examples

### A. Additional words affecting ranking

**Query:** `Girnar Tradng Limited`

| Rank | Result |
|---|---|
| 1 | Girnar Trading India Limited |
| 2 | Girnar Trading Limited ✅ |

Both require one spelling correction. The additional `India` token incurs no penalty, so alphabetical ordering decides the winner.

### B. Short-token tolerance

**Query:** `Parvatiya Ago Private Limited`

**Expected:** Parvatiya Agro Private Limited  
**Actual:** No results.

Deleting the `r` from `Agro` produces a three-character token. Our current rules allow zero edits for three-character tokens.

This accounted for **6 top-5 failures**.

### C. Misspelled abbreviations

**Query:** `Girnar Foods vPt Ltd`

**Expected old name:** Girnar Foods Pvt Ltd  
**Actual:** No results.

The transposed `vPt` abbreviation is no longer recognized during normalization.

This category accounted for **18 top-5 failures**.

### D. Ambiguous spelling corrections

**Query:** `Zephyrus Indra Private Limited`

| Rank | Result |
|---|---|
| 1 | Zephyrus Chemicals India Private Limited |
| 6 | Zephyrus Infra Private Limited ✅ |

`Indra` is one substitution away from both `India` and `Infra`. The engine cannot distinguish the intended correction using edit distance alone.

### E. Historical-name ranking

**Query:** `Harbourly Electricals Limitd`

The intended historical-name owner, Yashodeep Foods Limited, appeared at **rank 7**.

Current-name fuzzy matches occupied the higher positions because of our explicit ranking hierarchy.

### F. Missing spaces

I tested this separately because deleting a space changes token boundaries.

**Query:** `Lotusfield HealthcarePrivate Limited`

**Expected:** Lotusfield Healthcare Private Limited  
**Actual:** No results.

| Missing-space benchmark | Result |
|---|---:|
| Queries | 510 |
| Top-1 | 2.16% |
| Top-5 | 2.16% |
| No results | 499 |

This is the largest weakness discovered. These cases are excluded from the main benchmark totals.

## 6. Failure breakdown

Of the 3,330 primary queries:

| Outcome | Queries |
|---|---:|
| Correct at rank 1 | 2,761 |
| Correct at ranks 2–5 | 535 |
| Correct at ranks 6–7 | 10 |
| No results | 24 |

The distinction is useful. Most primary benchmark failures involve ranking quality, while missing-space failures involve retrieval itself.

## 7. Reproducing the benchmark

Run:

```bash
npm run benchmark
```

I've added:

- [searchQuality.ts](benchmarks/searchQuality.ts) — deterministic query generation and measurement.
- [README.md](benchmarks/README.md) — complete baseline report and methodology.
- [results.json](benchmarks/results.json) — individual query results, ranks and timings, generated locally and gitignored.

### Verification

- ✅ Both benchmark runs produced identical retrieval results.
- ✅ All 41 existing unit tests passed.
- ✅ Production build passed.
- ✅ Original CSV unchanged.
- ✅ No search algorithm changes or new dependencies.

We now have a measurable baseline against which future ranking and matching improvements can be evaluated.

> The benchmark exposed some real weaknesses. Missing-space queries are particularly bad at 2.16%, and alphabetical tie-breaking is sometimes ranking longer names above the intended company.
>
> Let's add whitespace-insensitive matching as a fallback and prefer fewer unmatched company tokens when fuzzy edit costs are equal.
>
> For fuzzy results, I think match quality should matter more than whether the match came from a current or historical name. Keep the exact-match priorities unchanged though.
>
> Investigate the short-token and abbreviation failures too, but don't globally increase typo tolerance just to improve the benchmark. Add regression tests for false positives.
>
> Rerun the same benchmark and compare the before and after results, including latency. I want to see whether these changes actually improve search quality.

<details><summary>5 previous messages</summary>

> I’ll preserve the baseline, inspect the failed queries, and test targeted fixes for missing spaces, short words, and abbreviations. I’ll keep the benchmark generator unchanged so the before-and-after comparison uses the same queries.
>
> The fresh baseline reproduced the earlier accuracy. The 24 empty results came from two patterns: six deletions turned `Agro` into a three-letter token, and 18 edits broke `Pvt` or `Ltd` expansion. I’ll limit recovery to otherwise matching full names and keep standalone short queries strict.
>
> <details><summary>Edited 6 files</summary>
>
> - Wrote `./src/search/companies.test.ts` (+1 -0)
> - Wrote `./src/search/fuzzy.ts` (+17 -0)
> - Wrote `./src/search/normalize.ts` (+7 -0)
> - Wrote `./src/search/parseCompanies.ts` (+8 -2)
> - Wrote `./src/search/searchCompanies.ts` (+30 -17)
> - Wrote `./src/search/searchCompanies.test.ts` (+12 -6)
>
> </details>
>
> The same 3,840 queries now all retrieve a correct record in the top five. Missing-space top-1 rose from 2.16% to 88.63%, and no previous first-place hit lost its position. Latency was slightly higher in this run. I’ll add regression tests for false positives and document the remaining misses.
>
> <details><summary>Edited 2 files</summary>
>
> - Wrote `./src/search/searchCompanies.test.ts` (+43 -0)
> - Wrote `./benchmarks/README.md` (+21 -4)
> - Wrote `./src/search/searchCompanies.test.ts` (+6 -1)
>
> </details>
</details>

## Search improvements — benchmark results

The changes produced a substantial improvement in retrieval accuracy, with a modest increase in measured latency.

I reran the original benchmark before and after implementation and verified that all **3,840 generated queries were identical** across both runs.

### 1. Retrieval accuracy

| Search category | Top-1 before | Top-1 after | Top-5 before | Top-5 after |
|---|---:|---:|---:|---:|
| Current names | 71.07% | **97.33%** | 99.45% | **100%** |
| Historical names | 22.09% | **39.53%** | 89.53% | **100%** |
| Names combined | 62.81% | **87.58%** | 97.78% | **100%** |
| Company numbers | 100% | 100% | 100% | 100% |
| **Overall** | **82.91%** | **94.29%** | **98.98%** | **100%** |
| Missing spaces¹ | 2.16% | **88.63%** | 2.16% | **100%** |

¹ Measured separately from the 3,330 primary benchmark queries.

**379 additional primary queries now retrieve the intended company at rank one.** No previous first-place result lost its position.

### 2. What changed

#### Whitespace-insensitive fallback

Precomputed compact names allow matching across missing word boundaries, including joined legal abbreviations.

Examples:
- `Lotusfield HealthcarePrivate Limited`
- `ManthanLogisticsPrivateLimited`
- `Girnar Foods PvtLtd`

These results have a distinct `compact` match type. Existing exact and partial priorities remain unchanged.

#### Fuzzy ranking

Current and historical fuzzy matches now compete using the following priorities:

1. Lowest total edit distance.
2. Fewest unmatched company tokens.
3. Current name when match quality is equal.
4. Existing deterministic alphabetical tie-breakers.

#### Short-token and abbreviation recovery

The original failures included six short-token deletions and eighteen damaged abbreviations.

I added narrowly scoped recovery for otherwise matching full names. Standalone short tokens retain their existing strict tolerance.

### 3. Actual improvements

| Query | Intended result | Previous rank | New rank |
|---|---|---:|---:|
| `Girnar Tradng Limited` | Girnar Trading Limited | 2 | **1** |
| `Zephyrus Indra Private Limited` | Zephyrus Infra Private Limited | 6 | **1** |
| `Girnar Foods vPt Ltd` | Historical name | No result | **1** |
| `Parvatiya Ago Private Limited` | Parvatiya Agro Private Limited | No result | **1** |
| `Harbourly Electricals Limitd` | Historical name | 7 | **2** |

### 4. Latency comparison

Measured using fresh before-and-after runs on the same machine.

| Category | Median before | Median after | P95 before | P95 after |
|---|---:|---:|---:|---:|
| Current names | 0.51 ms | 0.63 ms | 11.42 ms | 11.77 ms |
| Historical names | 0.68 ms | 0.82 ms | 16.51 ms | 18.52 ms |
| CIN | 14.38 ms | 15.09 ms | 22.83 ms | 24.88 ms |
| **Overall** | **11.72 ms** | **12.28 ms** | **20.28 ms** | **22.05 ms** |
| Missing spaces | 0.31 ms | 0.40 ms | 12.66 ms | 12.44 ms |

The overall median increased by 0.56 ms. Given the variation between previous benchmark runs, some of this difference may reflect system load.

### 5. Remaining limitations

**Historical-name accuracy remains the main weakness.** Although every historical target appears within the top five in this benchmark, only 39.53% appear first.

For example, `Girnar Food Pvt Ltd` still returns a current-name token match before the intended historical fuzzy match. This follows the existing partial-match priorities.

Also, 100% top-five accuracy applies to this generated benchmark. It doesn't establish perfect relevance for arbitrary user queries or measure the overall false-positive rate.

### 6. Verification

- ✅ 54/54 unit tests passed, up from 41.
- ✅ False-positive regression tests passed.
- ✅ Exact-match priorities preserved.
- ✅ TypeScript and production build passed.
- ✅ Benchmark generator unchanged.
- ✅ No new dependencies or CSV modifications.

The full comparison is documented in [benchmarks/README.md](benchmarks/README.md). Individual measurements are available in [results.json](benchmarks/results.json).

Reproduce with:

```bash
npm run benchmark
```

**My assessment:** These improvements are worth keeping. The largest gains came from addressing specific matching and ranking weaknesses while preserving the existing typo tolerance rules.

No UI changes or commits were made.

> I'm happy with the search engine now. Let's build the UI around it without changing the matching algorithm.
>
> I want a clean, professional company search page for CAs, lawyers and business owners. Use a light slate and white theme with restrained blue accents, good typography and compact, readable results. 
>
> Include instant search, state and status filters, result count and pagination. Show the CIN, state, status, incorporation date and paid-up capital so similar companies are easy to distinguish.
>
> Clearly explain historical-name and approximate CIN matches. Handle empty queries, no results and very long inputs properly. Include copy CIN functionality.
>
> Make it responsive and accessible, particularly on mobile. Use our existing search module and keep the React components reasonably modular. Avoid unnecessary animations, generic dashboards or fake data.
>
> Let's build the first working version and then review it visually.
>
> User context
>
> Images:
> - `data:image/png;base64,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`

<details><summary>10 previous messages</summary>

> I’ll build the page around the existing search API and your reference, then review it at desktop and mobile sizes. I’ll check the search, filters, pagination, match explanations, and copy behavior without changing the engine.
>
> I’ll follow the reference’s white header, slate background, and card layout. Each card will show the full incorporation date and paid-up capital in Indian rupee formatting. The empty search will open on an alphabetical list of all 600 companies.
>
> <details><summary>Created 3 files, edited 2 files</summary>
>
> - Wrote `./index.html` (+1 -1)
> - Wrote `./src/CompanyCard.tsx` (+72 -0)
> - Wrote `./src/CompanySearch.tsx` (+152 -0)
> - Wrote `./src/Pagination.tsx` (+31 -0)
> - Wrote `./src/main.tsx` (+2 -1)
>
> </details>
>
> The page now uses the existing search results and match labels. I’ve added ten results per page, filter and query resets, and a clear warning for approximate CINs. I’ll style the desktop and mobile layouts next, then check them in Chrome.
>
> <details><summary>Edited a file</summary>
>
> - Wrote `./src/styles.css` (+165 -0)
>
> </details>
>
> The build passes, and the dev server is running at [localhost:5173](http://127.0.0.1:5173/). I’ll inspect screenshots and test the controls in Chrome, including narrow screens, long company names, and the clipboard interaction.
>
> The first screenshots showed two alignment issues. On desktop, dates and capital amounts shifted with the length of each state name. On mobile, status badges sometimes dropped below the title. I’ll align the desktop facts in columns and give badges a consistent position on phones.
>
> <details><summary>Created a file, edited 3 files</summary>
>
> - Wrote `./index.html` (+1 -0)
> - Wrote `./public/filesure.svg` (+4 -0)
> - Wrote `./src/CompanySearch.tsx` (+2 -2)
> - Wrote `./src/styles.css` (+21 -8)
>
> </details>
>
> Chrome checks passed for combined filters, pagination, copying the CIN, match explanations, and a 5,000-character query. At 320 px, the status filter shortened “Under Liquidation.” I’ll stack the filters at that width and verify keyboard navigation and the clipboard fallback.
>
> <details><summary>Edited 3 files</summary>
>
> - Wrote `./src/CompanyCard.tsx` (+1 -1)
> - Wrote `./src/CompanySearch.tsx` (+2 -2)
> - Wrote `./src/styles.css` (+1 -2)
>
> </details>
</details>

The first working UI is ready for review.

**[Open FileSure locally](http://127.0.0.1:5173/)** — the development server is running.

### Implemented

- Light slate and white design with restrained blue accents.
- Instant search, state and status filters.
- Result counts and pagination with 10 companies per page.
- Company cards displaying CIN, status, state, incorporation date and Indian-formatted paid-up capital.
- Copy CIN with confirmation and clipboard failure handling.
- Historical-name explanations and approximate CIN warnings.
- Empty search, no-results and excessively long input handling.

### Visual review

[Desktop preview](~/AppData/Local/Temp/filesure-fuzzyDesktop.png) · [Mobile preview](~/AppData/Local/Temp/filesure-fuzzy.png)

I reviewed the interface in Chrome from 320px to 1320px wide and refined the spacing, metadata alignment and mobile filters.

### Verification

| Check | Result |
|---|---|
| Existing unit tests | ✅ 54/54 passed |
| Production build | ✅ Passed |
| Search, filters and pagination | ✅ Passed |
| Clipboard and keyboard interactions | ✅ Passed |
| Responsive layout | ✅ Passed |
| Search algorithm and CSV | ✅ Unchanged |

No additional dependencies or commits were introduced.

For the visual review, try `Manthn Logistcs`, `Aarohan Foods Pvt Ltd` and `U63241UP2023PTC100001` to see the different matching states.

> The first UI looks good. Looking at the desktop screenshot, I think the result cards could be slightly more compact so users can compare more companies at once.
>
> The blue company names also look clickable. If they aren't links, let's change that.
>
> Add a subtle explanation when approximate name matches are shown, useful clickable example searches when the input is empty, and a clear indication that this is a demonstration dataset.
>
> Check the mobile layout, filter reset and no-results state again. Keep the current visual direction and don't change the search algorithm.

<details><summary>5 previous messages</summary>

> I’ll tighten the cards, switch company names to dark text, and add clickable examples, a demo-data label, and a short explanation for approximate name matches. Then I’ll recheck mobile layouts, filter resets, and no-results behavior in Chrome.
>
> <details><summary>Edited 3 files</summary>
>
> - Wrote `./src/CompanyCard.tsx` (+5 -2)
> - Wrote `./src/CompanySearch.tsx` (+38 -18)
> - Wrote `./src/styles.css` (+41 -11)
>
> </details>
>
> The new examples use real names and a CIN from the CSV. When filters are active, the examples come from the filtered results so they still lead somewhere. I’ll check that clearing filters keeps the query and returns to page one.
>
> <details><summary>Edited 2 files</summary>
>
> - Wrote `./src/CompanySearch.tsx` (+5 -4)
> - Wrote `./src/CompanySearch.tsx` (+7 -5)
> - Wrote `./src/styles.css` (+11 -5)
>
> </details>
>
> The desktop cards now measure 112 px tall, and four complete cards fit in the reviewed viewport. I also noticed the filtered no-results screen had two identical actions. “Clear filters” now preserves the query, while “Reset search” clears everything. I’ll verify both paths.
</details>

Updated the UI while preserving the existing visual direction.

**[Open FileSure locally](http://127.0.0.1:5173/)**

### Improvements

- More compact desktop cards, reduced from 130px to 112px.
- Dark slate company names to avoid implying clickable links.
- Subtle explanations for approximate name matches.
- Clickable example searches using actual dataset records.
- **Demo dataset** badge in the header.
- Improved filter clearing and no-results recovery.

### Updated previews

[Desktop](~/AppData/Local/Temp/filesure-desktop.png) · [Mobile](~/AppData/Local/Temp/filesure-mobile.png) · [Fuzzy results](~/AppData/Local/Temp/filesure-fuzzyDesktop.png) · [No results](~/AppData/Local/Temp/filesure-noresults.png)

### Verification

- ✅ Mobile layouts checked down to 320px.
- ✅ Example searches, filter resets and pagination verified.
- ✅ No-results recovery verified.
- ✅ All 54 tests passed.
- ✅ Production build passed.
- ✅ Search algorithm and CSV unchanged.

No new dependencies or commits.

> Before deployment, let's review the entire application against FileSure's original requirements.
>
> Check search correctness, ranking, filters, edge cases, accessibility, responsive layouts and code maintainability. Also look for unnecessary complexity, production build issues and things that might fail automated evaluation.
>
> Try to break the application using actual examples from the dataset. Report reproducible issues with their severity and suggested fixes. Don't modify anything until we've reviewed the findings.

<details><summary>3 previous messages</summary>

> I’ll look for the original assignment brief, inspect the code, and try to reproduce failures against the CSV and running UI. I’ll keep the workspace read-only and avoid commands that regenerate build or benchmark files.
>
> I couldn’t find the original assignment brief in the repository or its Git history. I’ll use the requirements we’ve discussed and flag anything that depends on the missing brief. I’ll also test the existing production bundle directly, so this review won’t overwrite `dist`.
>
> All 600 CINs and registration suffixes resolved correctly, and the combined filters preserved ranking in 280 checks. I found a gap the full-name benchmark misses: joining the first two words without a legal suffix returned zero results for all 260 distinct pairs. I’m checking mixed typos and partial words, plus how the production UI announces approximate matches.
</details>

# FileSure — Pre-deployment review

**Verdict: The application is in good shape, but I would address a few issues before submission.**

I reviewed the search engine, React components, production bundle, automated tests, accessibility and responsive layouts. I also ran additional adversarial queries against the actual dataset.

I couldn't locate FileSure's original assignment brief in the repository or its Git history, so this review uses the requirements established in our conversation. Assignment-specific deliverables outside those requirements remain unverified.

**No project files were modified.**

## 1. Overall assessment

| Area | Assessment |
|---|---|
| Exact company name search | ✅ Pass |
| Exact and approximate CIN search | ✅ Pass, with one edge case |
| Duplicate company handling | ✅ Pass |
| Historical names | ✅ Pass |
| Typo tolerance | ⚠️ Partial-query weaknesses |
| Ranking | ⚠️ Some surprising ordering |
| State and status filters | ✅ Pass |
| Pagination | ✅ Pass |
| Empty and long inputs | ✅ Pass |
| Responsive layouts | ✅ Pass at normal text sizes |
| Accessibility | ⚠️ Improvements needed |
| Performance | ⚠️ Avoidable computation |
| Production build | ✅ Pass |
| Code maintainability | ✅ Good overall |
| Submission documentation | ❌ Missing |

---

## 2. Additional dataset testing

I went beyond the existing 54 unit tests and programmatically checked the following.

| Test | Result |
|---|---:|
| Exact CIN retrieved correctly | 600/600 |
| Six-digit registration suffix retrieved correctly | 600/600 |
| Distinct current names retrieved at rank one | 424/424 |
| Distinct historical names retrieved within top five | 86/86 |
| Duplicate current-name records preserved | All |
| Duplicate historical-name records preserved | All |
| Combined filter and ranking consistency checks | 280/280 |
| Invalid incorporation dates | 0 |
| Existing automated tests | 54/54 |

The fundamentals are solid. The most interesting failures occurred when simulating how someone actually types into an instant search box.

---

# 3. Search correctness and ranking issues

## Issue 1 — Missing-space matching fails for partial company names

**Severity: High**

This is the biggest search weakness I found.

| Query | Results |
|---|---:|
| `Manthan Logistics` | 7 |
| `ManthanLogistics` | 0 |
| `ManthanLogistics Pvt Ltd` | 5 |
| `Chandika Textiles` | 5 |
| `ChandikaTextiles` | 0 |
| `EverlineFoods` | 0 |

I generated queries by joining the first two words of every distinct normalized company-name pair.

**All 260 of those queries returned zero results.**

This exposes an important limitation in the earlier benchmark. Its missing-space tests used complete company names, including their legal suffixes.

### Root cause

[searchCompanies.ts:105](src/search/searchCompanies.ts#L105)

```typescript
if (name.compact === compact) return 'compact'
```

Whitespace-insensitive matching currently requires complete equality.

### Suggested fix

Support compact prefix matching with an appropriate minimum query length. Keep it below conventional exact and partial matches.

Add negative tests to ensure short, unrelated character sequences don't generate excessive results.

---

## Issue 2 — Typo tolerance breaks while the user is still typing

**Severity: High**

Try entering this query one character at a time.

| Input | Results |
|---|---:|
| `Manthn` | 33 |
| `Manthn L` | 0 |
| `Manthn Lo` | 0 |
| `Manthn Log` | 0 |
| `Manthn Logist` | 0 |
| `Manthn Logistics` | 7 |

The results disappear as the user starts typing the second word, then reappear when they finish.

I reproduced this pattern across all 260 distinct first-two-word combinations by deleting the third character of the first word and entering three characters of the second.

**All 260 mixed typo-and-prefix queries returned zero results.**

### Root cause

[searchCompanies.ts:98–105](src/search/searchCompanies.ts#L98) and [fuzzy.ts:52–88](src/search/fuzzy.ts#L52)

The engine supports:

- Exact token prefixes.
- Fuzzy complete tokens.

It doesn't combine the two within the same query.

### Suggested fix

Allow the final in-progress query token to match a company-token prefix while earlier tokens use normal fuzzy matching.

Preserve the existing one-to-one token assignment and edit thresholds.

This is especially valuable for an instant-search interface.

---

## Issue 3 — A single `U` returns the entire dataset

**Severity: Medium**

Search for `U`.

The application displays:

> 600 matching companies

The first result is `Aarohan Agro Limited`.

The first company whose name actually starts with U appears at **rank 469**.

Typing `Ud` immediately reduces the result count to 34.

### Root cause

[searchCompanies.ts:113](src/search/searchCompanies.ts#L113)

Every company number starts with U, and CIN prefixes have higher priority than company name prefixes.

### Suggested fix

Require a more distinctive identifier prefix before activating CIN prefix matching, such as a letter followed by a digit.

This would preserve useful queries such as `U632` while preventing identifier matches from overwhelming ordinary name searches.

Whether single-character CIN searches are explicitly required should be checked against the assignment brief.

---

## Issue 4 — Shorter company names still lose some partial-match ties

**Severity: Medium**

Search for `Manthan Logistics`.

Current ordering begins with:

1. Manthan Logistics India Private Limited
2. Manthan Logistics Limited
3. Manthan Logistics Private Limited

Similarly, `Chandika Textiles` returns companies containing `India` above companies without it.

The earlier improvement that prefers fewer unmatched words applies exclusively to fuzzy matches.

### Suggested fix

Consider applying unmatched-token count as a tie-breaker within appropriate prefix and token-match tiers.

Keep exact-match priority and duplicate ordering unchanged.

This is a relevance improvement rather than an outright correctness failure.

---

## Issue 5 — A truncated CIN can appear without a match explanation

**Severity: Medium**

| Query | Behavior |
|---|---|
| `U63241UP2023PTC100000` | Exact match |
| `U63241UP2023PTC100001` | Approximate match warning |
| `U63241UP2023PTC10000` | Prefix match without warning |

The third query is missing the final digit.

It returns Chandika Textiles Private Limited, but visually resembles an exact CIN lookup.

The engine is following our agreed prefix-priority rule. The weakness is in how the UI communicates the match.

### Suggested fix

Display a subtle **CIN prefix match** explanation for near-complete identifiers, especially when only one result exists.

This requires no algorithm change.

---

# 4. Performance and unnecessary complexity

## Issue 6 — Ordinary company names trigger expensive CIN matching

**Severity: Medium**

I measured queries around the identifier-length threshold using repeated warm searches.

| Query | Characters excluding spaces | Median latency |
|---|---:|---:|
| `Chandika Textiles Ind` | 19 | 0.78 ms |
| `Chandika Textiles Indi` | 20 | 15.88 ms |
| `Chandika Textiles India` | 21 | 18.83 ms |
| `U63241UP2023PTC100001` | 21 | 17.74 ms |
| `U63241UP2023PTC100000` | 21 | 0.01 ms |

Adding a single character to an ordinary company name caused a roughly twentyfold increase in measured search time.

### Root cause

[fuzzy.ts:31–33](src/search/fuzzy.ts#L31)

Approximate CIN matching checks the normalized input length. Consequently, any name containing 20–22 non-whitespace characters can trigger edit-distance calculations against all 600 identifiers.

### Suggested fix

- Determine whether a query plausibly resembles a CIN before attempting identifier corrections.
- Preserve support for a mistyped character in an otherwise valid CIN.
- Consider a specialized distance-one comparison for identifiers.

The existing implementation is still usable for 600 records. This is an inexpensive optimization opportunity.

---

## Issue 7 — The fuzzy assignment algorithm can grow combinatorially

**Severity: Low**

[fuzzy.ts:67–88](src/search/fuzzy.ts#L67)

The recursive assignment explores competing token combinations.

For this dataset, names are short and the implementation prunes impossible assignments effectively. I didn't reproduce a practical performance problem from the assignment logic itself.

### Recommendation

Keep the current implementation unless additional measurements demonstrate a problem. Document the short-name assumption.

I would avoid adding Fuse.js, a search backend, an assignment library or a Web Worker at this stage.

---

# 5. Accessibility and UI review

I tested the existing production bundle in headless Chrome, including mobile viewport emulation and accessibility-tree inspection.

## Issue 8 — Approximate CIN warnings aren't announced automatically

**Severity: Medium**

Reproduction:

1. Search `U63241UP2023PTC100000`.
2. Change the last digit to `1`.
3. Inspect the accessibility tree.

Both searches announce the same result-count heading:

> 1 matching company

The approximate CIN warning is visible but isn't included in a live region. A screen-reader user may miss that the match changed from exact to approximate.

### Suggested fix

Include significant match changes in a concise accessible status message, for example:

> One approximate CIN match. Verify the company number.

Avoid announcing every result card after each keystroke.

---

## Issue 9 — Pagination removes the visible focus indicator

**Severity: Medium**

Reproduction:

1. Navigate to the Next page button using the keyboard.
2. Activate it.
3. Focus moves to the results heading.
4. The heading has no visible focus indicator.

Confirmed in Chrome.

[styles.css:109](src/styles.css#L109)

```css
h2:focus { outline: none }
```

### Suggested fix

Provide a subtle visible focus indicator for the programmatically focused results heading, particularly during keyboard navigation.

---

## Issue 10 — Mobile filter labels can become clipped with enlarged text

**Severity: Low–Medium**

Normal mobile widths from 320px through 425px passed the horizontal-overflow checks.

At a 390px viewport with text increased to 150%, I found:

- Available status text width: approximately 133px.
- Required width for `Under Liquidation`: approximately 172px.

The selected status becomes truncated.

### Suggested fix

Allow filters to stack based on minimum content width or font-relative breakpoints, instead of relying entirely on fixed viewport widths.

### Other UI behavior verified

| Interaction | Result |
|---|---|
| Empty search browsing | ✅ |
| Combined state and status filters | ✅ |
| Clear filters preserves query | ✅ |
| Reset search restores 600 companies | ✅ |
| Pagination resets after filter changes | ✅ |
| No-results state | ✅ |
| 10,000-character input | ✅ |
| Historical-name explanation | ✅ |
| Approximate CIN visual warning | ✅ |
| Accessible search and filter names | ✅ |
| Normal mobile horizontal overflow | ✅ |

I wouldn't redesign the interface. The current visual direction is appropriate for the intended audience.

---

# 6. Production build and automated evaluation

## Issue 11 — No root README

**Severity: High for submission**

The repository contains [benchmarks/README.md](benchmarks/README.md), but no root-level `README.md`.

An evaluator cloning the repository currently has to inspect `package.json` and source code to understand the application.

### Suggested fix

Add a concise README covering:

- Problem statement.
- Local setup and supported Node version.
- Development, test and production build commands.
- Architecture and client-side search rationale.
- Ranking priorities and typo tolerance.
- Dataset assumptions and duplicate handling.
- Benchmark results and limitations.
- Deployment URL once available.

The README is also an opportunity to explain the engineering decisions behind the implementation.

---

## Issue 12 — Runtime compatibility is undocumented

**Severity: Medium**

The installed Node.js version is `23.5.0`.

The locked Vitest version declares support for:

```text
^20.0.0 || ^22.0.0 || >=24.0.0
```

The tests pass locally, but Node 23 falls outside that declared range.

### Suggested fix

Standardize on Node.js 24 LTS and document it through an appropriate version file and README.

Then verify a clean installation using:

```bash
npm ci
npm test
npm run build
```

I deliberately avoided reinstalling dependencies during this review to preserve your workspace.

---

## Issue 13 — Deployment under a subdirectory may fail

**Severity: Medium, conditional on hosting**

The generated production HTML references assets using root-relative paths:

```html
/assets/index-CGahK6BG.js
/assets/index-BkXDLWNx.css
/filesure.svg
```

This is appropriate when deploying to the domain root.

A deployment under a path such as `/FileSure/` could request assets from the wrong location.

### Suggested fix

Configure Vite's `base` to match the chosen deployment location if using subdirectory hosting.

No change is necessary for a normal root-domain deployment.

---

## Issue 14 — Automated tests don't currently cover the UI

**Severity: Medium**

All 54 existing tests pass, but they are concentrated in the search and data-processing modules.

There are no committed automated browser or React interaction tests covering:

- Search input behavior.
- Combined filters.
- Filter resets.
- Pagination.
- Clipboard interactions.
- Match explanations.
- No-results recovery.

These interactions have been checked manually and through temporary browser automation, but future regressions wouldn't be caught by `npm test`.

### Suggested fix

Add a small integration test suite covering the critical user journeys. Avoid introducing a large testing framework solely to increase the test count.

---

## 7. Code maintainability

### Decisions I would retain

- React-independent search engine.
- Static CSV and client-side preprocessing.
- Explicit ranking tiers.
- Separate name and CIN normalization.
- Status-neutral ranking.
- Deterministic ordering.
- Existing TypeScript strictness.
- Reproducible benchmark with duplicate-aware scoring.
- Current component structure.

### Minor improvements

| Area | Recommendation |
|---|---|
| Search length | Centralize the duplicated 256-character limit. |
| Ranking | Document why each tier takes precedence. |
| CSV validation | Validate dates and capital values before formatting if the dataset may change. |
| Tailwind | Review whether its dependency is justified given the mostly handwritten CSS. |
| Benchmark | Add partial-query, mixed-error and negative-query scenarios. |
| Deployment | Document that the complete dataset is publicly available in the client bundle. |

None of these require a major architectural change.

---

# 8. Recommended priorities before deployment

| Priority | Improvement | Severity |
|---|---|---|
| 1 | Support whitespace-insensitive partial queries | High |
| 2 | Support mixed fuzzy and prefix token queries | High |
| 3 | Add submission README | High |
| 4 | Prevent ordinary names from triggering CIN edit distance | Medium |
| 5 | Improve ambiguous CIN prefix handling | Medium |
| 6 | Improve partial-match tie-breaking | Medium |
| 7 | Address accessibility findings | Medium |
| 8 | Standardize Node.js and verify clean installation | Medium |
| 9 | Add essential UI integration tests | Medium |
| 10 | Improve enlarged-text mobile layout | Low–Medium |

## Final verification

| Check | Result |
|---|---|
| TypeScript compilation | ✅ Passed |
| Existing unit tests | ✅ 54/54 |
| In-memory production build | ✅ Passed |
| Existing production bundle in Chrome | ✅ Passed |
| Original CSV checksum | ✅ Unchanged |
| Git working tree | ✅ Clean |

**My recommendation:** Fix the two search gaps first. They are particularly likely to surface during a live demonstration or an evaluator's exploratory testing. Then address accessibility, documentation and deployment readiness.

The application doesn't need a rewrite. Its architecture is sound, and the remaining work is focused.

**No files were changed, dependencies installed, commits created or deployments performed.**

> The partial-query failures are concerning since this is an instant search interface. Let's fix those first.
>
> Support compact prefix matching for queries like ManthanLogistics and allow the final incomplete token to match a prefix when earlier tokens contain typos.
>
> I also agree that CIN matching needs a format check. Searching U shouldn't return all 600 records, and ordinary company names shouldn't trigger expensive CIN comparisons. Make sure valid one-edit CIN typo searches still work.
>
> Improve partial-name tie-breaking using unmatched token count within the same ranking tier.
>
> Add regression tests for these issues and rerun the original benchmark. Also measure the 260 missing-space partial queries and 260 mixed typo-prefix queries separately. Check for new false positives and avoid changing the overall architecture.

<details><summary>8 previous messages</summary>

> I’ll rerun the original benchmark before changing the engine, then compare the same queries afterward. I’ll also measure both 260-query sets separately and check whether the new rules introduce unrelated results.
>
> <details><summary>Edited a file, ran 3 commands</summary>
>
> - Ran `git status --short; Get-Content src/search/searchCompanies.ts,src/search/fuzzy.ts,benchmarks/searchQuality.ts; Get-Content src/search/searchCompanies.test.ts | Select-Object -First 102`
> - Wrote `./benchmarks/searchQuality.ts` (+32 -2)
> - Ran `node node_modules/vitest/vitest.mjs run --config benchmarks/vitest.config.ts --configLoader runner --no-cache`
> - Ran `node -e "const {summary,rows,partial}=require('./benchmarks/results.json');console.log(JSON.stringify({summary,sig:require('crypto').createHash('sha256').update(JSON.stringify([...rows,...partial].map(({query,source})=>[query,source]))).digest('hex'),rank:rows.map(r=>r.rank),counts:rows.map(r=>r.count),extra:partial.filter(r=>r.otherPairs.length).slice(0,4),unexpected:partial.filter(r=>r.otherPairs.length).length}))"`
>
> </details>
>
> The baseline reproduced both failures at 0/260. I’ll keep the seeded benchmark intact and add the partial-query sets separately. For CINs, I’ll check the letter-and-digit pattern with room for one edit, so a missing character or a digit typed in place of a letter can still match.
>
> <details><summary>Edited 2 files, ran 4 commands</summary>
>
> - Wrote `./src/search/fuzzy.ts` (+19 -2)
> - Wrote `./src/search/searchCompanies.ts` (+35 -12)
> - Ran `node node_modules/vitest/vitest.mjs run --config benchmarks/vitest.config.ts --configLoader runner --no-cache; node node_modules/vitest/vitest.mjs run --no-cache --configLoader runner; .\node_modules\.bin\tsc.cmd --noEmit`
> - Ran `node -e "const {summary,rows,partial}=require('./benchmarks/results.json');console.log(JSON.stringify({summary,sig:require('crypto').createHash('sha256').update(JSON.stringify([...rows,...partial].map(({query,source})=>[query,source]))).digest('hex'),rank:rows.map(r=>r.rank),counts:rows.map(r=>r.count),extra:partial.filter(r=>r.otherPairs.length).slice(0,4),unexpected:partial.filter(r=>r.otherPairs.length).length}))"`
> - Ran `node -e "const {partial}=require('./benchmarks/results.json');console.log(partial.filter(r=>r.rank>1).map(r=>[r.source,r.query,r.rank,r.count]))"`
> - Ran `@'
> const ts=require('typescript'),fs=require('fs')
> require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f)
> const {searchCompanies}=require('./src/search/searchCompanies.ts'),{parseCompanies}=require('./src/search/parseCompanies.ts')
> const companies=parseCompanies(fs.readFileSync('data/companies.csv','utf8'))
> const search=q=>searchCompanies(companies,q)
> for(const q of ['U','U6','Manthan Log','Manthn L','Manthn Lo','Manthn Log','ManthanLogistics','Ginar Foo','manthn priv','Man than','m a n t','a a r o','manthn man','Manthn In','Logistcs Man','Manthan Logistics l','Manthan Logistics Ltd','Manthan Logi Pvt','ManthanLogis Pri','Manthan Manth','ManthanLogisticsXYZ','Manthn Soft','HarbourlyElect','U63241UP2023PTC1001']){const r=search(q);console.log(q,r.length,r.slice(0,2).map(x=>x.company.original.name+' | '+x.matchedField+' '+x.matchType))}
> '@ | node`
>
> </details>
>
> Both partial sets now reach 100% top-five retrieval. Joined prefixes rank first in all 260 cases. For 12 mixed queries, a shorter historical name ranks above the intended current name, consistent with the existing fuzzy ranking rule. I also found that `m a n t` matched 33 companies, so I’ll tighten compact prefixes to require a genuine join across company words.
>
> <details><summary>Edited 2 files, ran 6 commands</summary>
>
> - Wrote `./src/search/searchCompanies.ts` (+31 -35)
> - Wrote `./src/search/searchCompanies.test.ts` (+57 -1)
> - Ran `node node_modules/vitest/vitest.mjs run --no-cache --configLoader runner; .\node_modules\.bin\tsc.cmd --noEmit`
> - Ran `node node_modules/vitest/vitest.mjs run --config benchmarks/vitest.config.ts --configLoader runner --no-cache`
> - Ran `node -e "const {summary,rows,partial}=require('./benchmarks/results.json');console.log(JSON.stringify({summary,sig:require('crypto').createHash('sha256').update(JSON.stringify([...rows,...partial].map(({query,source})=>[query,source]))).digest('hex'),rank:rows.map(r=>r.rank),counts:rows.map(r=>r.count),extra:partial.filter(r=>r.otherPairs.length).slice(0,4),unexpected:partial.filter(r=>r.otherPairs.length).length}))"`
> - Ran `@'
> const ts=require('typescript'),fs=require('fs')
> require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f)
> const {searchCompanies}=require('./src/search/searchCompanies.ts'),{parseCompanies}=require('./src/search/parseCompanies.ts')
> const companies=parseCompanies(fs.readFileSync('data/companies.csv','utf8'))
> const search=q=>searchCompanies(companies,q)
>
> const {rows,partial}=require('./benchmarks/results.json')
> const original= require.extensions['.ts']
> const {execFileSync}=require('child_process')
> for(const f of ['searchCompanies','fuzzy'])delete require.cache[require.resolve('./src/search/'+f+'.ts')]
> require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(execFileSync("git",['show','HEAD:src/search/'+require('path').basename(f)],{encoding:'utf8'}),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f)
> const before=require('./src/search/searchCompanies.ts').searchCompanies
> let added=0,dropped=0
> for(const {query} of rows){
> const r=new Set(before(companies,query).map(t=>t.company))
> for(const {company} of search(query))if(!r.delete(company))added++
> dropped+=r.size
> }
> console.log({added,dropped})
> '@ | node`
> - Ran `@'
> const ts=require('typescript'),fs=require('fs')
> require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f)
> const {searchCompanies}=require('./src/search/searchCompanies.ts'),{parseCompanies}=require('./src/search/parseCompanies.ts')
> const companies=parseCompanies(fs.readFileSync('data/companies.csv','utf8'))
> const search=q=>searchCompanies(companies,q)
> const {partial}=require('./benchmarks/results.json'); const queries=partial.map(({kind,query,source})=>kind==='joined prefix'?query+'zzz':query.split(' ')[0]+' '+source.slice(0,3)); console.log('neg',queries.length,new Set(queries).size,queries.filter(q=>search(q).length).slice(0,10))
> for(const q of ['Chandika Textiles Ind','Chandika Textiles Indi','Chandika Textiles India','U63241UP2023PTC100001']){let t=[];for(let i=0;i<40;i++){const s=performance.now();search(q);t.push(performance.now()-s)}console.log(q,t.sort((a,b)=>a-b)[20])}
> '@ | node`
> - Ran `@'
> const ts=require('typescript'),fs=require('fs')
> require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f)
> const {searchCompanies}=require('./src/search/searchCompanies.ts'),{parseCompanies}=require('./src/search/parseCompanies.ts')
> const companies=parseCompanies(fs.readFileSync('data/companies.csv','utf8'))
> const search=q=>searchCompanies(companies,q)
> const {partial}=require('./benchmarks/results.json'); const neg=new Set(partial.map(({kind,query,source})=>kind==='joined prefix'?query+'zzz':query.split(' ')[0]+' '+source.split(' ')[0].slice(0,-1)));console.log(neg.size,[...neg].filter(q=>search(q).length));console.log(search('inrayani ind').map(r=>r.company.original.name).slice(0,5));console.log(search('Manthn L').map(r=>r.company.original.name).slice(0,3));
> '@ | node`
>
> </details>
>
> The original 3,840 queries returned exactly the same companies as before, with 13 more targets ranked first. I also checked 285 negative queries. None returned a result. Very short prefixes remain ambiguous: `Manthn L` can match “Limited” as well as “Logistics,” while `Manthn Lo` narrows to the seven Logistics records.
>
> <details><summary>Edited 2 files, ran a command</summary>
>
> - Wrote `./benchmarks/README.md` (+32 -1)
> - Wrote `./src/search/searchCompanies.test.ts` (+11 -0)
> - Ran `node node_modules/vitest/vitest.mjs run --no-cache --configLoader runner; .\node_modules\.bin\tsc.cmd --noEmit; node node_modules/vite/bin/vite.js build --configLoader runner; git diff --check; git status --short`
>
> </details>
</details>

Implemented the partial-search improvements without changing the overall architecture or UI.

## 1. Search behavior

| Query | Before | After |
|---|---:|---:|
| `ManthanLogistics` | 0 | 7 |
| `Manthn Log` | 0 | 7 |
| `Manthn Lo` | 0 | 7 |
| `U` | 600 | 205 name matches |
| `U632` | 2 | 2 |

Partial matches now prefer fewer unmatched company tokens within the same ranking tier.

CIN matching also checks the identifier structure before attempting approximate matching, while preserving single-character insertions, deletions, substitutions and transpositions.

## 2. New partial-query benchmarks

| Benchmark | Queries | Top-1 before | Top-1 after | Top-5 after |
|---|---:|---:|---:|---:|
| Missing-space partial names | 260 | 0% | **100%** | **100%** |
| Mixed typo and prefix | 260 | 0% | **95.38%** | **100%** |

All 520 queries retrieved the intended company within their first five results.

The remaining 12 first-place misses involved historical names ranking ahead of current names because they had fewer unmatched tokens.

## 3. Original benchmark comparison

The original 3,840 queries were preserved unchanged.

| Category | Top-1 before | Top-1 after | Top-5 after |
|---|---:|---:|---:|
| Current names | 97.33% | **98.35%** | 100% |
| Historical names | 39.53% | 39.53% | 100% |
| CINs | 100% | 100% | 100% |
| Overall primary benchmark | 94.29% | **94.68%** | 100% |
| Full-name missing spaces | 88.63% | 88.63% | 100% |

**13 additional queries reached rank one. No previous first-place hit was lost.**

## 4. Performance improvements

The CIN optimization produced a substantial improvement.

| Category | Median before | Median after | P95 before | P95 after |
|---|---:|---:|---:|---:|
| Current names | 0.43 ms | 0.35 ms | 9.08 ms | 0.70 ms |
| Historical names | 0.48 ms | 0.38 ms | 10.36 ms | 0.69 ms |
| CINs | 9.99 ms | **0.32 ms** | 12.87 ms | **0.68 ms** |
| Overall | 9.37 ms | **0.33 ms** | 11.20 ms | **0.69 ms** |

Approximate CIN matching now uses a specialized single-edit comparison instead of allocating a complete edit-distance matrix for every identifier.

These are local Node.js measurements from fresh before-and-after runs.

## 5. False-positive checks

- **285 negative queries** tested successfully.
- No companies added or removed from the original 3,840 benchmark result sets.
- No unrelated company-name pairs returned across the 520 new partial queries, accounting for historical names.
- Token reuse and cross-field matching remain prohibited.

One remaining ambiguity is `Manthn L`, which can match both Logistics and Limited. Typing `Manthn Lo` narrows the results to the seven Logistics companies.

## 6. Verification

| Check | Result |
|---|---|
| Unit tests | ✅ 70/70 passed |
| Original benchmark | ✅ No retrieval regressions |
| New partial benchmarks | ✅ 520/520 top-five |
| TypeScript compilation | ✅ Passed |
| Production build | ✅ Passed |
| CSV and UI | ✅ Unchanged |

Updated the [benchmark report](benchmarks/README.md) and [benchmark generator](benchmarks/searchQuality.ts) so these measurements remain reproducible through `npm run benchmark`.

No new dependencies or commits were introduced.

> I'm satisfied with the search engine now. Let's address the remaining accessibility issues from your review.
>
> Make the distinction between exact, partial and approximate CIN matches clear, including for screen-reader users. Fix the pagination focus indicator and mobile filter clipping when text is enlarged.
>
> Also centralize the duplicated query-length limit so the UI and search engine stay consistent.
>
> Verify these changes in the browser using keyboard navigation and mobile viewports. Keep the existing design and avoid further search algorithm changes.

<details><summary>9 previous messages</summary>

> I’ll check the current UI and query-length handling, then update the CIN explanations, pagination focus, and filter layout. I’ll verify them in Chrome with keyboard navigation, enlarged text, and the accessibility tree.
>
> <details><summary>Ran 2 commands</summary>
>
> - Ran `git status --short; Get-Content src/CompanySearch.tsx,src/CompanyCard.tsx,src/styles.css; rg -n '256|registration|prefix|exactCin' src/search; Get-Content src/Pagination.tsx`
> - Ran `Get-Content src/search/normalize.ts; Get-Content src/search/searchCompanies.ts | Select-Object -Skip 69 -First 32; Test-Path 'C:\Program Files\Google\Chrome\Application\chrome.exe'; git status --short; Get-Content package.json`
>
> </details>
>
> The search engine already distinguishes exact CINs, prefixes, six-digit registration numbers, and approximate matches. I’ll use those labels on each card and in the live results heading so a change from exact to approximate is announced even when the count stays at one.
>
> <details><summary>Created 2 files, edited 6 files, ran 3 commands</summary>
>
> - Wrote `./src/CompanyCard.tsx` (+14 -8)
> - Wrote `./src/CompanySearch.tsx` (+12 -5)
> - Wrote `./src/cinMatch.ts` (+12 -0)
> - Wrote `./src/search/normalize.ts` (+9 -0)
> - Wrote `./src/search/searchCompanies.ts` (+3 -4)
> - Wrote `./src/styles.css` (+6 -5)
> - Ran `Get-Content src/search/companies.test.ts; Get-Content src/CompanyCard.tsx; git diff --stat; node --version`
> - Wrote `./src/cinMatch.test.ts` (+22 -0)
> - Wrote `./src/search/companies.test.ts` (+9 -1)
> - Ran `node node_modules/vitest/vitest.mjs run --no-cache --configLoader runner; .\node_modules\.bin\tsc.cmd --noEmit; node node_modules/vite/bin/vite.js build --configLoader runner`
> - Wrote `./src/search/searchCompanies.ts` (+1 -1)
> - Ran `.\node_modules\.bin\tsc.cmd --noEmit; if ($LASTEXITCODE -eq 0) { node node_modules/vite/bin/vite.js build --configLoader runner }`
>
> </details>
>
> The 76 tests pass, and the production build succeeds. I’ll now check the built page in Chrome, including the exact-to-approximate switch for the same company, keyboard focus after changing pages, and both filter labels at 150% and 200% text size.
>
> <details><summary>Ran 2 commands</summary>
>
> - Ran `@'
> const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
> const {spawn}=require('node:child_process')
> const dir=fs.mkdtempSync(path.join(process.env.TEMP,'filesure-a11y-'))
> const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--remote-debugging-port=0','--no-first-run','--no-default-browser-check','--user-data-dir='+dir,'about:blank'],{windowsHide:true})
> const sleep=t=>new Promise(r=>setTimeout(r,t))
> const assets=new Map([['/','dist/index.html'],['/filesure.svg','dist/filesure.svg'],...fs.readdirSync('dist/assets').map(file=>['/assets/'+file,'dist/assets/'+file])])
> const server=require('node:http').createServer((req,res)=>{const file=assets.get(req.url);if(!file){res.writeHead(404);res.end();return}res.setHeader('Content-Type',{'html':'text/html','js':'application/javascript','css':'text/css','svg':'image/svg+xml'}[file.split('.').pop()]);res.end(fs.readFileSync(file))})
> async function run(){
> const port=await new Promise((res,rej)=>{chrome.stderr.on('data',s=>{const m=s.toString().match(/DevTools listening on ws:\/\/127.0.0.1:(\d+)/);if(m)res(m[1])});chrome.on('exit',()=>rej(Error('browser exited')))})
> await new Promise(r=>server.listen(0,'127.0.0.1',r))
> const list=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
> const sock=new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl)
> await new Promise(r=>sock.onopen=r)
> let id=0
> const calls=new Map()
> sock.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){calls.get(m.id)(m);calls.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')console.log(m.params.exceptionDetails.exception.description)}
> async function cmd(method,params={}){const result=await new Promise(res=>{calls.set(++id,res);sock.send(JSON.stringify({id,method,params}))});if(result.error)throw Error(JSON.stringify(result.error));return result.result}
> async function js(expression){const value=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(value.exceptionDetails)throw Error(value.exceptionDetails.exception.description);return value.result.value}
> const size=async(width,height)=>{await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});await sleep(80)}
> async function shot(name){await sleep(100);const {data}=await cmd('Page.captureScreenshot');fs.writeFileSync(path.join(process.env.TEMP,'filesure-'+name+'.png'),Buffer.from(data,'base64'))}
> async function key(key,code,num,modifiers=0){for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:num,modifiers});await sleep(30)}
> const tab=()=>key('Tab','Tab',9),enter=()=>key('Enter','Enter',13)
> async function query(text){await js('document.querySelector("input").focus();document.querySelector("input").select()');await cmd('Input.insertText',{text});await sleep(100)}
> await cmd('Runtime.enable')
> await size(1280,850)
> await cmd('Page.navigate',{url:'http://127.0.0.1:'+server.address().port})
> await cmd('Page.bringToFront')
> await cmd('Emulation.setFocusEmulationEnabled',{enabled:true})
> for(let i=0;i<30;i++){if(await js('!!document.querySelector("article")'))break;await sleep(150)}
> for(const [value,label] of [['U63241UP2023PTC100000','Exact CIN'],['U63241UP2023PTC100001','Approximate CIN'],['U63241UP2023PTC10000','Partial CIN'],['100000','registration number'],['U632','Partial CIN']]){
>  await query(value)
>  const {nodes}=await cmd('Accessibility.getFullAXTree')
>  const heading=nodes.find(n=>n.role.value==='heading'&&n.properties.some(p=>p.name==='live'&&p.value.value==='polite'))
>  const copies=nodes.filter(n=>n.role.value==='button'&&n.name.value.includes('Copy CIN'))
>  console.log(heading.name.value,copies.length)
>  assert(heading.name.value.includes(label))
>  assert(copies.length&&copies.every(n=>n.description.value.includes(label)))
> }
> await query('a'.repeat(256))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'false')
> await query('a'.repeat(257))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'true')
> await query('Pvt '.repeat(40))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'true')
> await tab();await enter()
> assert.equal(await js('document.activeElement.tagName'),'INPUT')
> for(let i=0;i<32;i++){
>  await tab()
>  if(await js('document.activeElement.ariaLabel==="Next page"'))break
> }
> assert.equal(await js('document.activeElement.ariaLabel'),'Next page')
> await enter();await sleep(200)
> const focused=await js('[document.activeElement.id,document.activeElement.textContent,getComputedStyle(document.activeElement).outlineStyle,document.activeElement.getBoundingClientRect().top]')
> console.log('Keyboard pagination',focused)
> assert.equal(focused[0],'results-title');assert.match(focused[1],/page 2 of 60/);assert.equal(focused[2],'solid')
> await shot('focus')
> await tab()
> assert.match(await js('document.activeElement.ariaLabel'),/^Copy CIN/)
>
> await cmd('Browser.close');sock.close()}
> run().then(()=>process.exit(0)).catch(e=>{console.error(e);chrome.kill();process.exit(1)})
> '@ | node`
> - Ran `@'
> const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
> const {spawn}=require('node:child_process')
> const dir=fs.mkdtempSync(path.join(process.env.TEMP,'filesure-a11y-'))
> const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--remote-debugging-port=0','--no-first-run','--no-default-browser-check','--user-data-dir='+dir,'about:blank'],{windowsHide:true})
> const sleep=t=>new Promise(r=>setTimeout(r,t))
> const assets=new Map([['/','dist/index.html'],['/filesure.svg','dist/filesure.svg'],...fs.readdirSync('dist/assets').map(file=>['/assets/'+file,'dist/assets/'+file])])
> const server=require('node:http').createServer((req,res)=>{const file=assets.get(req.url);if(!file){res.writeHead(404);res.end();return}res.setHeader('Content-Type',{'html':'text/html','js':'application/javascript','css':'text/css','svg':'image/svg+xml'}[file.split('.').pop()]);res.end(fs.readFileSync(file))})
> async function run(){
> const port=await new Promise((res,rej)=>{chrome.stderr.on('data',s=>{const m=s.toString().match(/DevTools listening on ws:\/\/127.0.0.1:(\d+)/);if(m)res(m[1])});chrome.on('exit',()=>rej(Error('browser exited')))})
> await new Promise(r=>server.listen(0,'127.0.0.1',r))
> const list=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
> const sock=new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl)
> await new Promise(r=>sock.onopen=r)
> let id=0
> const calls=new Map()
> sock.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){calls.get(m.id)(m);calls.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')console.log(m.params.exceptionDetails.exception.description)}
> async function cmd(method,params={}){const result=await new Promise(res=>{calls.set(++id,res);sock.send(JSON.stringify({id,method,params}))});if(result.error)throw Error(JSON.stringify(result.error));return result.result}
> async function js(expression){const value=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(value.exceptionDetails)throw Error(value.exceptionDetails.exception.description);return value.result.value}
> const size=async(width,height)=>{await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});await sleep(80)}
> async function shot(name){await sleep(100);const {data}=await cmd('Page.captureScreenshot');fs.writeFileSync(path.join(process.env.TEMP,'filesure-'+name+'.png'),Buffer.from(data,'base64'))}
> async function key(key,code,num,modifiers=0){for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:num,modifiers,text:type==="keyDown" && num===13?"\r":""});await sleep(30)}
> const tab=()=>key('Tab','Tab',9),enter=()=>key('Enter','Enter',13)
> async function query(text){await js('document.querySelector("input").focus();document.querySelector("input").select()');await cmd('Input.insertText',{text});await sleep(100)}
> await cmd('Runtime.enable')
> await size(1280,850)
> await cmd('Page.navigate',{url:'http://127.0.0.1:'+server.address().port})
> await cmd('Page.bringToFront')
> await cmd('Emulation.setFocusEmulationEnabled',{enabled:true})
> for(let i=0;i<30;i++){if(await js('!!document.querySelector("article")'))break;await sleep(150)}
> for(const [value,label] of [['U63241UP2023PTC100000','Exact CIN'],['U63241UP2023PTC100001','Approximate CIN'],['U63241UP2023PTC10000','Partial CIN'],['100000','registration number'],['U632','Partial CIN']]){
>  await query(value)
>  const {nodes}=await cmd('Accessibility.getFullAXTree')
>  const heading=nodes.find(n=>n.role.value==='heading'&&n.properties.some(p=>p.name==='live'&&p.value.value==='polite'))
>  const copies=nodes.filter(n=>n.role.value==='button'&&n.name.value.includes('Copy CIN'))
>  console.log(heading.name.value,copies.length)
>  assert(heading.name.value.includes(label))
>  assert(copies.length&&copies.every(n=>n.description.value.includes(label)))
> }
> await query('a'.repeat(256))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'false')
> await query('a'.repeat(257))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'true')
> await query('Pvt '.repeat(40))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'true')
> await tab();await enter()
> assert.equal(await js('document.activeElement.tagName'),'INPUT')
> for(let i=0;i<32;i++){
>  await tab()
>  if(await js('document.activeElement.ariaLabel==="Next page"'))break
> }
> assert.equal(await js('document.activeElement.ariaLabel'),'Next page')
> await enter();await sleep(200)
> const focused=await js('[document.activeElement.id,document.activeElement.textContent,getComputedStyle(document.activeElement).outlineStyle,document.activeElement.getBoundingClientRect().top]')
> console.log('Keyboard pagination',focused)
> assert.equal(focused[0],'results-title');assert.match(focused[1],/page 2 of 60/);assert.equal(focused[2],'solid')
> await shot('focus')
> await tab()
> assert.match(await js('document.activeElement.ariaLabel'),/^Copy CIN/)
> await cmd('Page.reload');await sleep(600);
> await size(390,844)
> await tab()
> assert.equal(await js('document.activeElement.tagName'),'INPUT')
> await tab()
> assert.equal(await js('document.activeElement.tagName'),'SELECT')
> await key('End','End',35)
> await tab()
> await key('End','End',35)
> console.log('Keyboard filters',await js('Array.from(document.querySelectorAll("select")).map(s=>s.value)'))
> assert.equal(await js('document.activeElement.value'),'Under Liquidation')
> await js('document.activeElement.blur()')
> for(const w of [320,360,375,390,425,600,768]){
>  await size(w,844)
>  for(const scale of [100,150,200]){
>   await js('document.documentElement.style.fontSize="'+scale+'%"')
>   const widths=await js('Array.from(document.querySelectorAll("select")).map(s=>{const ctx=document.createElement("canvas").getContext("2d");const st=getComputedStyle(s);ctx.font=st.font;return [s.value,Math.round(ctx.measureText(s.value).width),s.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight),s.clientHeight]})')
>   if(w===390||widths.some(r=>r[2]<r[1]-1))console.log(w,scale,widths)
>   if((w===390&&scale===150)||(w===320&&scale===200))await shot('filter-'+w)
>   if(await js('document.documentElement.scrollWidth>innerWidth'))console.log('overflow',w,scale,await js('[innerWidth,document.documentElement.scrollWidth]'))
>   assert(widths.every(r=>r[2]>=r[1]-1))
>  }
> }
> await js('document.documentElement.style.fontSize=""')
> await size(390,844)
> await js('document.querySelector(".filters button").click()')
> await query("U63241UP2023PTC10000")
> await shot('partial')
> await query("U63241UP2023PTC100001")
> await shot('warning')
> console.log('Mobile checks passed')
> await cmd('Browser.close');sock.close()}
> run().then(()=>process.exit(0)).catch(e=>{console.error(e);chrome.kill();process.exit(1)})
> '@ | node`
>
> </details>
>
> Viewed 7 images
>
> Chrome confirmed the live heading and Copy CIN button expose the correct match type. Keyboard pagination also showed a visible focus ring. Both filters fit at 200% text size, but I spotted the demo badge clipping at 320 px. I’ll let the header wrap at that size and recheck the layout.
>
> <details><summary>Edited 2 files, ran 3 commands</summary>
>
> - Wrote `./src/CompanySearch.tsx` (+1 -1)
> - Wrote `./src/styles.css` (+8 -5)
> - Wrote `./src/styles.css` (+1 -2)
> - Ran `node node_modules/vitest/vitest.mjs run --no-cache --configLoader runner; .\node_modules\.bin\tsc.cmd --noEmit; node node_modules/vite/bin/vite.js build --configLoader runner; git diff --check; git status --short`
> - Ran `@'
> const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
> const {spawn}=require('node:child_process')
> const dir=fs.mkdtempSync(path.join(process.env.TEMP,'filesure-a11y-'))
> const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--remote-debugging-port=0','--no-first-run','--no-default-browser-check','--user-data-dir='+dir,'about:blank'],{windowsHide:true})
> const sleep=t=>new Promise(r=>setTimeout(r,t))
> const assets=new Map([['/','dist/index.html'],['/filesure.svg','dist/filesure.svg'],...fs.readdirSync('dist/assets').map(file=>['/assets/'+file,'dist/assets/'+file])])
> const server=require('node:http').createServer((req,res)=>{const file=assets.get(req.url);if(!file){res.writeHead(404);res.end();return}res.setHeader('Content-Type',{'html':'text/html','js':'application/javascript','css':'text/css','svg':'image/svg+xml'}[file.split('.').pop()]);res.end(fs.readFileSync(file))})
> async function run(){
> const port=await new Promise((res,rej)=>{chrome.stderr.on('data',s=>{const m=s.toString().match(/DevTools listening on ws:\/\/127.0.0.1:(\d+)/);if(m)res(m[1])});chrome.on('exit',()=>rej(Error('browser exited')))})
> await new Promise(r=>server.listen(0,'127.0.0.1',r))
> const list=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
> const sock=new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl)
> await new Promise(r=>sock.onopen=r)
> let id=0
> const calls=new Map()
> sock.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){calls.get(m.id)(m);calls.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')console.log(m.params.exceptionDetails.exception.description)}
> async function cmd(method,params={}){const result=await new Promise(res=>{calls.set(++id,res);sock.send(JSON.stringify({id,method,params}))});if(result.error)throw Error(JSON.stringify(result.error));return result.result}
> async function js(expression){const value=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(value.exceptionDetails)throw Error(value.exceptionDetails.exception.description);return value.result.value}
> const size=async(width,height)=>{await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});await sleep(80)}
> async function shot(name){await sleep(100);const {data}=await cmd('Page.captureScreenshot');fs.writeFileSync(path.join(process.env.TEMP,'filesure-'+name+'.png'),Buffer.from(data,'base64'))}
> async function key(key,code,num,modifiers=0){for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:num,modifiers,text:type==="keyDown" && num===13?"\r":""});await sleep(30)}
> const tab=()=>key('Tab','Tab',9),enter=()=>key('Enter','Enter',13)
> async function query(text){await js('document.querySelector("input").focus();document.querySelector("input").select()');await cmd('Input.insertText',{text});await sleep(100)}
> await cmd('Runtime.enable')
> await size(1280,850)
> await cmd('Page.navigate',{url:'http://127.0.0.1:'+server.address().port})
> await cmd('Page.bringToFront')
> await cmd('Emulation.setFocusEmulationEnabled',{enabled:true})
> for(let i=0;i<30;i++){if(await js('!!document.querySelector("article")'))break;await sleep(150)}
> for(const [value,label] of [['U63241UP2023PTC100000','Exact CIN'],['U63241UP2023PTC100001','Approximate CIN'],['U63241UP2023PTC10000','Partial CIN'],['100000','registration number'],['U632','Partial CIN']]){
>  await query(value)
>  const {nodes}=await cmd('Accessibility.getFullAXTree')
>  const heading=nodes.find(n=>n.role.value==='heading'&&n.properties.some(p=>p.name==='live'&&p.value.value==='polite'))
>  const copies=nodes.filter(n=>n.role.value==='button'&&n.name.value.includes('Copy CIN'))
>  console.log(heading.name.value,copies.length)
>  assert(heading.name.value.includes(label))
>  assert(copies.length&&copies.every(n=>n.description.value.includes(label)))
> }
> await query('a'.repeat(256))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'false')
> await query('a'.repeat(257))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'true')
> await query('Pvt '.repeat(40))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'true')
> await tab();await enter()
> assert.equal(await js('document.activeElement.tagName'),'INPUT')
> for(let i=0;i<32;i++){
>  await tab()
>  if(await js('document.activeElement.ariaLabel==="Next page"'))break
> }
> assert.equal(await js('document.activeElement.ariaLabel'),'Next page')
> await enter();await sleep(200)
> const focused=await js('[document.activeElement.id,document.activeElement.textContent,getComputedStyle(document.activeElement).outlineStyle,document.activeElement.getBoundingClientRect().top]')
> console.log('Keyboard pagination',focused)
> assert.equal(focused[0],'results-title');assert.match(focused[1],/page 2 of 60/);assert.equal(focused[2],'solid')
> await shot('focus')
> await tab()
> assert.match(await js('document.activeElement.ariaLabel'),/^Copy CIN/)
> await cmd('Page.reload');await sleep(650);
> await size(390,844)
> await tab()
> assert.equal(await js('document.activeElement.tagName'),'INPUT')
> await tab()
> assert.equal(await js('document.activeElement.tagName'),'SELECT')
> await key('End','End',35)
> await tab()
> await key('End','End',35)
> console.log('Keyboard filters',await js('Array.from(document.querySelectorAll("select")).map(s=>s.value)'))
> assert.equal(await js('document.activeElement.value'),'Under Liquidation')
> await js('document.activeElement.blur()')
> for(const w of [320,360,375,390,425,600,768]){
>  await size(w,844)
>  for(const scale of [100,150,200]){
>   await js('document.documentElement.style.fontSize="'+scale+'%"')
>   const widths=await js('Array.from(document.querySelectorAll("select")).map(s=>{const ctx=document.createElement("canvas").getContext("2d");const st=getComputedStyle(s);ctx.font=st.font;return [s.value,Math.round(ctx.measureText(s.value).width),s.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight),s.clientHeight]})')
>   if(w===390||widths.some(r=>r[2]<r[1]-1))console.log(w,scale,widths)
>   if((w===390&&scale===150)||(w===320&&scale===200))await shot('filter-'+w)
>   if(await js('document.documentElement.scrollWidth>innerWidth'))console.log('overflow',w,scale,await js('[innerWidth,document.documentElement.scrollWidth]'))
>   assert(await js('document.querySelector(".demo-label").getBoundingClientRect().top >= 0'));assert(widths.every(r=>r[2]>=r[1]-1))
>  }
> }
> await js('document.documentElement.style.fontSize=""')
> await size(390,844)
> await js('document.querySelector(".filters button").click()')
> await query("U63241UP2023PTC10000")
> await shot('partial')
> await query("U63241UP2023PTC100001")
> await shot('warning')
> console.log('Mobile checks passed')await key('Escape','Escape',27);await sleep(200);await js('scrollTo(0,0)');
> for(let i=0;i<32;i++){
>  await tab()
>  if(await js('document.activeElement.ariaLabel==="Next page"'))break
> }
> assert.equal(await js('document.activeElement.ariaLabel'),'Next page')
> await enter();await sleep(200)
> const focusedMobile=await js('[document.activeElement.id,document.activeElement.textContent,getComputedStyle(document.activeElement).outlineStyle,document.activeElement.getBoundingClientRect().top]')
> console.log('Keyboard pagination',focusedMobile)
> assert.equal(focusedMobile[0],'results-title');assert.match(focusedMobile[1],/page 2 of 60/);assert.equal(focusedMobile[2],'solid')
> await shot('focus-mobile')
> await tab()
> assert.match(await js('document.activeElement.ariaLabel'),/^Copy CIN/)
>
> await cmd('Browser.close');sock.close()}
> run().then(()=>process.exit(0)).catch(e=>{console.error(e);chrome.kill();process.exit(1)})
> '@ | node`
> - Ran `@'
> const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
> const {spawn}=require('node:child_process')
> const dir=fs.mkdtempSync(path.join(process.env.TEMP,'filesure-a11y-'))
> const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--remote-debugging-port=0','--no-first-run','--no-default-browser-check','--user-data-dir='+dir,'about:blank'],{windowsHide:true})
> const sleep=t=>new Promise(r=>setTimeout(r,t))
> const assets=new Map([['/','dist/index.html'],['/filesure.svg','dist/filesure.svg'],...fs.readdirSync('dist/assets').map(file=>['/assets/'+file,'dist/assets/'+file])])
> const server=require('node:http').createServer((req,res)=>{const file=assets.get(req.url);if(!file){res.writeHead(404);res.end();return}res.setHeader('Content-Type',{'html':'text/html','js':'application/javascript','css':'text/css','svg':'image/svg+xml'}[file.split('.').pop()]);res.end(fs.readFileSync(file))})
> async function run(){
> const port=await new Promise((res,rej)=>{chrome.stderr.on('data',s=>{const m=s.toString().match(/DevTools listening on ws:\/\/127.0.0.1:(\d+)/);if(m)res(m[1])});chrome.on('exit',()=>rej(Error('browser exited')))})
> await new Promise(r=>server.listen(0,'127.0.0.1',r))
> const list=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
> const sock=new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl)
> await new Promise(r=>sock.onopen=r)
> let id=0
> const calls=new Map()
> sock.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){calls.get(m.id)(m);calls.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')console.log(m.params.exceptionDetails.exception.description)}
> async function cmd(method,params={}){const result=await new Promise(res=>{calls.set(++id,res);sock.send(JSON.stringify({id,method,params}))});if(result.error)throw Error(JSON.stringify(result.error));return result.result}
> async function js(expression){const value=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(value.exceptionDetails)throw Error(value.exceptionDetails.exception.description);return value.result.value}
> const size=async(width,height)=>{await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});await sleep(80)}
> async function shot(name){await sleep(100);const {data}=await cmd('Page.captureScreenshot');fs.writeFileSync(path.join(process.env.TEMP,'filesure-'+name+'.png'),Buffer.from(data,'base64'))}
> async function key(key,code,num,modifiers=0){for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:num,modifiers,text:type==="keyDown" && num===13?"\r":""});await sleep(30)}
> const tab=()=>key('Tab','Tab',9),enter=()=>key('Enter','Enter',13)
> async function query(text){await js('document.querySelector("input").focus();document.querySelector("input").select()');await cmd('Input.insertText',{text});await sleep(100)}
> await cmd('Runtime.enable')
> await size(1280,850)
> await cmd('Page.navigate',{url:'http://127.0.0.1:'+server.address().port})
> await cmd('Page.bringToFront')
> await cmd('Emulation.setFocusEmulationEnabled',{enabled:true})
> for(let i=0;i<30;i++){if(await js('!!document.querySelector("article")'))break;await sleep(150)}
> for(const [value,label] of [['U63241UP2023PTC100000','Exact CIN'],['U63241UP2023PTC100001','Approximate CIN'],['U63241UP2023PTC10000','Partial CIN'],['100000','registration number'],['U632','Partial CIN']]){
>  await query(value)
>  const {nodes}=await cmd('Accessibility.getFullAXTree')
>  const heading=nodes.find(n=>n.role.value==='heading'&&n.properties.some(p=>p.name==='live'&&p.value.value==='polite'))
>  const copies=nodes.filter(n=>n.role.value==='button'&&n.name.value.includes('Copy CIN'))
>  console.log(heading.name.value,copies.length)
>  assert(heading.name.value.includes(label))
>  assert(copies.length&&copies.every(n=>n.description.value.includes(label)))
> }
> await query('a'.repeat(256))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'false')
> await query('a'.repeat(257))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'true')
> await query('Pvt '.repeat(40))
> assert.equal(await js('document.querySelector("input").ariaInvalid'),'true')
> await tab();await enter()
> assert.equal(await js('document.activeElement.tagName'),'INPUT')
> for(let i=0;i<32;i++){
>  await tab()
>  if(await js('document.activeElement.ariaLabel==="Next page"'))break
> }
> assert.equal(await js('document.activeElement.ariaLabel'),'Next page')
> await enter();await sleep(200)
> const focused=await js('[document.activeElement.id,document.activeElement.textContent,getComputedStyle(document.activeElement).outlineStyle,document.activeElement.getBoundingClientRect().top]')
> console.log('Keyboard pagination',focused)
> assert.equal(focused[0],'results-title');assert.match(focused[1],/page 2 of 60/);assert.equal(focused[2],'solid')
> await shot('focus')
> await tab()
> assert.match(await js('document.activeElement.ariaLabel'),/^Copy CIN/)
> await cmd('Page.reload');await sleep(650);
> await size(390,844)
> await tab()
> assert.equal(await js('document.activeElement.tagName'),'INPUT')
> await tab()
> assert.equal(await js('document.activeElement.tagName'),'SELECT')
> await key('End','End',35)
> await tab()
> await key('End','End',35)
> console.log('Keyboard filters',await js('Array.from(document.querySelectorAll("select")).map(s=>s.value)'))
> assert.equal(await js('document.activeElement.value'),'Under Liquidation')
> await js('document.activeElement.blur()')
> for(const w of [320,360,375,390,425,600,768]){
>  await size(w,844)
>  for(const scale of [100,150,200]){
>   await js('document.documentElement.style.fontSize="'+scale+'%"')
>   const widths=await js('Array.from(document.querySelectorAll("select")).map(s=>{const ctx=document.createElement("canvas").getContext("2d");const st=getComputedStyle(s);ctx.font=st.font;return [s.value,Math.round(ctx.measureText(s.value).width),s.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight),s.clientHeight]})')
>   if(w===390||widths.some(r=>r[2]<r[1]-1))console.log(w,scale,widths)
>   if((w===390&&scale===150)||(w===320&&scale===200))await shot('filter-'+w)
>   if(await js('document.documentElement.scrollWidth>innerWidth'))console.log('overflow',w,scale,await js('[innerWidth,document.documentElement.scrollWidth]'))
>   assert(await js('document.querySelector(".demo-label").getBoundingClientRect().top >= 0'));assert(widths.every(r=>r[2]>=r[1]-1))
>  }
> }
> await js('document.documentElement.style.fontSize=""')
> await size(390,844)
> await js('document.querySelector(".filters button").click()')
> await query("U63241UP2023PTC10000")
> await shot('partial')
> await query("U63241UP2023PTC100001")
> await shot('warning')
> console.log('Mobile checks passed');await key('Escape','Escape',27);await sleep(200);await js('scrollTo(0,0)');
> for(let i=0;i<32;i++){
>  await tab()
>  if(await js('document.activeElement.ariaLabel==="Next page"'))break
> }
> assert.equal(await js('document.activeElement.ariaLabel'),'Next page')
> await enter();await sleep(200)
> const focusedMobile=await js('[document.activeElement.id,document.activeElement.textContent,getComputedStyle(document.activeElement).outlineStyle,document.activeElement.getBoundingClientRect().top]')
> console.log('Keyboard pagination',focusedMobile)
> assert.equal(focusedMobile[0],'results-title');assert.match(focusedMobile[1],/page 2 of 60/);assert.equal(focusedMobile[2],'solid')
> await shot('focus-mobile')
> await tab()
> assert.match(await js('document.activeElement.ariaLabel'),/^Copy CIN/)
>
> await cmd('Browser.close');sock.close()}
> run().then(()=>process.exit(0)).catch(e=>{console.error(e);chrome.kill();process.exit(1)})
> '@ | node`
>
> </details>
</details>

Implemented the accessibility improvements while preserving the existing design and search ranking.

### CIN match explanations

| Query | Displayed explanation |
|---|---|
| `U63241UP2023PTC100000` | Exact CIN match |
| `U63241UP2023PTC10000` | Partial CIN match — prefix |
| `100000` | Partial CIN match — registration number |
| `U63241UP2023PTC100001` | Approximate CIN match with verification warning |

Match descriptions are included in the live results heading and associated with the copy button for screen-reader users.

### Other improvements

- Visible keyboard focus indicator after pagination.
- Mobile filters automatically stack when enlarged text requires more space.
- Header and company cards adapt to enlarged text.
- Centralized the 256-character query limit in [normalize.ts](src/search/normalize.ts).

### Browser verification

| Check | Result |
|---|---|
| Keyboard pagination | ✅ Passed |
| CIN accessibility-tree descriptions | ✅ Passed |
| Mobile widths from 320px to 768px | ✅ Passed |
| Text enlargement at 150% and 200% | ✅ Passed |
| Query-length boundary handling | ✅ Passed |
| Unit tests | ✅ 76/76 passed |
| Production build | ✅ Passed |

[Pagination focus preview](~/AppData/Local/Temp/filesure-focus-mobile.png) · [200% text preview](~/AppData/Local/Temp/filesure-filter-320.png) · [Approximate CIN preview](~/AppData/Local/Temp/filesure-warning.png)

Accessibility was verified through Chrome's accessibility tree and keyboard interaction. Actual screen-reader speech was not tested.

No matching or ranking changes, new dependencies, CSV modifications or commits.

> Let's prepare the repository for submission. Write a concise root README based on the actual implementation.
>
> Explain why we chose client-side search, how token-level fuzzy matching and CIN matching work, our ranking decisions, and how the components connect.
>
> Include a simple architecture diagram, setup commands, benchmark improvements, testing methodology and known limitations. Use the verified figures from our benchmark report and avoid overstating accuracy or accessibility compliance.
>
> Document Node.js 24 LTS as the recommended runtime. Leave the live deployment link to be added once we deploy.
>
> Keep the README professional and focused on things a technical reviewer would care about.

<details><summary>4 previous messages</summary>

> I’ll check the current code, package scripts, and benchmark report, then write a concise root README and verify its links and figures.
>
> <details><summary>Created a file, ran 3 commands</summary>
>
> - Ran `git status --short; Get-ChildItem -Name; Get-Content -Encoding UTF8 package.json,benchmarks/README.md,src/search/searchCompanies.ts,src/search/fuzzy.ts`
> - Ran `Get-Content src/search/companies.ts,src/search/normalize.ts; rg -n 'companies|pageSize|searchCompanies|CompanyCard|Pagination|cinMatch' src/CompanySearch.tsx; rg -n 'seed|warm|measure|rank|slice\(0, 100|summary|partial' benchmarks/searchQuality.ts; Get-Content src/search/parseCompanies.ts; git status --short; node -v`
> - Wrote `./README.md` (+57 -0)
> - Ran `@'
> const fs = require('node:fs')
> const assert = require('node:assert/strict')
> const readme = fs.readFileSync('README.md', 'utf8')
> for (const [,link] of readme.matchAll(/\]\(([^)]+)\)/g)) assert.ok(fs.existsSync(link),link)
> for (const [,name] of readme.matchAll(/npm (?:run )?(dev|test|benchmark|build)/g)) assert.ok(require('./package.json').scripts[name])
> const report = fs.readFileSync('benchmarks/README.md','utf8')
> for (const [,size,top1,top5] of readme.matchAll(/\| ([\d,]+) \| ([\d,]+ → [\d,]+) \| ([\d,]+) \|/g)) {
>   const row = report.split('\n').find(line => line.includes('| '+size+' | '+top1+' | '))
>   assert.ok(row && row.includes('→ '+top5+' |'))
>   console.log(row)
> }
> console.log('Links and scripts verified', readme.split(/\s+/).length)
> '@ | node
> git status --short; Get-Content -Encoding UTF8 README.md | Select-Object -First 36`
>
> </details>
>
> The README is drafted. I’ve separated the full-name benchmark from the two partial-query sets and included the historical-name limitation. I’ll check the table against the report and confirm that only the README changed.
>
> <details><summary>Edited a file, ran a command</summary>
>
> - Wrote `./README.md` (+10 -10)
> - Ran `@'
> const fs = require('node:fs'), assert = require('node:assert/strict')
> const read = path=>fs.readFileSync(path, 'utf8')
> const doc=read('README.md'), report=read('benchmarks/README.md')
> for (const [,path] of doc.matchAll(/\]\(([^)]+)\)/g)) assert(fs.existsSync(path),path)
> const tables = s => s.split('\n').filter(x=>x.startsWith('|')).map(x=>x.split('|').map(y=>y.trim()))
> const rows=tables(doc).filter(c=>/^\d/.test(c[2]))
> assert.equal(rows.length,3)
> for (const row of rows){
>  const reference=tables(report).find(r=>r[2]===row[2] && r[3]===row[3])
>  assert(reference && reference[4].endsWith(' '+row[4]))
>  console.log(reference.slice(1,7))
> }
> assert(report.includes('9.37 \u2192 0.33'))
> assert(!/[ \t]+$/m.test(doc))
> '@ | node
> git status --short`
>
> </details>
</details>

Created the [root README.md](README.md) for technical reviewers.

It covers:

- Node.js 24 LTS recommendation and setup commands.
- Client-side architecture and a simple component diagram.
- Token-level fuzzy matching, CIN handling and ranking decisions.
- Testing methodology and verified benchmark improvements.
- Known limitations and accessibility verification scope.

All internal links and benchmark figures were checked against the repository. The deployment link has been left out until deployment.

Only `README.md` was added. No application changes or commits were made.

> The application is deployed successfully at [[https://filesure-company-search-three-rho.vercel.app/](https://filesure-company-search-three-rho.vercel.app/)]. Add the live demo link prominently near the top of the README and verify that the setup and deployment instructions match the actual configuration. Don't make unrelated changes.

<details><summary>2 previous messages</summary>

> I’ll check the README against the project scripts and Vite configuration, verify the live URL, and limit edits to the demo link and any setup or deployment corrections.
>
> <details><summary>Edited a file, ran 5 commands, searched the web</summary>
>
> - Ran `git status --short; Get-Content -Encoding UTF8 README.md,package.json,vite.config.ts; Get-ChildItem -Force -Name; git ls-files '*vercel*' '*lock*' '.nvmrc' '.node-version' '.npmrc'; node -v; npm.cmd -v`
>
> Searched the web for `https://filesure-company-search-three-rho.vercel.app/`
>
> - Ran `$response = Invoke-WebRequest -UseBasicParsing -Uri 'https://filesure-company-search-three-rho.vercel.app/' -TimeoutSec 15 -ErrorAction Stop; $response.StatusCode; $response.Content.Substring(0,[Math]::Min(750,$response.Content.Length))`
>
> - Ran `$response = Invoke-WebRequest -UseBasicParsing -Uri 'https://filesure-company-search-three-rho.vercel.app/' -TimeoutSec 15 -ErrorAction Stop; $response.StatusCode; $response.Content.Substring(0,[Math]::Min(750,$response.Content.Length))`
>
> - Wrote `./README.md` (+6 -0)
>
> - Ran `git diff --check; git diff -- README.md; git status --short; node -e "const pkg=require('./package.json'),lock=require('./package-lock.json').packages[''],assert=require('node:assert/strict'); for(const k of ['dependencies','devDependencies']) assert.deepEqual(pkg[k],lock[k]);console.log('Manifest and lockfile dependency ranges match')"; Get-Content dist/index.html`
>
> - Ran `$ErrorActionPreference='Stop'; foreach ($asset in @('index-Fw_7q888.js','index-BJ-ePfQd.css')) { $r = Invoke-WebRequest -UseBasicParsing -Uri ("https://filesure-company-search-three-rho.vercel.app/assets/" + $asset) -TimeoutSec 15; Write-Output "$asset $($r.StatusCode) $($r.Headers['Content-Type']) $($r.RawContentLength)" }`
>
> </details>
</details>

Updated [README.md](README.md) with a prominent **[Open the live demo](https://filesure-company-search-three-rho.vercel.app/)** link and concise Vercel deployment instructions.

Verified that:
- The live site, JavaScript and stylesheet return HTTP 200.
- Setup commands match `package.json` and the lockfile.
- The documented Vite build command and `dist` output directory match the project configuration.

Only `README.md` was modified. No commits were made.
