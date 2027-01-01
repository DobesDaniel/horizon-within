# HorizonWithin — Master Project Specification

**Tagline:** See beyond. Grow within.  
**Status:** Approved product direction with milestone progress tracked in ROADMAP.md.
**Repository / package:** `horizon-within`  
**License:** PolyForm Noncommercial 1.0.0 (`PolyForm-Noncommercial-1.0.0`)

## 1. Product vision
A personal workspace for envisioning the future, defining meaningful goals, completing challenges and tracking progress across years. Combine a visual vision board with practical goal and challenge tracking. Support daily check-ins and occasional planning equally well. The primary audience is the author, family and individual users; the public repository and landing page also serve as a portfolio. The hosted application is free, noncommercial and source-available (not OSI open source). Commercial use requires separate permission where not already permitted by the license. Preserve the standard license text and third-party notices; do not invent copyright holder details. Branding is centrally configurable; name clearance is not guaranteed.

## 2. Principles and constraints
- KISS, YAGNI, maintainability, privacy, accessibility and responsive design. Target zero recurring costs; no paid services or billing activation without approval. Free-tier terms and quotas must be verified before deployment.
- GitHub Pages static frontend, no custom server. Public repository; private personal data. Desktop, tablet and mobile, including personal and work computers.
- Separate domain rules, persistence and presentation pragmatically. Alternative layouts must consume the same underlying content and business logic. Avoid speculative frameworks and unnecessary dependencies.
- English and Czech UI from the first release; English default. User content can be in any language. English code, comments, documentation and suggested commit messages.

## 3. Workspaces and access
| Mode | Behavior |
|---|---|
| Demo | Public sample data, no account, isolated from real data; allow exploration and reset. Temporary edits only. |
| Local | No account; IndexedDB including images and preferences, persistent in the current browser profile. Full core functionality, export/import. No automatic cross-device sync. |
| Cloud | Invite-only accounts, approximately 10 initially; Supabase Auth and PostgreSQL/Storage; same core features, cross-device persistence. |

Prefer email/password with accounts created or invited manually in Supabase; disable public signup. No Google OAuth, custom invitation system, admin panel, BYOS or paid tiers in MVP. Verify email delivery, recovery and invite configuration before enabling cloud. Resume Local unless explicitly exited and restore valid Cloud sessions. A fresh visit after Demo returns to the entry page. Keep data isolated and make mode changes explicit. Local storage can be cleared by browser/user; communicate backup needs. No automatic local-to-cloud migration required; export/import provides a possible explicit transfer path, subject to validation and quota checks. Do not silently merge or overwrite workspaces.

Cloud quota proposal: 75 MB of uploaded images per account, 10 accounts = 750 MB, leaving 250 MB against an assumed 1 GB free storage allowance; database allowance assumed 500 MB separately. These are planning assumptions, not guaranteed provider limits. Enforce quota server-side, including concurrent uploads and replacements; monitor storage and egress. Compress uploaded images client-side (WebP where suitable, ~1600 px maximum dimension and ~200 KB target, adjustable); preserve usable quality. Private buckets, per-user ownership and access policies. No service-role key or secret in browser, repository or build output. RLS on every user-owned table and storage object; test cross-account access. Admin may technically access cloud data; do not claim end-to-end encryption. Support data export and deletion; account deletion may be manual initially with clear instructions.

## 4. Time structure
- Annual workspaces: one per calendar year, including past and future years; annual dashboard, vision board, goals and challenge overview.
- Long-term workspace: one ongoing life vision board and long-term goals with optional deadline; life aspirations need not be measurable goals.
- Global period selector; default current calendar year unless user preference overrides. Shared categories and settings. Past years remain accessible and editable. No automatic reset, deletion or carryover. Manual copying of unfinished goals is a candidate convenience, not a required first milestone.
- Challenges have arbitrary start/end dates, can overlap and cross years. Proposed: show them in each intersecting year without duplication. Optional links between annual and long-term goals; no required hierarchy. Define date boundaries and time zone semantics before implementation.

## 5. Main modules (MVP)
Dashboard, Calendar (placeholder only), Challenge Tracker, Goal Tracker, Vision Board, Settings. No separate Habit Tracker, Journal, Statistics or Bucket List. Existing challenge calendars remain available. Full Calendar and Idea Pool are deferred.

### Approved refinements before Cloud (M7.5–M7.12)

Use the ten shared palettes or Custom module colors independently of appearance mode. Keep the last annual selection while visiting Long-term. Move dashboard customization to Settings. Provide quick progress actions, undo, confirmation and discard dialogs. Default Demo to linked, localized synthetic records with an empty option. Simplify creation with optional fields behind disclosures, annual or long-term goal selection, completion criteria, 7/30/90-day challenge durations and current/upcoming browsing by default. Export board visuals locally with A4, desktop, phone and custom presets.

