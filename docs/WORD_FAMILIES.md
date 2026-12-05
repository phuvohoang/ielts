# Word Families — practical B1–B2 MVP

Route `/word-families` (hash routing on Pages). Target: IELTS General 6.5.
Reuse Astryx Study Desk, existing navigation, Dexie tables and backup v9. No new dependency or backend service. No difficulty escalation based on performance.

## Approved scope and evidence

`src/lib/word-families/approved-vocabulary.json` is a deliberately small, code-owned pool: 100 roots, 258 separate semantic variants, 261 explicitly sourced spellings. It covers education, employment, technology, environment, health, transport, accommodation, shopping, customer service, society, economy and daily life. All enabled target variants are individually B1 or B2, not inferred from a root. Other CEFR levels can be represented by `Cefr` for future reviewed releases, but are not enabled in MVP.

Source: [British Council Word Family Framework](https://www.teachingenglish.org.uk/professional-development/teachers/planning-lessons-and-courses/articles/word-family-framework), official [searchable dataset](https://494f9c0dda672f79b2ee-6b9e395a7343d6a0b8b7ac609388ce35.ssl.cf1.rackcdn.com/wff/index.html). Each accepted spelling records source headword, word class, sense description where available, individual CEFR, and section description. The source URL, retrieval date and SHA-256 are recorded in the JSON. Original concise Vietnamese teaching labels are written for this application; textbook/dictionary exercises and examples are not copied. Editorial scope review must consider both source sense and Vietnamese label, not merely a matching spelling. CEFR is a source classification, not a claim that a learner has achieved an IELTS score.

To repeat the factual evidence check, download the exact official XML at `source.data_url`, then run:

```sh
python3 scripts/vocabulary/verify-wff.py /path/to/words.xml
```

This validates every retained form/POS/sense evidence tuple. It does not independently prove translations or linguistic quality. C1/C2, source X (insufficient evidence), unknown and rare derivatives are not admitted to the pool. No suffix/negative/participle expansion invents new forms.

## Library and compatibility

Library is empty initially. “Xem trước bộ 100 họ từ B1–B2” uses the existing preview and explicit confirmation, not automatic seeding. Newly imported words remain unselected. Existing user words, selections, history and drafts are retained. Recall preserves all explicitly imported forms, including existing Adjective/Adverb inputs. The curated starter and AI Context pool remain restricted to verified B1–B2; imported forms do not acquire a CEFR classification automatically.

JSON and CSV retain the same five fields: `meaning_vi`, `noun`, `adjective`, `adverb`, `verb`. Arrays / pipe-separated cells remain explicit alternative spellings. No CEFR or new semantic metadata is required in imports. Import validates 2 MB/5,000-record limits, missing forms, malformed records and ambiguous duplicate matches before an atomic write. Upserts match normalized Vietnamese meaning or identical complete form sets, retain IDs/selections, and keep unrelated rows. All export/backup data remains intact.

`vocabulary.ts` resolves imported spellings against a single approved root; ambiguous root matches are withheld. Each semantic variant has its own ID, part of speech, Vietnamese meaning, accepted spellings, CEFR, family group and evidence. A variant is only used when an accepted spelling actually exists in the imported row. Recall splits verified distinct meanings into separate inputs; any remaining imported forms keep an ordinary input for their word class, with explicit stored alternatives and no invented meaning or CEFR. The curated meaning identifies a semantic practice slot; the user's original library meaning is retained as the family heading. An imported label or CEFR claim cannot approve a word.

## Semantic Recall: all four word classes

New Recall sessions snapshot semantic slots plus ordinary imported-form slots, independently entered `variantAnswers`, family data and timestamps. Noun/Adjective come first, then Adverb/Verb, always in a stable order while typing and across reloads. There are 1–3 useful senses per class where available. Missing classes are omitted, never completed artificially. Verb is now an answer class in **new semantic sessions**, replacing the old verb-clue format. Related positive/negative adjectives and -ed/-ing pairs are separate prompts, e.g. `bored` (feeling) versus `boring` (causing the feeling). Common verb/adverb meanings are independently supported, e.g. `direct` versus `directly`.

Before submission no English answer is rendered. Each field is graded locally against that exact meaning's stored accepted answers: case-insensitive, trim/collapse whitespace, no fuzzy matching or AI. A different meaning's correct spelling is incorrect for the current slot. UK/US alternatives only work when explicitly stored and imported. Every correct slot earns one point. Feedback groups the related meanings within the family by Noun, Adjective, Adverb and Verb, with original answers, corrections and CEFR. Results retain per-class scores, fully correct families and incorrect meaning labels.

Random family selection uses Fisher–Yates and stable IDs without duplicates. All/selected/previously incorrect sources remain available, oversized requests cap to current eligible families with a notice, and empty sources disable Start. Starting at 10 roots plus at most 3 slots per class keeps the initial workload bounded; smaller imported/selected pools work unchanged. Imported words are never replaced with an unrelated AI word list.

Weaknesses remain per family/POS: **all tested semantic slots** of a class must be correct before that weakness clears. An individual correct sibling cannot erase an incorrect sibling. Keys changed by editing and deleted families cannot change current weaknesses. Repeat/retry rereads current vocabulary/selections and applies the same approval gate.

Old runs without semantic slots retain their legacy alternatives, raw answers and scoring. Completed four-class or verb-clue histories are not rewritten. Existing unfinished legacy drafts remain resumable in their legacy format; they are historical snapshots, not new MVP generation. New/retry Recall runs retain every imported word class. Unchecked semantic draft questions are repaired from their stored family snapshot without changing entered answers; checked/completed questions retain their original scoring. AI Context continues to use the B1–B2 semantic gate. No database version bump or destructive migration is needed. Current backups include optional semantic snapshots, and older backups still parse.

## Word Formation in Context

B1/B2 and mixed B1–B2 are the only visible generation settings. Historical C1 settings/snapshots remain parseable for review, but C1 requests are rejected on server and client planning. The B1 planner restricts source forms to B1; mixed planning stays at or below B2. No setting is changed based on learner performance.

The planner projects imported families onto the approved pool and assigns an exact `variant_id`, correct form and imported distractors. Both Worker request validation and client response validation reject unknown/advanced forms, changed keys/options/POS/IDs or a different semantic variant. The author prompt includes the reviewed Vietnamese meaning, spelling and CEFR of the specific variant, forbids new derivatives and C1/C2 language, and limits contexts to practical IELTS General topics. The independent review checks sense, grammar, unambiguous substitution, B1/B2 context readability, Vietnamese explanations and translation. AI review is an additional check, not proof of linguistic validity or a complete CEFR classifier for every context word. The deterministic guarantee is membership and sense identity of all target/option variants.

Existing `/api/word-families/context` origin/body/rate/provider guards, batches of five, single regeneration and timeout remain. Invalid batches are not displayed. Grading is local; authoring/review use the existing AI provider only. Cache revision 2 includes semantic identity; revision 1 histories remain readable but are not reused for new generation. Library changes invalidate current projected keys, and retry rechecks live source/selection/approval.

## Verification

Unit tests cover source evidence completeness, 100-root scope, all 12 topics, every class, positive/negative and -ed/-ing distinctions, wrong-meaning rejection, explicit UK/US alternatives, absent forms, independent drafts/scoring/weaknesses, selection/CRUD/import/backup compatibility, legacy history, B1/B2 planning, C1/foreign variant rejection, cache and Worker guards. Browser tests cover actual import preview/confirmation, 375px fixed fields, separate Verb/Adverb senses, mobile overflow, feedback, original answers, results, retry, refresh, navigation, retained selections and zero AI requests in Recall. Mock-provider tests check orchestration and rejection rather than claiming to validate English grammar.


## Complete Vietnamese prompts for imported nouns (2026-12-05)

The actual imported library was exported through its existing UI and audited: 100 family prompts / 173 noun spellings. `reviewed-noun-meanings.json` contains original short Vietnamese teaching labels for every noun in that library, scoped to the family's Vietnamese heading. Ambiguous distinctions (e.g. evaluator, assessor, dependability, completeness, identifier, predictor, stabilizer) were checked against the linked Cambridge definitions. This is semantic coverage, not a new CEFR classification or expansion of the AI pool.

At library load, an idempotent metadata backfill fills missing `Family.nounMeanings` while retaining stable IDs, all five imported fields, timestamps, selections and prior runs. User-entered translations take precedence. JSON/CSV vocabulary files retain the original five-field format; the existing full backup includes this optional family metadata. Import upserts and ordinary edits retain meanings for surviving noun spellings.

Each separate Noun input has a non-empty Vietnamese prompt. UK/US aliases and genuinely synonymous nouns sharing a meaning use one input with explicit alternatives. An additional noun outside the reviewed coverage cannot become an unnamed compulsory field. The existing editor allows per-noun Vietnamese meanings for future custom imports. Ordinary Adjective/Adverb inputs remain present.

Unchecked old semantic drafts rebuild named slots from their snapshot; matching text from the former unnamed noun slot is moved to the corresponding named slot while the original saved text is retained. Checked/completed questions and their scores remain unchanged. Recall-only metadata is stripped from AI payloads so the existing Worker contract and CEFR allowlist remain intact.

## Vietnamese prompts for every imported word class

The 2026-12-05 [form audit](WORD_FAMILY_FORM_AUDIT.md) completes the same 100-family imported library with 211 adjective, 82 adverb and 90 verb meanings. Together with the noun audit, all 556 imported spellings have short Vietnamese prompts. `formMeanings` is optional family-level metadata for adjective/adverb/verb; existing `nounMeanings` remains compatible. Five-column JSON/CSV import and export stay unchanged, while full backups include the optional metadata. The existing editor accepts per-spelling meanings for every class.

Scoped reviewed meanings do not expand CEFR approval or AI generation. Same-meaning aliases share one input; different meanings remain independently graded. Old checked/completed sessions receive missing-label repairs only, preserving historical scoring. Unchecked drafts map exact old accepted text into the corresponding newly labelled slot and retain original raw answer keys.

## Current practice policy: practical vocabulary, maximum B2

The [practical scope review](WORD_FAMILY_PRACTICAL_SCOPE.md) supersedes older descriptions that let every imported form enter Recall. All imported data and Vietnamese meaning metadata remain stored, but new practice uses only the code-owned per-form/POS/sense allowlist. B2 is a ceiling; A1/A2 foundations remain available alongside B1/B2. Unknown, advanced and deferred derivatives do not appear or count towards scores. Same-meaning alternatives share an input, different useful meanings stay independent, with at most two per class and six per family.

The currently audited 100-family user library supplies 95 eligible families and 255 allowed spellings. New sessions and weaknesses are tagged `practical-b2-v1`. Old runs remain available as historical records and do not auto-resume into an advanced exercise or supply current weaknesses. Filtering never deletes dictionary entries, selections, answers, backups or historical scores.
