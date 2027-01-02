# Changelog

## Unreleased

- Show Reconnect Google Drive in the header when Drive access expires.

- Avoid redundant transfer prompts when reconnecting Google Drive after a restore that only changed local edit counters.

- Refresh Storage counts and browser usage after restoring a Google Drive copy without requiring a manual refresh.

- Refresh stale Google Drive transfer previews after local edits and resume eligible automatic uploads.

- Add the M11.2 workspace transfer foundation and optional M11.3 Google Drive connection for development. Review Local and Drive before transferring, opt into foreground uploads and resolve conflicting versions manually. Verified desktop transfers with a Google test account.

- Show dates day-first (English 07/04/2026, Czech 7. 4. 2026) across Dashboard, charts, trackers and forms. Keep native calendar selection and ISO storage.

- Wait for active module navigation before checking mobile wave colors in the browser test.

## 0.2.0 · Alpha — 2027-01-01

This update introduces a workspace landing page, reorganized Settings, customizable backgrounds and Vision Board editing and export improvements. Cloud accounts remain deferred.

### M10.15–M10.16

- Add English and Czech keyboard help and a board-local clipboard for single cards and groups, including images.
- Center rotated cards with proportional space around the board and selection. Keep full-board preview and download margins consistent while respecting print settings and manual crops.

### M10.14

- Add four application backgrounds with live samples in Appearance. Vivid is the default for new and existing workspaces. Backups preserve the choice.

### M10.13

- Align the landing page and dashboard waves using shared curves. Keep the existing sun size on Welcome and Year overview and preserve themed and simple styles.

### M10.12

- Give the landing page taller, gently staggered Horizon waves and a soft background gradient.

### M10.11

- Put mode-specific actions at the top of Settings. Keep the desktop dropdown and show a non-interactive mode label beside the mobile Settings shortcut.
- Share reset confirmation and exit behavior across both entry points.

### M10.10

- Replace the workspace dialog with a compact dropdown beside Settings on mobile and beside the period controls on desktop.
- Choose modes on the entry page only. Keep Reset Demo confirmation and offer immediate exit in both modes.

### M10.1–M10.9

- Introduce a bilingual Horizon entry page for temporary Demo and browser-only Local workspaces.
- Move switching, Demo reset and exit into a keyboard-accessible header dialog.
- Resume Local at the chosen startup page, preserve direct links and retain Local data across exit.
- Cover entry, return, reset, storage failures, workspace isolation and narrow screens in browser tests.

### M9.1–M9.12

- Organize Settings into four groups with a desktop section menu, mobile drill-down and keyboard focus restoration.
- Open Dashboard controls directly and give each tracker its own grid preferences.
- Keep workspace switching in General and separate Local storage, backup and deletion. Preserve existing settings, backups and the widgets link.

### M8.8

- Wait for Local preferences to finish saving in the Dashboard browser test and verify the active view after reload.
- Target the language selector by its accessible name in appearance tests during navigation from the Vision Board.
- Prevent edits in Settings while switching workspaces so that a theme selection cannot be silently ignored during a slow Local startup.
- Add an opt-in hosted browser test mode, a database upgrade regression test and direct links to the live app in the README.

## 0.1.0 · Alpha — 2026-12-31

### M8.7

