# Browser storage

## M7.5–M7.12

Local preferences include palette, custom module colors and lastYear. Older preferences with a non-default accent initialize a matching custom set. Older v1 backups without these fields still load. The optional criteria field on completion goals stores plain text. No schema upgrade is required. Demo uses independent maps with locally drawn landscapes. Quick writes and undo use the existing optimistic revision checks.

## M7.1–M7.4

The existing preferences row gains weekStart (0 Sunday, 1 Monday). Missing values default to Monday. Dexie remains at version 5. Backup reads the six application tables in one transaction. Restoration and deletion compare current records and immutable image keys to the preview inside a single write transaction before replacement. Revisions for restored goals, challenges and boards advance past matching current revisions. A failed write aborts the transaction. Local mode selection stays outside the backup. See [backup v1](BACKUP.md).

## M6.4

The existing preferences row now includes startup, order and hidden. No new indexes or database version are required. On read, missing or unsupported startup values fall back to Dashboard. Widget IDs are deduplicated and unknown IDs discarded. Missing widgets append in default order. Demo returns independent arrays. Local writes use the existing transactional preference merge and restore the previous UI on failure. Dashboard counts and activity are derived and never persisted.

## M5.1–M5.5

Dexie version 5 adds boards keyed by numeric year or longTerm and images keyed by random IDs. Existing records remain valid without covers. A missing board starts at revision zero. Items and optional goal covers own image metadata. The images store contains blobs only. Every replacement uses a new ID.

Board saves check revisions and referenced goals and categories. A single transaction updates the owner, inserts the new blob and deletes obsolete blobs. Goal deletion removes its cover and clears links across boards. Category deletion clears the category field. Both increment affected board revisions. On write failure reload the board to see the last committed version. Demo mirrors ownership in memory.

## M4.4

Schema 4 supports an optional goalId on each challenge, including ideas. The active store verifies that the goal exists before saving. Local goal deletion clears matching challenge references and increments their revisions inside the goal deletion transaction. Demo applies the same rules in memory. Calendar days and reverse links are derived, without additional tables.

## M4.3

Schema 4 needs no migration. Threshold records add comparison and readingType (number or time). Time targets and readings are integers from 0 to 1439 representing minutes since midnight on the selected calendar date. A threshold log with boolean false represents an explicit miss without a measurement. It is distinct from numeric zero. Avoidance logs store true for compliance and false for a violation. Missing days have no record.

## M4.2

Schema 4 remains compatible. Frequency and cumulative entries use stable UUIDs within the challenge, so several records can share a date. A frequency record stores true for one activity. A cumulative record stores a positive increment. Daily records still use calendar dates as keys.

For frequency, target stores the weekly activity count, weekStart stores Monday (1) or Sunday (0), and percent applies to closed weeks. For cumulative challenges, target is the overall amount. The shared percent field defaults to 100 and does not determine the result. All totals and weekly outcomes are derived.

## M4.1

Dexie schema 4 adds challenges keyed by UUID with a category index. The additive upgrade leaves existing preferences, categories and goals intact. Ideas have empty start and end dates. Scheduling updates the same record. A challenge embeds one log per recorded calendar date with a note and either a boolean or numeric value. False denotes an explicit miss. No log represents missing information.

Check revisions and category ownership before writes. Deleting a category detaches its goals and challenges and increments their revisions in one transaction. Deleting a challenge also deletes its logs. Cancellation preserves logs and disables check-ins until restored.

## M3.4 — Goal History and Refinement

The optional longTermId field references one long-term goal in the same store. Only annual records may hold it. Schema 3 is unchanged. The Local adapter checks the target inside the write transaction. Deleting a long-term goal clears matching references and advances affected annual revisions atomically. Reverse links are queried from goals without a duplicate relationship table.

## M3.3 — Milestone and Consistency

