# Decisions

## M11.3 Google Drive

Keep Local as the working copy. A development client enables explicit Google consent with drive.appdata only. Keep access tokens in memory and bind the device checkpoint to the Google permission ID. Make automatic uploads opt-in and require review for replacements.

Drive writes create immutable snapshots with parent references. Check the latest versions before and after each upload. Concurrent writes can produce siblings, so pause for a user choice. This avoids destructive overwrites at the cost of accumulating full archives. Review retention before public rollout.

## M7.5–M7.12

- Reserve the second navigation position for Calendar without storing events. Defer Idea Pool.
- Keep a shared palette selection and independent custom module choices. Keep category colors separate.
- Current shows active and upcoming challenges. Past years open History. New records select their group after saving.
- Offer undo for the last Dashboard quick write for eight seconds. Restore through the same revision-checked store. Keep daily totals distinct from cumulative increments.
- Draw synthetic landscapes locally. Render board exports with native canvas and create a one-page raster PDF locally. No font files, external requests or runtime packages are required.

## M7.1–M7.4

- Use an explicit full Local replacement with a comparison preview and confirmation. No partial import, silent merge or Demo transfer.
- Use the documented binary .hwb container to avoid Base64 expansion and external libraries. Keep SHA-256 integrity checks separate from file authenticity and confidentiality.
- Keep weekly boundaries on saved records. The workspace default affects new rules and calendar views without recalculating existing weekly results.
- Show image bytes and an optional browser estimate separately. Browser quotas are not guaranteed capacity.

## M6.1–M6.4

- Use one widget order and visibility set per mode. Long-term suppresses year progress without changing preferences. Explicit hash routes take precedence over startup.
- Count scheduled challenges overlapping the selected year and exclude backlog ideas. Long-term covers all scheduled challenges and long-term goals. Today’s actions require an active challenge and the current year or Long-term.
- Show the five newest activity records by entry date. Annual activity filters dates to the selected year. Include overdue open goals alongside upcoming deadlines. Show active and upcoming challenge end dates.
- Use the top four board layers for the preview. Keep editing and progress entry in the source screens.
- Year progress includes the current local day. Past and future years show full and zero progress respectively.

## M5.1–M5.5

- Use HTML buttons, CSS transforms and Pointer Events. Native controls support keyboard access without a canvas dependency. Rotation is stored in degrees. Camera and filters are transient.
- Accept local raster uploads only. Remote URLs would expose requests to third parties and can break. Target 200 KB with WebP where supported, limit the long edge to 1600 pixels and keep the result even if the size target cannot be reached at reasonable quality.
- Allow cross-period goal links like Challenge Tracker. Preserve detached cards and fall back to the former goal name if a goal card has no custom title.
- Load Vision Board and Goal Tracker on demand to keep the initial bundle small.

## M4.4

- Group by derived status, then sort by start date, end date or localized title. Filters apply to the selected period and reset when switching periods or modes.
- Display a monthly calendar per scheduled challenge. Respect the configured week start for frequency challenges and use Monday otherwise. Show counts for multi-entry days without assigning daily success to a weekly or cumulative target.
- Allow one optional goal from any period in the same mode. Display related records in both modules. Never propagate progress or delete challenges when removing the goal.

## M4.3

- Evaluate threshold readings independently each day. Apply the same strict and inclusive boundary comparisons as measured goals. Recalculate historical outcomes after a rule change. Keep the measurement kind and unit fixed while entries exist.
- Treat time as a wall clock with minute precision. Midnight is the start of the selected date. Do not infer overnight ranges or convert time zones.
- Require an explicit selection on every new Avoidance day. A missing day contributes no success. Both new types use the inclusive scheduled duration and existing required-days percentage.

## M4.2

- Count each weekly activity once, even on the same date. Use the same calendar boundaries, partial-week rounding and exact success comparison as Consistency goals. Challenges require a finite end when scheduled.
- Sum positive cumulative increments in millionths to avoid binary rounding at the target. Reject unsafe scaled sums. Preserve excess and clamp only the displayed progress bar and remaining amount.
- Keep both types active through the inclusive end date. Historical edits recalculate final outcomes. Daily challenges retain their single entry per date.

## M4.1

- Filter a single challenge record by intersection with a calendar year. Show all scheduled challenges in Long-term and undated ideas everywhere.
- Both endpoint dates count. Use the local calendar day for status and UTC day differences for durations. Start and end on the same day is valid. Only past days without entries appear in the missing count. The overall denominator includes every scheduled day.
- Round required successes up from an integer percentage between 1 and 100. A numeric day succeeds at or above its minimum. Allow zero readings and positive targets, using the existing decimal input precision. Keep type and unit fixed while logs exist. Editing the target recomputes past results.
- Dated logs can be corrected within the interval through today. A second save for the same date replaces the record. Prevent schedule edits that would orphan logs. No automatic goal progress updates.