### 5.1 Vision Board
One long-term board and one board per year. Default Freeform Canvas, supporting images, quotes/mottos, text notes/visions and linked goal cards. Optional title, description, category and goal link; linked progress is derived from the goal. Images from upload or direct URL (proposed; external URLs can break or leak request metadata). Manual ordering/layering, position and size; evaluate rotation and touch pan/zoom with Codex. Category filtering. Allow useful mobile editing, not just viewing. Keep content IDs and data separate from layout-specific coordinates, sizes, order and presentation preferences. Later selectable Masonry and Bento layouts (approximately three designs total), without duplicating content or losing freeform layout. No image search, AI generation, Pinterest integration, public sharing or full image editor in MVP.

### 5.2 Goal Tracker
| Type | Meaning / example |
|---|---|
| Completion | One-off completion, apartment project |
| Count | Number of items, read 3 books |
| Numeric | Measured progress, run 10 km in one go |
| Threshold | Reach a boundary, weight below 90 kg |
| Milestone | Checklist of steps |
| Consistency | Frequency over a period, gym 3 times/week |

Fields: title, type and type-specific parameters; optional description, motivation, category, deadline, priority, cover image and long-term goal link. Annual or long-term scope. Goal statuses: Active, Upcoming, In progress, Completed, Ended below target, On hold, Cancelled; overdue derived from deadline and status. Dated progress history with optional notes; edits/deletions recalculate progress. Support appropriate units, comparison direction and targets; distinguish current measurement, cumulative count and frequency. Define baseline, threshold equality, weekly boundaries and completion semantics before coding. Do not use a single generic percentage for all types. Optional relationships to challenges and vision items; no automatic challenge-to-goal progress propagation in MVP.

### 5.3 Challenge Tracker
Ideas/backlog (undated), Upcoming, Active, Successful, Unsuccessful, Cancelled. Multiple simultaneous challenges and arbitrary durations. Six tracking types:
- Daily Completion: e.g. cold shower.
- Daily Numeric Target: e.g. water intake.
- Frequency Challenge: e.g. workouts per week.
- Cumulative Challenge: e.g. cycle 200 km during challenge.
- Threshold Challenge: e.g. wake before 07:00.
- Avoidance Challenge: e.g. avoid a specified behavior.

Separate daily/periodic tracking rules from overall success criteria. Configurable success threshold (all days, percentage, number of days, weekly frequency or total target as appropriate). Type-specific forms; no universal AND/OR rule engine. Daily calendar/check-in, numeric or time values as appropriate, completed/missed/no entry distinct, optional notes per record, progress and final evaluation. Define denominator, partial weeks, missing entries, rounding, date inclusivity, edits and future entries explicitly; avoid treating missing entries as success. Example: 80% of 31 eligible days requires 25 successful days. Allow editing historical logs and recompute results. Optional category, motivation, description and goal link. Backlog ideas can become scheduled challenges. No reminders, recurring automation, gamification or habit conversion in MVP.

### 5.4 Dashboard and navigation
Desktop sidebar, mobile bottom navigation; period selector and current workspace mode visible. User-configurable startup page (default Dashboard proposed). Public landing page for new visitors, returning users can resume mode. Dashboard widgets: Year Overview, Today's Check-in, Priority Goals, Active Challenges, Upcoming Challenges, Vision Board Preview, Recent Activity, Upcoming Deadlines, Quick Actions, Year Progress, Long-term Goals. Widgets derive from source records; no separate task system. Hide and reorder widgets; one default dashboard layout initially, architecture permits future alternatives. Quick actions: create goal/challenge/vision item/backlog idea, log progress, challenge check-in; reuse existing forms. Long-term view should adapt or hide annual-only widgets. Empty states and retryable cloud errors.

### 5.5 Settings
General (language, startup page, week start), Appearance (theme, accents, available layouts), Dashboard (widget visibility/order), Categories, Account & Workspace, Storage, Data & Backup, About (version, license, GitHub link). Cloud preferences sync across devices; local preferences remain local. Shared customizable categories across all modules; create, rename, color/icon, delete with explicit handling of existing references. Suggested defaults: Health & Fitness, Travel & Experiences, Personal Growth, Relationships, Projects & Career, Home & Lifestyle, Finance, Mental Wellbeing. Export/import versioned data including images and preferences; validate before importing, show destructive-action confirmation and clear error states. Define backup format and deletion behavior before coding.