Schema 3 remains unchanged. Milestone goals embed ordered steps with stable UUIDs and titles. Each completed step has one entry linked by stepId. Target is the number of steps. Consistency goals store weekly frequency in target and an embedded schedule with start, optional end (empty string when open), weekStart (0 Sunday or 1 Monday) and successPercent. Each activity entry has amount 1. Aggregates are calculated on read.

## M3.2 — Numeric and Threshold

Schema 3 remains compatible. Numeric and Threshold goals add comparison, optional baseline and unit to existing goal records. Each entry amount represents a single measurement. No new indexes or data migration are required. Completion and Count records retain their existing fields.

## M3.1 — Completion and Count

Dexie schema 3 adds goals keyed by UUID with indexes on scope and category. Scope is a fixed year or longTerm. The current-year preference resolves before querying. Each goal embeds entries with independent UUIDs, calendar dates, amounts and notes. Progress is derived on read. No existing records need conversion.

Both adapters reject stale edits and deletes using a revision counter. Local writes check revision and category existence in a transaction. Category deletion clears the category and increments the revision of each affected goal across periods within the same transaction. Goal deletion removes its embedded history. Demo reset replaces both in-memory collections.

## M2.2

Dexie schema 2 adds the categories store keyed by id. Fresh databases and upgrades from version 1 seed eight rows once. The upgrade adds period=current to existing preferences inside the upgrade transaction. Raw IndexedDB versions for Dexie 1 and 2 are 10 and 20.

Period is current (resolve the browser calendar year at render), longTerm or a fixed integer year from 1 through 9999. No rows are needed for empty years. Categories are scoped to a mode across all periods. A null name resolves the original seed ID through translation resources. Custom names are literal. The icon can change independently of the ID. New categories use random UUIDs.

Confirmed deletion removes the category from the entire active workspace. See M3.1 for linked goals. The following notes describe the original schema.

## M2.1

Demo uses an in-memory preference store for the current page lifetime. Switching modes does not copy preferences. Reset Demo restores sample data and preserves the in-memory preferences after confirmation.

Local uses Dexie with IndexedDB database `horizon-within-local`, version 1. The `preferences` store uses an explicit primary key `workspace` without secondary indexes. A missing row resolves to English, System and Teal. Each edit reads the latest row, validates the merged language, theme and accent, then writes it within one read-write transaction. Other tabs see changes on reload or their next update.

The separate localStorage key `horizon-within:mode` remembers only the mode. Demo starts by default. Failed restoration shows a warning and opens Demo without deleting the local row. A failed manual switch keeps the previous workspace active. Browser storage is scoped to the origin and profile, not the URL path. Use trusted applications on the same origin.

Declare future schema changes as additional Dexie versions. Test upgrades from existing rows before release. Never reset a database automatically on failure.

## M7.13–M7.20

Optional VisionItem presentation fields and the freeText kind share the existing board store. Preferences now include goalView and challengeView. No key or index change is required.

## M7.26–M7.31

Optional VisionItem flags are locked and boardTitle. At most one freeText item can be the heading. Board.background contains a color, two gradient endpoints or one owned picture. Board.freeform.output optionally remembers an export format. Existing records need no new store, index or database version. Image ownership includes backgrounds. History is memory-only.

### M7.36 Board swatches

Board records may include palette as an ordered array of one to five hex colors. Existing records default to no palette. The optional field needs no index or IndexedDB version change.

## M7.38–M7.45 Appearance

Preferences now allow ten palette IDs or custom, with a sixth custom key named settings. Reading a five-key record derives the missing value from dashboard. The next preference write stores the expanded record. No object store, index or database version change is needed. Existing board color arrays are untouched.

## Current Alpha storage

Dexie remains at schema 5. The workspace preference row holds goalCards and challengeCards independently of goalView and challengeView. Each object has style (simple, accent, tinted, colored) and color (module, category). Missing values use accent and module. Dashboard layouts and widget overrides remain preferences. The board may persist a guide, output dimensions and design options. Export signatures are session UI state. No Alpha schema migration is required.