## M3.4 — Goal History and Refinement

- Keep filters temporary and scoped to the current view. Search titles without case or accent sensitivity. Use localized title ordering by default and for ties. Deadline sorting uses the weekly end date for Consistency, earliest first and undated last. Priority sorting places high first and unassigned last.
- Allow one optional long-term reference per annual goal. Display related statuses without automatic progress propagation.
- Show up to eight weeks per page, newest first. Show empty closed weeks as missed and keep open weeks separate from final results.

## M3.3 — Milestone and Consistency

- Require at least one equally weighted step. Retain the step ID on rename. Require explicit removal of its completion before deleting a completed step.
- Each dated activity counts once, including multiple activities on the same day. Default to Monday, three weekly activities and 100% of weeks. Store week start per goal.
- Include both dates. For partial weeks require ceil(frequency × eligible days / 7). Count empty closed weeks as unsuccessful. Exclude open weeks. Compare exact fractions to the selected percentage.
- Fixed schedules finish after the last day. Open schedules have no automatic completion. Corrections and rule changes recalculate all weeks. Reject dates that would orphan existing activities. Pausing stops new logging but does not shift calendar boundaries.

## M3.2 — Numeric and Threshold

- Numeric uses inclusive maximum or minimum performance. Threshold also supports strict comparisons. A qualifying historical reading keeps the goal achieved unless edits invalidate it. Baseline is reference only.
- Latest means greatest calendar date, with insertion order breaking same-day ties. Distance is the absolute difference from the latest reading to the boundary.
- Accept decimal comma or point and up to six fractional digits within ±1 billion. This keeps scaled differences inside the safe integer range. Lock the unit while history exists to avoid reinterpreting measurements.

## M3.1 — Completion and Count

- Keep goal type and period fixed to preserve history semantics. Accept backdated entries through the browser's current local day. Period groups goals without restricting entry dates.
- Completion has at most one unit entry. Count sums positive integer increments and preserves excess above target. Correct mistakes by editing or deleting entries.
- Active tracking derives Active, Upcoming, In progress, Completed or Ended below target. On hold and Cancelled override derived status until reactivated. Overdue applies after the deadline except for completed or cancelled goals.

## M2.2

- Represent periods as a shared selection. Selecting the current year in the picker enables automatic rollover. Other years stay fixed. Preserve existing saved selections when switching to and from Long-term.
- Seed categories once per store. Keep localized defaults and custom names independent of icons. Confirm deletion across all periods.

## M2.1

- Start in Demo and remember explicit mode choices separately from workspace preferences.
- Keep Demo preferences in memory across switches until reset or reload. Use Dexie for Local only. Read and validate before writing changes. Keep invalid stored data intact.

## M1.2

- Use native radio groups for mutually exclusive preferences. Arrow keys move the selection and a checkmark identifies it without relying on color.
- Keep accent colors independent of workspace content and illustrations. Teal remains the default. Defer persistence until M2.

## M1.1

- Use React, TypeScript, Vite and Tailwind. Use native controls for the preview. Add component libraries when interaction complexity warrants them.
- Use hash routes with the Vite base /horizon-within/ so refreshes load the same static entry point. Verify auth callbacks before enabling Cloud.
- Use English and system appearance by default. Keep the product tagline unchanged in both locales.
- Build Demo and Local first. Verify backup before provisioning Cloud.
- Defer deployment. Review GitHub Pages password guidance, shared-origin storage, Supabase email delivery and free limits before approving Cloud. No paid services are authorized.

## M7.13–M7.20

Use installed fonts to keep the board offline and avoid external requests. Share tracker controls across goals and challenges while preserving separate domain rules. The owner deferred logo approval to later visual polish.

## M7.21–M7.25

Derive Upcoming from a future consistency start date. Use Active for goals awaiting their first entry. Group both with In progress for browsing. No stored status needs migration. Keep independent image ownership on duplicate by saving a new blob ID in the existing board transaction. Keep the final logo review for later polish.

## M7.26–M7.31

Use local deterministic layout proposals and an original bilingual catalog without network calls, new dependencies or paid services. Treat history as session state. Limit each board to 50 steps and an estimated 32 MiB. A lock protects geometry, layer controls and deletion while allowing text edits. A duplicated card does not inherit lock or title designation. Background photos use the existing optimized image pipeline.

## M7.31.1 Random quote styling