### Post-Alpha plans

- M9: Group Settings into Preferences, Workspace, Modules and Information. Use desktop secondary navigation and a mobile section list with a return action. Preserve direct section links and keyboard focus. Show only sections with usable settings.
- M10: Choose modes on entry. Use the Settings workspace card for confirmed Demo reset and immediate exit. Keep a desktop header shortcut and a mobile mode label. Keep Demo temporary and preserve Local records on exit. Never transfer data on a mode change.
- M11: Prioritize optional personal storage sync through Google Drive and OneDrive. Evaluate iCloud Drive separately. Preserve standalone Local and Demo access.
- M19: Restore the account workspace across devices, refresh on return and save, detect stale edits and communicate failures. Defer real-time updates and offline Cloud sync. Account management is Cloud-only.

## 6. Design and UX
Combine Minimalist Productivity, Lifestyle & Aesthetic, Modern & Technical and Modern Bento Dashboard as design directions, not four mandatory complete themes. Consistent reusable components, readable typography, subtle borders/shadows, functional motion, accessible contrast, keyboard navigation, touch targets, responsive layouts. Light/Dark/System and preset accent colors. Keep visual preferences independent of domain data. One default layout per module initially; additional variants in visual-polish iterations. Minimal clicks, progressive disclosure, appropriate autosave with visible feedback, confirmations for destructive actions, clear empty/loading/error states. Optimize image loading and avoid unnecessary network requests. Use a minimalist W5.3 entry page for Demo and Local with accessible privacy, license and repository information. Add sign-in and recovery only when Cloud is operational. A workspace menu handles exit or sign-out. PWA installability and offline Local Workspace in a later iteration; plan compatible architecture now. Cloud offline sync and conflict resolution are not MVP requirements.

## 7. Recommended technical stack (subject to review)
React, Vite, TypeScript, Tailwind CSS, shadcn/ui, Lucide, React Router, Recharts, i18next, Dexie/IndexedDB, Supabase JS/Auth/PostgreSQL/Storage, Vitest, Playwright, GitHub Actions and GitHub Pages. Codex may propose alternatives with rationale; choose canvas, drag/drop and state management libraries after reviewing mobile and accessibility requirements. Handle Pages base path and SPA routing/reloads explicitly (hash routing or justified alternative). Use environment configuration with public Supabase URL/publishable key only; migrations and policies versioned. No backend server or additional paid service. Pin dependencies appropriately, commit lockfile, verify dependency licenses.

## 8. Data and architecture
Pragmatic presentation/application/domain/data-access separation. Shared typed persistence contract with demo, local and cloud implementations; avoid separate business logic per mode. Candidate entities: workspace/preferences, category, goal, goal progress entry, milestone, challenge, challenge rule/config, challenge log, vision board, vision item, layout metadata, image asset and optional links. Exact schema, IDs, indexes, constraints and deletion rules to be proposed by Codex. Derived progress/status should be reproducible from records and configuration. Separate asset metadata from binary storage. Use schema versions and migrations for local/cloud and backups. Explicitly handle loading, errors, retries and concurrent edits; no complex offline sync. Never put personal data in demo fixtures, logs or Git history.

## 9. Development sequence

The [roadmap](ROADMAP.md) governs current scheduling. The original sequence below records the baseline. Settings and backups shipped in the development build before Cloud. M8 delivered the first public Alpha with Demo and Local. The full product acceptance criteria below remain targets for later phases, including M19 Cloud. Calendar and Notes are proposals outside the Alpha scope.

1. Project foundation: scaffold, docs, navigation, design tokens, i18n, deployment feasibility.
2. Data foundation: domain model, demo/local adapters, years/categories, test fixtures.
3. Goals: six types, CRUD, history, calculations and tests.
4. Challenges: six types, rules, backlog, check-ins, evaluation and tests.
5. Vision Board: freeform editing, assets, links, responsive behavior.
6. Dashboard: all widgets, quick actions and personalization.
7. Cloud: invite-only auth, migrations, RLS, storage quotas, cross-device persistence.
8. Settings and backups: preferences, export/import, deletion and storage management (basic settings earlier as needed).
9. Landing page and polish: accessibility, responsiveness, optional alternative layouts.
10. Testing and deployment: GitHub Actions, Pages, security and performance checks. Deploy preview earlier if useful.
11. Later: PWA/offline local, additional layouts and other approved extensions.

