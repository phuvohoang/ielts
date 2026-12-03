# Astryx UI

The learning application uses Astryx 0.7.17 with StyleX 0.19.2. Inter is retained. The current user-requested Study Desk design uses opaque navy/light surfaces and a teal action accent. The `ielts` theme extends Neutral, sets Inter for body/headings and a teal accent and paired light/dark tokens, and uses the editor's roomy spacing. Preview assets are generated locally and ignored by Git.

## Composition

- The persistent frame uses AppShell, TopNav, SideNav and MobileNav, with the existing React Router destinations through LinkProvider/AppLink. Desktop collapse, mobile focus trapping, Escape and route-close are covered by browser tests.
- Shared PracticePanel uses Section/Stack/Heading/Text. Home skill widgets use Card/Grid. Content regions share a theme-driven content line; tables scroll within their own region.
- Existing `components/ui` form adapters render Astryx Button, TextInput, TextArea, CheckboxInput, Selector, TabList, Table, ProgressBar and Skeleton. They translate native form handlers/refs without changing domain state. New UI can use Astryx directly after reading its API.
- File imports use FileInput and deletion uses AlertDialog directly. Radio groups use RadioList. Existing semantic forms, fieldsets, disclosures and audio controls remain native where appropriate.
- Grading/import statuses use semantic text and Banner instead of count badges. Error alerts and complementary question navigation retain their original accessible roles. English language annotations are forwarded by the shared typography adapter.
- Core styles load through the explicit cascade-layer order in `src/index.css`, before the generated theme module. Workflow-specific layout rules use Astryx tokens; control paint/spacing is owned by Astryx and the theme.

## Theme maintenance

Run `npx @astryxdesign/cli experimental theme editor set ielts ...` for theme changes, inspect `show ielts --png`, and use `theme add ielts` when changing the theme module. `themes/ielts` holds the source/settings/palette; `src/themes/ielts` is the CLI-managed app copy. Keep generated runtime files committed so CI does not need to rebuild the theme.

The installed CLI documentation has a few naming/DOM differences: the TextArea export is `TextArea`; AppShell's main landmark is a `role="main"` element; TabList needs `role="tablist"` for tab semantics; and the SideNav built-in collapse button does not apply `buttonLabel`, so the app supplies SideNavCollapseButton explicitly. Read the installed component API when extending the UI. The shell prevents the built-in skip anchor default navigation while retaining Core's focus handler, so it cannot replace a HashRouter route.

## Compatibility and verification

Routes, learning data, IndexedDB/backup formats, API clients, request bodies, grading, lesson content, selected-word IDs, session snapshots and history are unchanged. No Worker source or configuration changes are needed for this migration.

The UI UX Pro Max design decisions are in `design-system/ielts-study-desk/MASTER.md`. Flat, opaque cards/sections/navigation replace decorative glass. `ThemePreference` persists the light/dark choice separately from learning data; dark is the default. `LearningOverview` reads real stored completion/library counts and links to supported unfinished sessions; it does not invent band estimates or streaks. Collocations entry forms use native disclosures, with editing explicitly opening and focusing the existing form. Theme changes affect all learning routes while preserving their requests, drafts and scoring.


Run `npm run build`, `npm test`, `npm run test:e2e`, `npm run test:pages` and `npx @astryxdesign/cli doctor --built dist` (bundle) and `npx @astryxdesign/cli doctor --built .` (source). Tests interact with Selector through the visible combobox/listbox options and verify file import, editor focus, persistence, keyboard navigation and responsive layout on desktop/mobile. TypeScript 7 validates component declarations in the normal build; Astryx doctor's optional compiler-API prop check reports informational unavailability on TypeScript 7.

The source audit reports advisory findings for retained workflow layout classes, native semantic elements and unused legacy UI sources. The built bundle audit has no warnings or failures. These source findings are not a claim that every retained class is a new Astryx component; the migration uses Astryx controls and token-backed layout while preserving existing learning behavior.
