# HorizonWithin

<a href="https://dobesdaniel.github.io/horizon-within/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-dark.svg">
  <img alt="HorizonWithin" src="public/brand/logo.svg" width="360">
</picture></a>

**[Open HorizonWithin ↗](https://dobesdaniel.github.io/horizon-within/)** · v0.2.0 · Alpha

*See beyond. Grow within.*

A free, source-available personal development workspace by Daniel Dobeš.

The live version is shown in Settings → About. Try Demo without an account or choose Local on the landing page to save your work in this browser. Calendar is a placeholder. Cloud accounts, synchronization and PWA installation are deferred. See [release checks and limitations](docs/RELEASE.md).

Choose Demo or Local on the [entry page](docs/WORKSPACE_ACCESS.md). Development builds can optionally connect Local to [Google Drive](docs/BYOS.md). Desktop transfers were verified in Edge and Chrome. See the [roadmap](docs/ROADMAP.md#approved-priorities-after-alpha) for later providers.

## Workspace preview

Explore the linked sample workspace in English or Czech. Settings → Reset Demo regenerates examples relative to today and restores default categories while keeping session preferences. Reloading starts a fresh sample session. Local stays separate.

Choose Long-term or the remembered year. Open the arrow to browse five years at a time or type a year and press Enter. Selecting this year follows the calendar into January. Other years stay fixed until you change them.

Open Settings → Goal Tracker or Settings → Challenge Tracker to customize grid cards. Goal Tracker and Challenge Tracker each start with Accent and the module color. Simple keeps a neutral surface, Accent adds a top stripe, Tinted uses a light wash and Colored fills the card with a contrasting foreground. Choose Category to follow each assigned category color. Unassigned cards follow the module palette. Table view stays neutral. Reset appearance restores both trackers along with the app palette and theme. Backups include the two choices for each tracker.

Dashboard, charts, trackers and date fields show the day first (07/04/2026 in English and 7. 4. 2026 in Czech). Type a date or use the calendar icon. The native calendar popup follows the browser locale. Goal Tracker starts with active goals. Recommended order puts overdue goals first, then considers priority, due date, progress and name. Use the group buttons to see completed or archived goals. Each tracker remembers its grid or table view independently. Open the title for details, the history button for dated entries and the ellipsis for editing and deletion. Check in records a new daily completion directly. Log activity adds one frequency entry. Use Log with details for a note or Calendar for a different date.

Both trackers show group counts for the selected period, search and filters. Current includes active and upcoming challenges. History includes successful, unsuccessful and cancelled challenges. Ideas are visible in every period. Both trackers place Grid and Table on the right of the status groups. On narrow screens these controls can wrap. The Active goal group includes active, upcoming and in-progress goals. Use the status filter to isolate one state. Goals without a future start are active immediately. A deadline can make a goal overdue independently of its tracking state.

Double-click or double-tap a Vision Board card to edit it. Right-click, hold for half a second or press Shift+F10 on a focused card to edit, duplicate, change layers or delete. A duplicate keeps goal links and owns its own image. Use Additional options for category, description, links and the optional name of standalone text. The text toolbar supports bold, italic, alignment and custom color.

Demo starts with a Horizon-themed Vision Board in each workspace. Reset Demo restores the original arrangement and discards temporary Demo edits. Local boards are unaffected.

In Vision Board → Export board, choose Branding before previewing. None removes the mark, Symbol adds the icon, Signature includes the name and Tagline adds “See beyond. Grow within.” A4 and Custom start with Signature. Desktop and Phone start with Symbol. Each preset remembers its choice while the export component stays mounted. The lower-right mark sits inside the margins. The composition may shrink to leave room for it. Transparent PNGs use the mark for light backgrounds. Check the preview before downloading, especially for photos and very small outputs. The original board stays unchanged.

On Vision Board choose Free text for a heading without a card. Text style offers five system fonts, four sizes, alignment, bold, italic and text color. Availability depends on your device. Check contrast against the canvas and export background. Drag the top handle to rotate, hold Shift for 15-degree increments or double-tap the handle to reset. Exact rotation remains available in the editor. Calendar is a placeholder between Dashboard and Challenge Tracker. On mobile, use the gear at the top to open Settings.

Settings → Appearance offers System, Light and Dark with ten palettes or Custom. Horizon is the default. Horizon Extended adds blue, cyan and coral accents. Custom assigns independent colors to all six sections. Application background offers Plain, Subtle, Balanced and Vivid (default). The waves follow each module accent and stay outside Vision Board exports. Reset appearance restores System, Horizon, Vivid, default custom colors and tracker card styles. Other settings and board artwork stay intact.

Design for me, Inspire me and Board background share the [brand palette library](docs/BRAND_GUIDELINES.md). App palette follows the active colors. Fixed palettes stay independent of appearance changes. See the [original comparison board](docs/brand/identity.png).

## Settings and backup

On wide screens, use the section menu beside the current panel. On narrow screens, choose a section and use **All settings** to return. You can bookmark any section. See the [Settings guide](docs/SETTINGS.md) for all controls and mode differences.

In General, choose Monday or Sunday for calendars and new weekly schedules. Existing frequency challenges and consistency goals keep their own rules. Settings also includes language, startup page, theme, accent, dashboard controls, shared categories and app information.

In Local, open Settings → Data & backup → Export backup. Check that the .hwb file downloaded and keep a private copy outside browser storage. It includes preferences, categories, all years, long-term data, history, board layouts and images. It is **not encrypted**. Demo changes are temporary and excluded.

To restore, close other tabs, export the current workspace first, then choose a trusted .hwb file. Compare the counts, acknowledge the loss of current data and confirm replacement. This replaces the entire Local workspace without merging. Cancel to leave it untouched. Delete Local data uses a separate confirmation and restores defaults. Neither operation removes downloaded files.

Storage reports stored image sizes separately from the browser estimate, which can include other apps on the same origin. See [backup format and limits](docs/BACKUP.md).

## Dashboard

Switch views beside the Dashboard heading. Desktop shows the active label and icons. On mobile, use the picker or swipe horizontally across a non-interactive area. Balanced opens with the year, summary numbers, quick actions, weekly activity, Agenda and recent activity. Focus pairs check-ins with active challenges and shows a simple streak list. Insights combines trends, daily completion, streak bars and monthly year progress. Custom keeps your previous personal arrangement. An explicit view selection survives navigation and period changes. Opening or reloading the app, changing storage mode or hiding that view returns to the configured default.

In Settings → Dashboard, choose the default separately from the view you are editing. Each view has independent visibility, order, sizes and widget settings. The default must remain visible. Drag rows or use the arrow buttons. Compact reduces padding, Standard fits a column and Wide spans the row. Narrow screens stack the columns. Restore default layout resets just the edited view. Local remembers changes in this browser. Demo resets on refresh.

Use the settings icon beside a widget for its options. Choose quick actions individually. Focus omits the duplicate check-in shortcut by default. Welcome offers Simple, Branded and Themed styles, an optional name shared across views and independent date, message and ring controls. You can also limit lists, hide completed checks or switch chart styles. Streak bars compare each run with the current longest. Monthly segments use actual month lengths. Long-term omits annual progress.

Agenda includes overdue goals and goal deadlines for the next 30 days by default. Choose today, 7 days, 30 days or all upcoming dates. Bounded windows include today. Overdue goals have their own switch. Challenge starts and ends are opt-in. Calendar remains a placeholder. Daily inspiration shows one quote per day. Use the bottom-right action to open an editable Vision Board draft.

Daily statistics count scheduled daily challenges through today. Frequency and cumulative challenges have separate targets and remain available for logging. A missing entry today keeps yesterday’s streak until the day ends. An explicit miss breaks it. Weekly and daily success each keep 4, 8 (default) or 12 weeks including the current partial week. Hover, tap or focus a point or day to see its date and result. Dates outside the selected year or without daily challenges have no rate. Expand the heatmap for dated counts.

Dashboard appearance controls all views. Choose Simple, Tinted or Accent and a color source. Module colors connect actions and metrics to their respective trackers. Dashboard color uses one accent. Follow app palette tracks the active palette (initially Horizon). Selecting a named palette pins that widget to it. A numbered swatch follows its position in that palette. Fixed color keeps an independent accent, adjusted for contrast in light and dark modes. Use default removes an individual override.

Welcome and Year overview use Brand Horizon B+ by default. Three waves share their curves with the landing page and partially cover a softly lit sun. Themed uses the resolved widget palette for the horizon, while Simple omits the illustration. Year overview can hide the date, tagline or year meter.

Use Quick actions to add a goal, challenge, idea or vision item. Log progress and Today’s check-in support inline entries. Tap a checkmark to complete, +1 to count, or enter a reading. Daily values replace the day’s total. Cumulative entries add increments. Select the title to open the full editor or checklist. Undo restores the previous record for eight seconds after the last quick save while the Dashboard stays open.

## Vision Board

### Design variations

- Balanced spreads cards evenly across centered rows. Photos fill their slots with a centered crop.
- Creative collage varies density, offsets and proportions. Structured uses uneven columns. Playful allows more displacement than Natural.
- Focus uses a variable central card and one or more circular, elliptical, rectangular or mosaic layers.
- Bento divides space into nested blocks with variable split directions and proportions.
- Editorial varies the lead side or uses a banner, with weighted columns below.

The format guides proportions. Locked cards, image ratios, long text and minimum sizes can shift cards away from the ideal shape.

### Selection and output

- Ctrl/Command-click cards or Shift-drag a rectangle. On touch, tap Select multiple and tap cards. Ctrl/Command+A selects all outside text fields. Escape clears selection. Drag the selection or use arrow keys. Fit selection centers the chosen cards with at least 8% clearance on each side.
- Open Keyboard shortcuts beside the zoom controls. With cards selected, use Ctrl+C to copy, Ctrl+X to cut, Ctrl+V to paste, Ctrl+D to duplicate and Delete to confirm removal. On Mac use Command. The internal clipboard holds one selection including pictures until you leave the board. Pasting selects the copies, moves them 32 board units diagonally per paste within board limits and preserves relative placement. Locked cards block cutting and deletion of the selection. Duplicates are unlocked. Undo reverses each change as a group.
- Change a single property across selected cards. A− and A+ step each card from its own size. More actions offers alignment, distribution, scaling, layering, duplication and deletion. One operation creates one undo step. Selection is temporary.
- Lock position protects geometry and layer controls. Lock design excludes a card from automatic and batch restyling. Full lock also prevents deletion. In the card editor, Randomize design and Reset design leave content intact.
- Fit adjusts the canvas to the available screen space. At 100% a board unit occupies one CSS pixel. Whole-board export fits all content independently of zoom. Save output guide retains the output format and A4 margin for this workspace. The guide crops the visible region, so pan and zoom affect framed export. Remove saved guide clears the preference.
- In Goal Tracker, open the history icon to review, edit or remove entries. Trends show measurements or cumulative counts and milestones in entry order, starting at two entries.

### Creative tools

- Undo and Redo work per mode and period during the current page session. Use Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z. On macOS use Command+Z or Command+Shift+Z. Editing fields and open dialogs keep their own shortcuts. A drag and a whole design each count as one change. New edits discard the redo branch. Reloading, resetting Demo or replacing Local data clears the corresponding history. Each board retains at most 50 steps and an estimated 32 MiB of snapshots and displaced image data.
- Design for me works on the whole board. Compare Balanced, Focus, Bento and Editorial. Creative collage has Structured (formerly Masonry), Natural and Playful arrangements. Each opening starts with a fresh seed. Shuffle generates one composition per click. Click again for another arrangement. With movement disabled, few cards or many locks, variation can be limited. Only the applied design enters board history. Focus starts with the selected movable card when possible. Choose Current board, A4, Desktop, Phone or Custom. An explicit format becomes the initial export preset. Preview the result, then apply or cancel. Under Additional options choose whether to preserve formatting, resize, rotate or allow limited photo overlap. Locked cards and very long text may constrain placement. Check the preview and adjust individual cards before printing.
- Use Free text and select Use as board title to reserve a heading. Only one text can be the title. No space is reserved without one. Select a card and use the lock button or its context menu to protect position, size, rotation and deletion. Text remains editable. Duplicates start unlocked without the title designation.
- Use the Board palette dropdown in the toolbar. Its name and swatches show the current selection. App palette follows appearance settings by default. Choose a fixed preset, Random palette, Custom palette or No palette. Use arrows to browse, Enter to select or Escape to cancel. Selection saves immediately per workspace. Only Custom palette opens an editor. Select it again to edit, or select Random palette again to reroll.
- New cards, Inspire me, Design for me and Board background use this default. Changing it leaves existing cards intact. Tool-specific palette choices stay local to that operation. With a palette, Design for me initially enables Change card colors and Match board background. Manual backgrounds and photos opt out of matching unless explicitly replaced. Apply design saves Additional options for this board. Cancel discards the draft. Rotation and overlap follow the layout until explicitly adjusted. Match board background selects a derived tone for each design. Auto-fit text measures the content at the selected font, independently of Preserve text formatting. It can use intermediate sizes from 14 to 52 px. Disable it for fixed typography. If a card is too small, allow resizing or shorten the text. Review the preview before applying, especially for dynamic goal data. Design locks are respected.
- Choose a color count from one to five for Custom palette. Match board background uses the first swatch for solid fills or the first and last for gradients. Saved colors appear first in the card editor.
- Inspire me starts with random colors when No palette is selected. Choose a palette to limit the background colors of new quotes. New style refreshes a random palette. Adding a quote leaves the board palette unchanged.
- Inspire me offers 153 bilingual suggestions across nine topics. Click or tap the preview to edit up to 300 characters. Automatic quotation marks disappear while typing. Turn off Show quotation marks for slogans. You can also change this option when editing a saved quote. New style randomly combines colors, font, size, alignment, bold and italic while preserving your draft. New quote keeps the look. Changing topic, language or suggestion replaces the text. Added quotes keep their language and appearance. Use Free text for a board heading.
- Choose Soft, Deep, Soft gradient or Deep gradient under Board background for shades derived from the board palette. They follow palette changes. Choosing another palette inside the tool creates a fixed result. Use Solid color or Gradient for manual control.
- Select the checkerboard swatch for a transparent card. Free text and transparent cards automatically adapt to the background. Use Auto contrast in the typography controls to clear a manual text color. Image contrast uses a small sample at the card center and a text shadow. Check the export preview when the image is busy or the crop changes.
- Board background supports the default canvas, a solid color, a diagonal gradient or an optimized local picture. The background fills the visible canvas and the export area. Image cropping depends on aspect ratio. Transparent PNG omits the background. A4 keeps the margin separate.

All creative operations run locally in the loaded application. They require no account or external generator.

Choose a year or Long-term. Add a note, quote, image or goal card. Use the second toolbar row to select cards and access locking, editing, layer controls, deletion and duplication. Optional categories and goal links remain in the editor. Reopen the board after changing goals to see updated results. Deleting a goal keeps its cards.

Drag a card to move it and use its corner to resize it. Pan the background, pinch to zoom or use the zoom buttons. Fit to view centers all cards, including rotated corners, with at least 5% clearance per side. Select a covered card from the list to edit it or change its layer. The overlapping-square buttons move it one visible layer backward or forward. Hover or focus with Tab for a hint. Right-click, long-press or use Shift+F10 to move directly to the front or back of the visible stack. Locked cards cannot be reordered. With a card focused, arrows move one unit and Shift + arrows move ten. Edit → Position and size provides precise coordinates, dimensions and rotation. Moves save silently on release. Storage errors remain visible with a reload option. Demo data lasts until reset or reload. Local data stays in this browser.

Choose JPEG, PNG or WebP files up to 20 MiB and 40 megapixels for cards or goal covers. Provide alternative text for board images. Photos are resized locally. Keep originals separately. Replacing or deleting an image removes its stored copy. No remote image requests are made.

### Export a visual

Whole-board Desktop, Phone and Custom exports reserve at least 5% on each side for card clearance. A4 uses the chosen print margin (10 mm by default). Manual frames keep the chosen crop. The preview and download use the same rendered image.

Choose Export board at the right edge below the canvas, alongside the zoom controls. On narrow screens the button wraps. Hide frame sits beside Fit to view while the guide is visible. It returns to whole-board export without deleting a saved guide. Frame guidance appears below the controls.

Choose Export board. A4 uses a single PDF page with 10 mm margins by default and optional landscape orientation. Desktop (3840 × 2160) and Phone (1440 × 2560) produce PNG files. Custom offers PNG or PDF from 64 to 8192 pixels per side, up to 16 megapixels. The board fits the visible category selection by default. Use Frame on board to pan and zoom before reopening export. Review the preview before downloading. The image renderer uses a light print style and embeds raster content in PDF. Use a Local backup for editable data.

## Trackers

Choose a year or Long-term when adding a goal. Completion criteria are optional for one-time goals. Open Additional options to assign a category, priority, deadline, motivation, cover or related goal. Tracking starts active.

New challenges default to 30 days including the start date. Use 7, 30 or 90 days or edit the end date. Required success defaults to 100% where applicable. Open Additional options to adjust it or add a goal link. Current includes active and upcoming challenges. Ideas, History and All are separate views. Past years open on History.

Open Challenge Tracker to save an undated idea or schedule a challenge directly. Daily completion records a completed or missed day. Daily numeric target compares a single absolute daily reading with a positive minimum. Enter the day's total, not a new increment. Use Check in to select a date. Saving replaces that day's reading and note. Deleting the entry returns it to No entry.

For daily challenges, all dates from start through end count toward the required percentage. For example, 80% of 31 days requires 25 successful days. Results become final after the last day and recalculate after corrections. A challenge spanning two years appears in both. Long-term shows all challenges. Ideas are visible in every period. Demo changes disappear on reset or reload. Local changes stay in this browser profile.

Open Goal Tracker in the desired year or Long-term. Use Completion for a single result and Count for a cumulative positive integer target. Numeric tracks a personal best in either direction. Threshold supports strict and inclusive boundaries. For example, two runs of 6 km and 5 km do not meet a 10 km Numeric goal.

Use Add measurement for dated readings. Enter a comma or decimal point without thousands separators. The optional baseline is shown for reference. The unit is fixed while readings exist. Latest and best can differ. The distance shown is the absolute gap between the latest reading and the target, so zero does not imply success for strict comparisons. Open Progress history to correct or delete records. Editing a target recalculates the result. The type and period are fixed at creation.

Choose Milestone for a checklist. Check a step to record completion today. Edit its date and note in Progress history. Unchecking removes the record after confirmation. Rename or add steps in Edit.

Choose Consistency for weekly activity tracking. Set a start, optional inclusive end, weekly frequency, week start and required percentage of successful weeks. Log one entry per activity. The current week is displayed separately. A fixed period is evaluated after its last day. Leave the end empty to keep tracking indefinitely.

Search goal names with or without accents. Open Filters and sorting to combine category, type, priority and status or to order by title, deadline or priority. Reset filters clears the search and filter fields. Group counts reflect matching goals. Open Progress history on a Consistency goal to review weekly results in groups of eight.

Create a Long-term goal first, then select it when creating or editing an annual goal. Each side shows the other goal's title and status. Progress stays independent. Deleting the long-term goal removes the links while keeping annual goals and their entries.

Local goals remain in this browser profile. Demo goals disappear on reload or reset. Use Settings to export a Local backup. Avoid relying on this preview as the only copy of important information.

At the site root choose **Try Demo** for temporary samples or **Use locally** for your own data. Local resumes at your selected startup page. Valid module links open the requested page. Opening the root after Demo shows the entry page again.

Choose **Settings → Exit Demo** or **Settings → Exit workspace** to return to the entry page and choose another mode. Exit ends the temporary sample session and stops automatic Local return. It does not erase or lock local records. Anyone using this browser profile can select Use locally again. On phones the header shows the current mode. Tap the Settings gear and choose an action from the workspace card at the top. Desktop also offers a shortcut in the header.

Use the header to follow the current calendar year, pin a past or future year or select Long-term. This selection applies across screens. In Settings, add, edit or delete categories shared across periods. Eight defaults follow the interface language until renamed. Local stores your selection and categories in IndexedDB. Reset Demo restores the original categories.

For Weekly frequency, set activities per week, a Monday or Sunday start and the required percentage of successful weeks. Log each activity separately. Expand Progress history to review closed and current weeks. The first and last partial weeks use proportional targets rounded up.

For Cumulative total, set the overall target and optional unit. Add each positive increment separately. Multiple entries on the same day are supported for both new types. Edit or delete individual records in history. Totals can exceed the target. Challenges remain active through the last scheduled day.

For Threshold, choose a number or time of day and one of four comparisons. A reading at 07:00 misses a strict before-07:00 rule but meets an at-or-before rule. Clock times are compared within one calendar day, with midnight first. Numeric boundaries support negative values and decimal commas. Editing a boundary recalculates past results. The value type and unit are locked while entries exist.

For Avoidance, name the rule you want to follow. Choose Rule followed or Rule broken for each day. There is no default answer. A missing entry cannot count toward success. Deleting a record restores No entry.

Use the Challenge Tracker search and filters to narrow the list by name, category, type and status. Sorting by start, end or title applies within each status group. Select Ideas to review the backlog. Search ignores case and accents.

Open Calendar on a scheduled challenge. Select a daily date to log or correct the result. For weekly and cumulative challenges, select a date and choose a new entry or an existing activity. The plus sign shows the number of records. Future days and cancelled challenges are read-only. Daily check-ins and progress history remain available outside the calendar.

Choose an optional annual or long-term goal in the challenge editor. The goal shows its related challenges. Logging an activity does not advance the linked goal. Deleting the goal keeps the challenge and its history.

## Local development

Use Node.js 24 and npm. No environment file or cloud account is required.

~~~sh
npm ci
npm run dev
~~~

Open the printed URL including `/horizon-within/`. To check the project, run the following from the repository root.

~~~sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run test:drive
~~~

Browser tests require Microsoft Edge. The standard suite serves the production build on port 4173. The Drive suite uses port 4236. Use `npm run preview` separately to inspect production manually.

## Privacy and deployment

The preview uses no backend. Local preferences belong to the current browser profile and origin, including the port. Clearing site data can remove them. Backups are manual. There is no cross-device sync. If storage is unavailable, check site permissions and retry. See [storage details](docs/DATABASE.md). Invite-only cloud hosting and authentication require separate approval.

The separate Drive suite builds with a synthetic client ID and simulates Google authorization and storage. It needs no Google account. Leave VITE_GOOGLE_CLIENT_ID unset for the standard build.

Vite builds static files in `dist/` for the GitHub Pages project path with hash routing. The [manual workflow](.github/workflows/pages.yml) only publishes a checked build after a deliberate dispatch from main. A push cannot publish the app. See the [release guide](docs/RELEASE.md) before publishing updates. Client environment variables are public. Never put secrets in them.

See the [specification](docs/PROJECT_SPEC.md), [roadmap](docs/ROADMAP.md), [architecture](docs/ARCHITECTURE.md) and [contribution guide](CONTRIBUTING.md).

## License

[PolyForm Noncommercial 1.0.0](LICENSE), sourced from the [SPDX license list](https://spdx.org/licenses/PolyForm-Noncommercial-1.0.0.html). Third-party dependencies retain their respective licenses. The production build includes LICENSE.txt and notices.txt.