## 10. Acceptance criteria
- All five modules usable in demo/local/cloud; demo never touches real cloud records. Local survives reload; cloud data accessible across authorized devices only.
- Annual and long-term scopes behave correctly across year boundaries; linked items show current goal progress.
- All six goal and six challenge types work with validated inputs, dated logs, notes, and tested edge cases.
- Freeform board supports the four content types, manual arrangement and usable mobile interaction; content remains independent of layout.
- All dashboard widgets available, hide/reorder persisted; startup preference works. EN/CZ and three theme modes work throughout.
- Export/import round trip preserves data and images within applicable limits; malformed backups rejected safely.
- RLS/storage tests prove users cannot read/write another account's records; quotas enforced outside client; no secrets exposed.
- Build, lint/typecheck and automated tests pass; Pages deployment works on repository subpath and refresh; README documents setup and limitations.

## 11. Original MVP non-goals

The post-Alpha roadmap moves optional BYOS into M11. Provider consent grants storage access only. It does not create a HorizonWithin account.

Public signup, Google login, BYOS/Drive, paid tiers, custom server/admin panel, social features, sharing, independent habits/journal/statistics/bucket list/calendar, complex goal hierarchies, automatic goal carryover, automated goal/challenge progress linking, reminders, advanced rule engine, cloud offline sync, native apps, full theme editor. PWA and additional layouts are deferred, not rejected.

## 12. Documentation and workflow
Root: README.md, AGENTS.md, LICENSE, CHANGELOG.md, CONTRIBUTING.md, .env.example. Docs: PROJECT_SPEC.md, ARCHITECTURE.md, ROADMAP.md, DECISIONS.md, DATABASE.md, DESIGN_SYSTEM.md. Keep documentation proportionate; avoid duplicating sources of truth. README includes setup, modes, deployment, privacy, licensing and limitations. Use standard PolyForm Noncommercial 1.0.0 text from https://polyformproject.org/licenses/noncommercial/1.0.0/; distinguish source-available from open source. Author: Daniel Dobeš. No assumption that contributions can be relicensed commercially without permission.

Codex first analyzes and proposes plan; implementation only after explicit approval. Work in small stages, test each, summarize changes, decisions, risks and next step. Minor technical decisions autonomous; major architecture, scope, cost or security changes require approval. Update docs/roadmap. User performs commits/push manually via GitHub Desktop. Do not create remote repo, deploy, provision cloud or activate billing without approval. Work only in selected project directory.

## 13. Illustrative seed data (not mandatory personal records)
2027 goals: plan 4 trips, apartment project, consistent gym, finish 2 coding projects, learn 1 skill, weight under 90 kg, at least one date, make 4 new friends, read 3 books, run 10 km continuously. Challenge ideas: January cold showers, February workouts, March meditation, April wake-up, May messages, June water, August cycling, September walking, November reading; July/October/December open. Use synthetic demo data rather than exposing real personal records; examples are inspiration, not fixed schedules or rules.

## 14. Decisions to resolve before implementation
Exact schema and validation/progress formulas; canvas library and touch interactions; routing; demo edit persistence; backup format and import conflict handling; image quota enforcement and remote URL policy; cloud auth/recovery/email limits and current free-tier quotas; account deletion process; precise visual tokens; copyright holder; dependency compatibility. Proposed details above are not irrevocable requirements. Name has known similar brand My Horizon Within; user accepts working identity for personal noncommercial use, but trademark clearance remains incomplete. Slogan uniqueness not verified. No application implementation or infrastructure provisioning has been performed.

## M7.13–M7.20

The period switch starts with Long-term. Both trackers support compact grid and table views, detail panels and history. Vision Board supports standalone text, preset typography, text color and colored cards. Reset Demo restores sample content while retaining session preferences. Both trackers show filtered counts on status groups. W5.3 supersedes provisional branding in M7.38.

## M7.26–M7.31

Provide session undo and redo, suggested arrangements of existing cards, one optional free-text heading, lockable cards, locally curated English and Czech quote suggestions and per-board backgrounds in Demo and Local. Preview changes before applying a layout. Preserve links, content and layers. Use the same board records for editing, backup and export.

## M7.32–M7.37

Support independent board palettes in Demo and Local. Offer Horizon, Horizon Extended and eight additional themes, generated harmonies and up to five custom colors. Allow recoloring by default in Design for me and completely random colors in Inspire me. Keep photos and locked cards intact and allow matching the board background.

## M7.38–M7.45

Use the approved centered W5.3 symbol and [brand guidelines](BRAND_GUIDELINES.md). Default to Horizon and System. Support Horizon Extended, eight other presets and Custom including Settings. Provide an appearance reset, localized module swatches and an explicit App palette action for board design, quotes and backgrounds. Preserve saved artwork, category assignments and tracker data. Keep assets local and installation support deferred.
