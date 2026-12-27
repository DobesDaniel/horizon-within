# Architecture

The Vite entry point loads the React shell, i18next resources and Tailwind styles. HashRouter serves five screens under the repository base path. The root and unknown paths lead to the dashboard. The shell owns temporary theme state. i18next owns language state. Neither survives a full reload yet.

The shell also owns the temporary accent selection. ChoiceGroup renders controlled native radio groups for themes and accents. CSS resolves the palette from the shell attributes and the current color scheme.

## Planned boundaries

- Feature components render views and invoke application operations.
- Application services coordinate validation and persistence. Domain functions calculate results from typed records and explicit dates.
- Demo memory, local IndexedDB and cloud Supabase adapters will share contracts and contract tests. Clear session state and invalidate pending work on mode changes.
- Keep vision content separate from placement metadata. Reuse calculated goal progress across views.

Introduce these modules when the corresponding feature arrives. Document database constraints and migrations in DATABASE.md during M2.
