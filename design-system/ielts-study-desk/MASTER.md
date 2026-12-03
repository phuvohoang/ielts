# IELTS Study Desk

Audience: adult Vietnamese-speaking IELTS General Training learners around 5.5–6.0, targeting 6.5. Product: an existing React/Astryx study workspace, not a marketing website.

## Verified skill guidance and decisions

UI UX Pro Max searches: `education learning dashboard focused` was rejected because it selected children's Claymorphism/Comic Neue. One narrower retry, `professional productivity learning dashboard`, returned Flat Design suitable for web apps/dashboards and a teal-led palette. Its marketing video/landing pattern is not suitable for this authenticated-style study workspace and is not implemented. Layout below is product-specific design judgment based on the existing routes and real local data.

Adopt Flat Design: opaque surfaces, restrained borders, consistent type hierarchy, functional accent and fast interaction. Preserve Astryx, Inter/Vietnamese glyph coverage and the existing Lucide family. Do not add a second component/icon library. Teal is the single primary action accent; error/success retain semantic colors.

## Theme

Dark remains the default to honor the existing preference. Add a persistent light option. Navy dark canvas and white/off-white light canvas, readable secondary text, opaque panels, no decorative blur or gradients. Define colors/type/control dimensions in the maintained Astryx theme; use the editor for generated settings. Body/labels 16px, body line-height 1.6, supporting text 13px, primary buttons, text fields and selectors at least 44px high. Icons/buttons keep accessible names and visible focus states.

## Structure

- Consistent sidebar groups: start, skills, personal vocabulary, review/history/settings. Mobile uses the existing accessible navigation drawer.
- Home: clear heading → one primary continue/start action → real completion/library counts → four skill cards → Collocations/Word Families shortcuts → recent activity and goal. No invented band scores, streaks, percentages, testimonials or activity.
- Practice: stable prompt/answer/feedback order, readable text, immediate deterministic feedback where applicable, original answer privacy and drafts retained.
- Collocations: collapsed, keyboard-operable entry disclosures keep the library visible. Editing opens and focuses the existing editor. Import preview/confirmation and recovery safeguards stay intact.
- Dense content remains tables/rows; long tables scroll inside their region. Do not turn libraries into card grids.

## Implementation and checks

React search guidance verified controlled forms and deferred search; UX search for forms/progressive disclosure and one narrower retry both returned off-topic text layout guidance; no verified dataset match was found for disclosure. They are not treated as verified disclosure advice. Native disclosure behavior is chosen using general web UX guidance and verified in browser tests.

Preserve routes, IndexedDB schemas, imports, backups, accepted alternatives, local grading, AI request contracts and all learning history. Verify dark/light, 375px portrait, phone landscape, desktop, keyboard navigation, reduced motion, input/label contrast and theme persistence. Check full regression suite and production Pages routing before release.
