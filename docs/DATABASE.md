# Browser storage

## M2.1

Demo uses an in-memory preference store for the current page lifetime. Switching modes does not copy preferences. Reset Demo replaces only its in-memory preferences after confirmation.

Local uses Dexie with IndexedDB database `horizon-within-local`, version 1. The `preferences` store uses an explicit primary key `workspace` without secondary indexes. A missing row resolves to English, System and Teal. Each edit reads the latest row, validates the merged language, theme and accent, then writes it within one read-write transaction. Other tabs see changes on reload or their next update.

The separate localStorage key `horizon-within:mode` remembers only the mode. Demo starts by default. Failed restoration shows a warning and opens Demo without deleting the local row. A failed manual switch keeps the previous workspace active. Browser storage is scoped to the origin and profile, not the URL path. Use trusted applications on the same origin.

Declare future schema changes as additional Dexie versions. Test upgrades from existing rows before release. Never reset a database automatically on failure.