Sample style properties locally when opening Inspire me or requesting a new look. Bound foreground retries and fall back to black or white for contrast. Store resolved values to preserve the same design across edits, exports and reloads.

## M7.32–M7.37 Board color ownership

Store a snapshot of the chosen swatches per board so changes to branding or preset definitions leave existing work intact. Board background can set or clear swatches before the first card. Design for me saves the palette on apply. Inspire me changes only the inserted quote. UI accents stay independent.

## M7.38–M7.45 Appearance

W5.3 supersedes the earlier logo deferral. Horizon is the default and Horizon Extended is optional. Creative palettes can use lighter fills than interactive controls. Settings has a sixth independent accent. For Custom, App palette uses the five content modules in navigation order to respect the board limit. Appearance reset also covers tracker cards as of M7.54.

## M7.47.1–M7.47.11 Dashboard

Use one widget registry and shared domain calculations for the three presets and Custom. Store only the selected preset and one editable layout per mode. Changing presets preserves Custom. Editing a preset copies its resolved order, visibility and sizes to Custom. Use native drag events with keyboard and touch arrow buttons.

Calculate daily results from the tracker rules, excluding cancelled challenges, ideas and aggregate targets. Missing days count in the denominator through today. Ignore future days and dates outside the selected year. Use the preferred week boundary for charts and each challenge's own schedule for frequency targets. Keep the optional greeting in preferences. Render the board through the local export renderer. A daily quote opens an unsaved draft using the existing one-shot navigation action.

## M7.47.12 Welcome widget

Focus places Welcome first and removes the duplicate ring from the check-in list. The greeting only appears in this widget. Use dailyReport for the count, with a separate empty state and exact thresholds for zero, partial, halfway and complete. Keep the saved name optional and independent of visibility. Preserve existing Custom layouts by hiding the new widget during migration.

## M7.47.13–M7.47.26 Independent views

Supersedes the shared editable layout decision. Keep the current view in dashboard component state and store the default separately. Persist a complete configuration only for edited views. Resolve untouched presets from domain defaults and use the earlier saved order as the initial Custom view. Reject unknown stored settings during import. The greeting name remains shared across views. Agenda filters dated records independently of the challenge list. Calendar data can join those records when the calendar is implemented. No calendar storage or external services are introduced.

## M7.47.27–M7.47.41 Dashboard navigation and appearance

The shell owns the transient view selection across route and period changes. Mode changes and hiding the selection clear it. A native mobile picker complements horizontal gestures. Keep the two history windows independent and compute daily results once for the longer window.

Store sparse visual overrides per view and widget. Resolve a named palette separately from its selected accent so a module or swatch can follow the app or stay on a pinned palette. A fixed accent uses the existing contrast adjustments. Branded artwork always uses the identity palette. Themed artwork follows the resolved palette. Older explicit Welcome styles survive upgrades.

## M7.52 — Board editing

Selection is temporary and uses existing card IDs. Partial updates preserve unrelated fields. A batch uses one revision and one history step, including every displaced image. The existing storage transaction validates all image references before writing. Board defaults and saved output guides are optional. App palette tracking resolves at use time so switching themes does not repaint saved content. The guide stores format and margin, while the viewport stays session-local.

## M7.52.17 — One palette per board

The toolbar owns the board default. Creative tools receive resolved colors and cannot overwrite that preference. App palette follows appearance changes. A fixed palette keeps its swatches. Existing cards retain their own colors until explicitly restyled. Only custom swatches need a separate editor.

## M7.52.18–M7.52.22 — Adaptive board styling

Resolve automatic ink at render time. Editor and export sample their own crop at the card center. For photographs use a small in-memory luminance map and a subtle shadow. Manual ink takes precedence. The contrast target applies to the sampled color. A varied photograph cannot guarantee uniform contrast across the entire text.

Save design preferences with the applied board revision. Keep layout-dependent rotation and overlap defaults until explicitly overridden. Store adaptive background tones with fallback colors and resolve them against the active board palette. A different palette picked within a tool produces fixed colors.

## M7.52.23–M7.52.32 — Variable board compositions

Each dialog starts with a random seed. The domain derives slots from the seed, format, layout and movable card count. Placement then handles text, image aspect ratios, locks and collisions. Applying a design uses the rendered draft. No seed or shuffle history is persisted.

Shuffle compares normalized centers and extents using symmetric nearest-neighbor distances. It ignores card identity, translation, scale, fixed cards and the heading. Try at most six seeds (two above 80 items), accepting a sufficiently different candidate early or choosing the most distinct valid result. This bounds retries when constraints leave few possible arrangements. The post-release wallpaper and print enhancements remain separate.