- Published the [first public Alpha](https://dobesdaniel.github.io/horizon-within/) from [0659358](https://github.com/DobesDaniel/horizon-within/commit/06593589b2e940403c5ef4aeaaef6ec28eb0e068) through [Pages run #2](https://github.com/DobesDaniel/horizon-within/actions/runs/52923278303).
- Includes Demo, Local, Dashboard, both trackers, Vision Board, Settings and manual backups in English and Czech. Calendar remains a placeholder.

### M8.1–M8.6

- Prepare v0.1.0 · Alpha for review.
- Add the release phase, author, limitations, public issue warning and project links to About in English and Czech.
- Clarify local storage risks, include distribution notices and split Dexie from the main bundle.
- Add a manual Pages workflow, output checks, production routing tests and a release guide.

### M7.56

- Restyled the annual and long-term Demo boards with a Horizon gradient, larger landscape images and centered typography. Card content, ordering and goal links are unchanged.

### M7.55

- Added optional Symbol, Signature and Tagline branding to Vision Board previews and downloads. Choose None for an unsigned export.
- A4 and custom sizes default to Signature. Both wallpaper formats default to Symbol.

### M7.54

- Added Simple, Accent, Tinted and Colored grid cards for goals and challenges, with separate style and color settings for each tracker.
- New and legacy preferences default to Accent with module colors. Category colors fall back to the module when no category is assigned.

### M7.53

- Updated Welcome and Year overview with the A+ Brand Horizon illustration, a subtle solar glow and two responsive gradient waves.

### M7.52.51

- Renamed the frame dismissal action to Hide frame and moved it next to Fit to view.

### M7.52.50

- Removed routine save notifications from Vision Board while keeping error messages and recovery controls.

### M7.52.49

- Grouped the card picker, multiple selection and card actions in the second Vision Board toolbar row.

### M7.52.48

- Moved Export board to the right of the zoom controls below the canvas and added a download icon.

### M7.52.33–M7.52.44 and M7.52.47

- Generate one composition per shuffle. Balance row counts, limit oversized text blocks and add layered Focus frames.
- Remove the Horizon layout while keeping its palette. Add Deep gradient and vary matched backgrounds.
- Measure and fit card text, preserve intermediate sizes and warn about possible clipping.

### M7.52.23–M7.52.32

- Generate fresh geometry across all six Design for me layouts on opening and shuffling.
- Added circular, elliptical, rectangular and organic Focus arrangements around the lead card.
- Compare consecutive compositions independently of card identity and retry similar results within a fixed budget.

### M7.52.18–M7.52.22

- Added local contrast sampling for free text and transparent cards in the editor, preview and export.
- Remember applied design options per board and enable palette recoloring by default.
- Added Soft, Deep and Soft gradient backgrounds with manual overrides.

### M7.52.17

- Replaced board palette settings with a toolbar dropdown showing active swatches. New boards follow the app palette. Existing cards keep their colors.

### M7.51.1–M7.51.3 and M7.52.1–M7.52.16

- Spaced goal table actions and added history trends.
- Added board palette preferences, editable card styles, independent locks and three new layouts. Structured collage replaces Masonry.
- Added multi-selection, group transformations and single-step undo for batches containing images.
- Added zoom presets, selection fitting and saved output guides. Removed the board category filter.

### M7.47.27–M7.47.41

- Moved view selection into the header and added mobile gestures and in-session navigation memory.
- Added shared widget styles, per-widget palette binding, fixed accents and Horizon artwork for Welcome and Year overview.
- Updated daily and weekly charts with interactive results and independent history windows. Renamed Add vision and matched actions to module colors.

### M7.47.13–M7.47.26

- Added independent Dashboard views, a default selector, visibility controls and per-view reset.
- Updated Balanced, Focus and Insights and preserved existing Custom layouts.
- Added widget settings, selectable quick actions, Welcome styles, Agenda filters, monthly progress and streak charts.
- Centered daily completion and kept a single daily quote with a Vision Board draft action.

### M7.47.12

- Moved the greeting into a dedicated Welcome widget with a daily message and progress ring. Focus shows it first. Custom supports optional placement and sizing.
- Preserved earlier dashboard layouts on restore.

### M7.47.1–M7.47.11

- Added Balanced (default), Focus, Insights and Custom dashboard layouts with optional greeting, widget sizes and drag or arrow ordering.
- Added daily statistics, streaks, eight-week trends, a heatmap, relative dates and type-specific progress. Grouped completed check-ins.
- Added board rendering and localized daily inspiration with editable quote drafts.
- Preserved customized layouts from earlier Local preferences and backups.

### M7.38–M7.45

- Adopted the centered W5.3 symbol, updated light, dark and monochrome wordmarks, browser icons and application artwork.
- Added Horizon Extended and a shared library of ten themes with accessible accent pairs for light and dark surfaces.
- Introduced module swatches in Settings, independent Settings customization, appearance reset and App palette in all three creative tools.
- Kept legacy preference imports compatible and existing artwork independent from interface colors.
- Added visual checks, palette contrast tests, brand guidance and the original comparison board.

### M7.37.5

- Replace layer arrows with overlapping squares and add hover and keyboard hints. Move a card to the front or back from its context menu.

### M7.37.4

- Edit Inspire me text directly in the styled preview and hide automatic quotation marks for slogans. Saved quotes keep the setting in backups and exports.

### M7.37.3

- Show Color for solid backgrounds and Start color and End color for gradients inside the swatches. Adjust text contrast as colors change.

### M7.37.2

- Align the background matching button with solid and gradient color inputs. Use equal mode buttons and stack color controls on narrow screens.

### M7.37.1

- Preview swatches in the palette menu and selected field. Selecting a random palette uses its displayed colors.

### M7.32–M7.37

- Added HorizonWithin and eight themed palettes, four random harmony families and custom palettes of one to five colors.
- Added palette selection to Design for me, Inspire me and Board background in English and Czech.
- Persist board swatches per period and reuse them in card editing, backup and export. Preserve locked cards and photographs during automatic recoloring.

### M7.31.3

- Simplify Design for me to a single Shuffle button without preview navigation or a variant counter.

### M7.31.2

- Keep Apply design at full opacity during preview updates while blocking premature submissions.

- Keep the Design for me dialog steady while switching layouts and variants. Replace the previous preview only when the next one is ready.

### M7.31.1

- Replaced Inspire me presets with independently randomized colors and typography. Preserve generated colors when editing.

### M7.26–M7.31

- Added session undo and redo with image recovery and separate histories for each board.
- Added four local layout algorithms, preview variants, optional headings and format handoff to export.
- Added Inspire me with 153 bilingual suggestions and eight editable styles.
- Added card locks and per-board solid, gradient and image backgrounds with backup and export support.

### M7.25.2

- Removed the separate follow-current-year button. Selecting this year now enables automatic rollover.

### M7.25.1

- Simplified temporary Demo to one reset action and added filtered challenge counts to each group.

### M7.21–M7.25

- Added fast card editing, duplication, contextual actions and a compact formatting toolbar.
- Aligned tracker card content, table metadata and view controls across screen sizes.
- Replaced Not started with Active or Upcoming according to the schedule. Overdue remains independent.

### M7.13–M7.20

- Added provisional brand assets and a Long-term first period selector.
- Added board text styling, card colors, standalone text and direct rotation.
- Added compact tracker layouts, goal groups, details, history and quick challenge logging.
- Separated restoring sample data from clearing demo content. Both preserve session preferences.
- Deferred final logo design to a later visual review.

### M7.5–M7.12

- Added module palettes, remembered annual selection and Calendar placeholder.
- Added confirmation dialogs, notifications and protection for edited forms.
- Simplified goals and challenges with optional criteria, duration presets and grouped browsing.
- Added quick Dashboard writes and undo. Moved widget controls to Settings.
- Added bilingual synthetic Demo data and an empty demo action.
- Added local Vision Board PNG and PDF exports with framing and previews.
- Extended browser coverage for the new interactions.

### M7.1–M7.4

- Added week-start defaults, storage information and version, license and repository details.
- Added versioned Local export with all periods, history, preferences and image bytes.
- Added validated restore, conflict detection and confirmed Local deletion with transactional rollback.
- Added codec and browser regression coverage.

### M6.1–M6.4

- Replaced the introductory dashboard with eleven configurable widgets for annual and long-term workspaces.
- Added quick actions that open the existing goal, challenge and board editors.
- Added persistent ordering, visibility, layout reset and a configurable startup page.
- Added English and Czech labels, responsive layouts, read recovery and regression tests.

### M5.5

- Added touch pan and pinch, keyboard movement, precise fields, zoom and fit controls in English and Czech.

### M5.4

- Added category filtering, linked goal progress and safe unlinking on deletion.

### M5.3

- Added note, quote, image and goal editing with positioning, sizing, rotation and layer controls.

### M5.2

- Added optimized device uploads, image cleanup and optional goal covers.

### M5.1

- Added separate annual and long-term boards with independent content and freeform layout in Demo and Local.

### M4.4

- Added monthly challenge calendars, date-based check-ins, activity selection and progress indicators.
- Added search, combined filters, sorting within status groups and optional links to annual or long-term goals.
- Preserved challenge history when deleting linked goals in Demo and Local.

### M4.3

- Added numeric and clock-based threshold challenges, strict and inclusive comparisons, and explicit avoidance check-ins with separate missed and unrecorded days.

### M4.2

- Added weekly frequency and cumulative challenges with multiple entries per day, weekly results, decimal totals and automatic recalculation after corrections.

### M4.1

- Added Challenge Tracker with an idea backlog, scheduling, daily completion and numeric targets, percentage-based results and editable check-ins.
- Added an IndexedDB upgrade, cross-year views, cancellation and safe category removal in Demo and Local.

### M3.4

- Added goal search, combined filters, sorting, weekly history, annual-to-long-term links and mobile form refinements.

### M3.3

- Added Milestone checklists and Consistency goals with weekly activity tracking, proportional partial weeks and historical recalculation.

### M3.2

- Added Numeric and Threshold goals with localized decimal input, dated measurements, comparison rules and recalculation after history changes.

### M3.1

- Added Completion and Count goals, dated progress history, period-specific lists, stale edit protection and safe category removal in Demo and Local.

### M2.2

- Added global annual and long-term selection, shared category management and an IndexedDB upgrade preserving prior preferences.

### M2.1

- Added independent Demo and Local preferences, explicit switching, confirmed Demo reset and IndexedDB persistence for language, theme and accent.

### M1.2

- Added six accent presets, keyboard-operated choice groups and a compact tablet sidebar.
- Improved mobile navigation, responsive artwork and active link contrast tests.

### M1.1

- Added the responsive application shell, five routes, dashboard shortcuts and preview states.
- Added English and Czech navigation, three appearance modes and a central brand configuration.
- Added local quality checks and browser tests for the production subpath.
