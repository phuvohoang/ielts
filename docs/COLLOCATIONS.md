# Collocations

Open Collocations in the existing learning navigation. Add a Vietnamese meaning and one or more English phrases. Separate explicitly accepted alternatives with `|`. Edit/delete/search the library from the same tab. No vocabulary is seeded or generated.

Practice shows only the Vietnamese prompt until Check Answers. Local grading ignores case and repeated surrounding/inter-word whitespace; spelling, punctuation and words must otherwise match a saved alternative. Sessions shuffle unique library IDs and cap the requested count at the available library. The incorrect source uses the most recent checked response per entry, including resumed sessions. Answers, question snapshots and checked state are saved; editing/deleting the library does not rewrite past sessions. Results and recent history stay on the Practice tab.

Storage reuses the existing Dexie database, with two additive tables at database version 10: `collocations` and `collocationRuns`. The existing version-9 backup envelope now exports optional paired fields with those names. Restoring a backup without them preserves current Collocations data; a backup containing them replaces both tables atomically after schema validation. Existing backup versions, learning tables and API calls are unchanged.