## M7.52.33–M7.52.44 and M7.52.47 — One composition per click

Supersedes the similarity retry policy of M7.52.30. Shuffle produces a single seeded layout. Users can shuffle again. Candidate scoring and search are deferred indefinitely. Deterministic collision handling, row distribution and text fitting operate within that one layout. Focus uses geometric layers. Horizon has been retired as a layout, while its palette and previously placed cards remain available.

The browser provides font measurements to the layout rules. The board stores the chosen size, not the measurement context. Auto-fit respects design locks. Geometry locks prevent automatic growth. A preview warning indicates possible clipping. Background matching varies among four derived tones.

## M7.53–M7.56 and M8.1–M8.6

Reuse shared artwork and palette tokens. Keep tracker card presentation in preferences and export marks outside saved board content. Demo layouts change presentation only.

The package version is the numeric release identifier. The branding configuration supplies the independent Alpha, Beta or Stable phase. Use patch increments for fixes, minor increments for feature sets and 1.0.0 for the first stable version. Milestone numbers never determine versions. Keep changes under Unreleased until publication.

Prepare a static, account-free Alpha before Cloud. Manual dispatch separates publishing from daily commits. Only the deployment job has Pages and OIDC write permissions. Production output is restricted to public assets, notices and compiled files. Reassess shared-origin storage and authentication hosting during M11.1 for BYOS and M19.1 for Cloud.

## Temporary feature branches after the first Alpha

Keep `main` ready for fixes and manual deployment while larger changes are in progress. Start one temporary feature branch per major milestone from current `main`. Small fixes and documentation may land directly on `main`. The owner manages Git operations in GitHub Desktop and removes temporary branches after merging. Run the complete README checks before merging feature work.

This keeps unfinished features out of maintenance releases without a permanent integration branch, mandatory pull requests or separate release branches. Version changes belong to release preparation. Publishing from `main` remains a separate, explicitly approved action. See the [branch workflow](../CONTRIBUTING.md#branch-workflow).

## Post-Alpha priorities — M9 through M11

The owner approved the [roadmap](ROADMAP.md) for planning. Implementation, infrastructure and deployment are separate decisions.

- M9 groups Settings by purpose so new modules can add controls without extending a single page. Use a persistent secondary menu on wide screens and a list with a return link on smaller screens. Section fragments keep links shareable without writing navigation state into preferences or backups. M10 replaces the mode badge shortcut with workspace actions. See [Settings](SETTINGS.md).
- M10 moves workspace access to a minimal entry page and a workspace menu. Use the site root for entry and retain explicit module links. M10.11 consolidates workspace actions in Settings, keeping the desktop shortcut and a static mode indicator beside the mobile gear. A future authenticated profile can use the same card. Remember Local through the existing mode key. Exit removes that choice while retaining IndexedDB. See [workspace access](WORKSPACE_ACCESS.md). Defer a tutorial for later review.
- M11 prioritizes optional Google Drive and OneDrive sync for Local users before operating a hosted service. Evaluate Apple support separately. Defer invite-only Supabase accounts to M19. Both approaches should provide reliable access to the same personal workspace across devices. Refresh on entry, return and save, guard against stale writes and expose failed saves. Avoid real-time infrastructure for the first iteration. Keep transfers explicit and preserve Demo and Local isolation.

## M10.14

Store appBackground with workspace preferences. Existing preferences and older backups without the field use Vivid. Reject unrecognized values during import. Use a decorative, non-interactive layer behind the workspace so board editing and export retain their own background.

## M10.15–M10.16

Keep one in-memory clipboard per mounted Vision Board. Capture image blobs before cutting and assign independent IDs on paste. Never read or overwrite the operating system clipboard. Each cut, paste or duplication goes through the existing board history as one change.

Share rotated bounds between the editor and export renderer. Use proportional insets for automatic fitting, accounting for footer space before centering. Preserve explicit A4 margins and manual crops. Camera changes do not modify card geometry.

## M11.1 — Personal storage feasibility

The [provider review](BYOS.md) recommends a synthetic Google Drive round trip first. Keep standalone Local and Demo access. Defer automatic iCloud sync and require proof of safe concurrent writes before enabling automatic uploads. Live integrations require separate approval.

## M11.2 — Provider-independent workspace transfer

Keep the provider contract limited to revisioned files. Reuse Local snapshot validation and transactional replacement. Separate sync v2 from manual backup v1 to preserve existing exports. Keep period selection on each device. Stop on conflicting edits, unknown modules or missing remote files. See [transfer rules](BYOS.md).
