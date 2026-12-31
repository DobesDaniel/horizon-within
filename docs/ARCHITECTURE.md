# Architecture

## Interaction refinements (M7.5–M7.12)

Feedback hosts confirmations and transient status messages. The dashboard delegates quick writes to the original stores and refreshes the snapshot. Module palettes resolve from the active route. Demo sample maps are separate from IndexedDB. ExportBoard derives visible layers and crop bounds from the current view. The renderer uses stored image blobs and domain goal progress. A pinned guide stores its output and margin. Preview and signature choices are transient.

## Settings and backup (M7.1–M7.4)

BackupPanel owns the temporary file selection, preview and confirmation. The backup codec validates structure, references, rule invariants, checksums and image decoding before any writes. The Local adapter reads and replaces snapshots with Dexie. No file parsing or image decoding runs inside write transactions. After replacement the shell reloads preferences and remounts category controls. Challenge Tracker loads on demand.

## Dashboard (M6.1–M6.4)

Dashboard reads goals, challenges and the selected board in parallel on mount and window focus. A failed read offers a retry. The shell checks local date changes on focus and every 30 seconds. Pure dashboard selectors reuse goal and challenge progress rules. Widgets have stable IDs independent of layout. The board preview uses the existing image resolver.

Quick actions pass a transient action and optional record ID via router state. The destination loads its own records, checks eligibility, opens the existing editor or focuses a milestone checklist and consumes the action via history replacement. No form values or images are embedded in URLs.

## Vision Board (M5.1–M5.5)

BoardStore reads a period snapshot, saves a revision with an optional upload and resolves image IDs. VisionItem holds content. Freeform order lists IDs from back to front and boxes map IDs to geometry. New layouts can reuse items without changing these maps. The canvas previews gestures locally and submits one change on release. Goal summaries reuse domain progress on board load. PictureView releases object URLs when the source changes or unmounts.

## Shell

The Vite entry point loads the React shell, i18next resources and Tailwind styles. HashRouter serves six routes including a calendar placeholder under the repository base path. The root opens the preferred startup screen. Unknown paths fall back to Dashboard.

The workspace hook coordinates mode changes and preference updates through PreferenceStore. Demo uses memory and Local uses Dexie. The domain validates preferences independently of React. On startup the selected workspace supplies language, theme and accent before rendering. ChoiceGroup renders controlled native radio groups. See [browser storage](DATABASE.md).

PeriodPicker updates the shared period preference. Categories uses the active CategoryStore through the workspace hook. The two adapters isolate in-memory and IndexedDB records. Category editing is shared across periods.

Goal Tracker receives a GoalStore and CategoryStore scoped to the active mode. Changing the mode or resolved period remounts the view. The shared goals domain validates entries and computes progress without React or Dexie. Both adapters enforce revisions before mutation.

Milestone completion uses step IDs in the shared entry history. The consistency domain groups entries by calendar week using UTC day indices to avoid daylight-saving shifts. It counts empty weeks arithmetically without materializing a calendar.

GoalBrowser owns filter panel visibility. The goalList function combines temporary view filters with derived statuses. WeekResults requests individual ranges from the consistency calculation. The active GoalStore resolves links within the same workspace mode.

Challenge Tracker reads the active ChallengeStore and CategoryStore. The domain evaluates daily outcomes independently of the overall success rule and derives period visibility from calendar dates. Both adapters enforce revisions and share validation.

Weekly goals and challenges share weeklyProgress and WeekResults. The calculation accepts dated records independently of their storage shape. Challenge Tracker derives each result once before grouping by status. Cumulative totals and weekly counts are independent of daily success rules.

Measured goals and daily threshold challenges share the same numeric comparison function. Goals evaluate the best reading. Daily challenges evaluate each log independently and then apply the scheduled success percentage.

ChallengeBrowser provides temporary filters and sorting. ChallengeCalendar reuses daily result rules and opens the same record editor as history. Multiple records on one date are selected by stable ID. Both tracker views resolve links through stores supplied by the active workspace.

## Planned boundaries

- Feature components render views and invoke application operations.
- Application services coordinate validation and persistence. Domain functions calculate results from typed records and explicit dates.
- Demo memory, local IndexedDB and cloud Supabase adapters will share contracts and contract tests. Clear session state and invalidate pending work on mode changes.
- Keep vision content separate from placement metadata. Reuse calculated goal progress across views.

Introduce these modules when the corresponding feature arrives. Document database constraints and migrations in DATABASE.md during M2.

## M7.13–M7.20

Tracker provides shared layout controls and native detail dialogs. Domain progress calculations supply compact and detailed views. Board content stores typography and paper separately from freeform geometry.

## M7.26–M7.31

The design module derives a new board without mutating its input. It places the title and focus first, checks rotated bounds against obstacles and permits limited overlaps only between plain photos. Preview uses the export renderer. Inspiration stores the sampled appearance on ordinary quote records. Board history is scoped by store identity and period, retains displaced blobs and uses the normal revision-checked save transaction on undo or redo. Failed writes leave the stacks unchanged. An external revision invalidates stale steps on reload.

### M7.32–M7.37 Palette flow

The domain palettes module generates colors, computes contrast and distributes swatches across unlocked text cards using usage counts and distance between card centers. PalettePicker provides selection and draft controls. Branding supplies the product palette. The board and export renderer share the same fallback ink calculation. The preview uses resolved colors and applying it never rerolls them.

## M7.38–M7.45 Appearance

Branding owns the identity and asset paths. The shared color library defines creative and module swatches. Workspace resolves preferences. The domain palette module calculates contrasting accent pairs and components/appearance.ts maps those pairs to local CSS variables. Semantic and neutral tokens live in src/styles/tokens.css. Board tools receive five resolved swatches and store selected values on apply.

## Alpha boundaries

The shared HorizonArt illustration serves Welcome and Year overview. Each tracker receives independent grid preferences. The board renderer reserves a footer for optional export signatures, leaving Dashboard previews unsigned. Demo creates its own editable sample layouts in memory.

Vite builds for /horizon-within/ with a separate Dexie chunk. The postbuild script adds license notices and validates the artifact. The manual workflow builds and tests without deployment permissions before passing dist to a separate Pages job. See [RELEASE.md](RELEASE.md).
