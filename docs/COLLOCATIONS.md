# Collocations

Open Collocations in the existing learning navigation. Add a Vietnamese meaning and one or more English phrases. Separate explicitly accepted alternatives with `|`. Edit/delete/search the library from the same tab. No vocabulary is seeded or generated.

Practice shows only the Vietnamese prompt until Check Answers. Local grading ignores case and repeated surrounding/inter-word whitespace; spelling, punctuation and words must otherwise match a saved alternative. Sessions shuffle unique library IDs and cap the requested count at the available library. The incorrect source uses the most recent checked response per entry, including resumed sessions. Answers, question snapshots and checked state are saved; editing/deleting the library does not rewrite past sessions. Results and recent history stay on the Practice tab.

Storage reuses the existing Dexie database, with two additive tables at database version 10: `collocations` and `collocationRuns`. The existing version-9 backup envelope now exports optional paired fields with those names. Restoring a backup without them preserves current Collocations data; a backup containing them replaces both tables atomically after schema validation. Existing backup versions, learning tables and API calls are unchanged.

## Bulk paste

Use **Thêm hàng loạt** to paste one pair per line or two spreadsheet columns. Supported separators: tab, `=`, `=>`, `:`, `;`, or a spaced dash. Numbered/bulleted lines and CRLF are supported. The default input order is English on the left and Vietnamese on the right, matching preview/library columns and the manual editor. Optional auto order recognizes Vietnamese-only diacritics on the left for older Vietnamese–English lists; ambiguous/unaccented pairs default to English on the left. Choose an explicit column order for unaccented/ambiguous text. No translations are generated.

Preview is required before confirmation. Malformed lines, empty alternatives, repeated Vietnamese meanings within the pasted batch and length limits must be corrected before any row is saved. Identical existing pairs are skipped. A changed pair updates the existing entry by normalized Vietnamese meaning while retaining its ID; unrelated entries and session snapshots are preserved. All validated rows commit in one IndexedDB transaction. Limit: 1,000 lines per paste.

Paired column labels such as `Collocation / Nghĩa` or `English / Tiếng Việt` are recognized as headers in paste previews and excluded from imports. Exact paired labels are also excluded when loading previously saved libraries/runs. A resumed run keeps the surviving questions, original answers and checked state, with its index/score rebased; an empty header-only run is ignored. Original header library entries remain recoverable through backup; continuing a repaired session saves its cleaned snapshot. New practice and manual entry reject these metadata pairs. Real vocabulary such as `meaning = ý nghĩa` is retained.
