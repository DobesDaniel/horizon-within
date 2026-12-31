# Local backup v1

A .hwb file begins with four bytes giving the UTF-8 JSON manifest length as an unsigned big-endian integer. The manifest contains format, version, exportedAt, preferences, categories, goals, challenges, boards and an ordered image ID list with SHA-256 checksums. A 64-character lowercase ASCII SHA-256 checksum of the manifest follows the JSON. Checksums detect accidental corruption but do not prove who created the file. Raw image bytes follow in list order with lengths and dimensions taken from the owning records. The manifest limit is 32 MiB. Binary payloads are sliced separately. No compression, encryption, authentication or external image requests are involved.

Export a consistent Local snapshot across all periods. Validate the entire file before offering replacement. Show a preview and require explicit confirmation. Replace all Local records in a single transaction, never merge. Cancel leaves Local unchanged. Deletion uses the same transaction with default categories and preferences and no personal content. Both operations preserve Demo and the selected mode. A changed Local snapshot invalidates the preview. Close other tabs before restoring. Keep a separate trusted copy before replacing or deleting data.

## Dashboard preferences

M7.47 adds layout, widget widths and optional greeting name to the existing preferences. Treat backups containing a name as personal data. Earlier v1 files with the original order and no hidden widgets open in Balanced. Older customized layouts open in Custom with the added widgets hidden. M7.47.12 also accepts the previous 18-widget order. Welcome stays hidden in those saved Custom layouts. Focus uses its updated preset. No database version change is needed.

M7.47.13–M7.47.26 retain layout as the default view. Optional views and disabledViews store independent configurations and visibility. Older files use the original order, hidden and widths fields as the initial Custom view. Each edited view stores a complete widget order, hidden list, sizes and validated options. The temporary view selection is excluded.

## Compatibility and recovery

- Use HTTPS or localhost for the browser cryptography API. The file stays in the browser until you download it. The app does not upload it.
- Version 1 accepts JPEG, PNG and WebP assets with a maximum edge of 1600 pixels and at most 20 MiB per asset. The manifest limit excludes the image payloads. Available browser memory, disk space and IndexedDB quota can impose further limits.
- Validation checks version, preferences, unique IDs, periods, category and goal links, dates, progress rules, board geometry, asset ownership, checksums and decoded image dimensions. Unsupported versions are rejected. A valid checksum alone does not establish trust.
- If the preview becomes stale, reopen Settings and select the file again. If storage is full, keep the backup, free space outside the workspace and retry. Never clear site data to troubleshoot without a verified copy.
- Local deletion clears the application stores and recreates initial preferences and categories. It does not erase the browser profile, downloaded files or unrelated applications on the same origin.

## M7.13–M7.20

Version 1 accepts older boards without typography and older preferences without tracker views. Missing views default to grid. Newer backups can include freeText and styling, so restore with this version or later.

## M7.26–M7.31

Version 1 accepts boards without creative fields. New files can carry validated lock and title flags, optional format and background metadata. Background pictures use the same unique image ownership, checksums and decode checks as card images. Restore newer backups using this release or later. Session histories and preview proposals are excluded. Successful Local replacement or deletion clears Local undo and redo.

Card paper accepts an empty value or a six-digit hex color (#RRGGBB). Older builds limited to palette colors may reject backups containing generated colors.

### Board palettes

An optional palette array holds one to five #RRGGBB strings. Validation rejects malformed and oversized palettes before restore. Backups without this field remain valid. Applied card and background colors are stored independently so removing a palette keeps existing artwork intact.

### Quote appearance

The optional boolean showQuotes controls automatic quotation marks on quote cards. Missing values keep legacy marks enabled. Text entered by the user stays unchanged when toggling marks.

## M7.38–M7.45 Appearance

Version 1 remains readable. For a five-module custom record, Settings inherits the stored Dashboard color before normalization. Earlier single-accent records still expand to all modules. Explicit Settings choices round-trip. Unknown themes and malformed colors remain subject to validation. Older application builds may reject exports with new palette names or the extra Settings key.

## M7.47.27–M7.47.41 Appearance

The optional appearance preference contains shared defaults and per-view widget overrides. Stored choices include palette names, swatch positions, six-digit hex accents and history lengths. Missing appearance data uses application defaults. Import rejects invalid values before replacement. The last selected dashboard view is session-only.

Board records may include palette preferences, position and design locks, and an output guide with a margin of 0–40 mm. Older boards can omit these fields. Selection, viewport and undo stacks are transient.

M7.52.17 retains stored colors and accepts legacy cardPalette and toolPalette flags for compatibility. Those flags no longer control individual tools. With no saved colors, an absent followPalette defaults to the app palette and explicit false selects No palette. Optional paletteKind preserves randomColors or customColors across reloads.

M7.52.18–M7.52.22 add optional boolean designPrefs, a transparent paper value and optional auto tones on solid (soft, deep) and gradient (blend) backgrounds. Stored colors remain the fallback when the palette is absent. Image sampling data is never persisted.

M7.52.47 accepts integer text sizes from 14 through 52, the optional autoFit design preference and the deepBlend gradient tone. Existing board geometry needs no migration.

## Alpha compatibility

The v1 manifest includes goalCards and challengeCards under preferences. Missing settings receive the defaults documented in [DATABASE.md](DATABASE.md). Invalid styles or color sources fail import. Export signatures do not alter backups. A board PDF or PNG cannot restore editable records. To move from localhost to Pages, export a private .hwb backup in Local and import it in Local at the new origin. Confirm the preview before replacing existing data.
