# Settings

## Navigation

The wide layout keeps section links beside the active panel. This makes it easy to compare related options without scrolling past other modules. At 1100 CSS pixels and below, the index occupies the available width. Choose a section to see its controls. **All settings** returns focus to the previous link. A second permanent column would leave too little room for widget controls on these screens.

The Settings icon opens `#/settings`. The [workspace card](WORKSPACE_ACCESS.md) appears above the section links. Demo offers Reset Demo and Exit Demo. Local offers Exit workspace. The desktop header retains its dropdown. The mobile header only indicates the current mode. Opening a section focuses its heading. Browser history and reload preserve the section URL. The URL contains no account or record identifiers. Unknown or unavailable sections fall back to the index on small screens and General on wide screens.

## Section map

Append each fragment below to `#/settings`. Both languages use the same links.

| Group | Section | Fragment | Controls |
| --- | --- | --- | --- |
| Preferences | General | `#general` | Choose language, startup page and first day of the week |
| Preferences | Appearance | `#appearance` | Theme, application background, palette, custom module accents and appearance reset |
| Workspace | Categories | `#categories` | Create, edit and delete categories shared across periods in the current mode |
| Workspace | Data & backup | `#data` | Local only. Review usage, refresh estimates, export, restore or delete Local data |
| Modules | Dashboard | `#widgets` | Startup view, shared styling, view visibility, widget order, size, options and view reset |
| Modules | Goal Tracker | `#goals` | Goal grid style and module or category color |
| Modules | Challenge Tracker | `#challenges` | Challenge grid style and module or category color |
| Information | About | `#about` | Version, phase, credits, license, repository, changes, issue reporting and built notices |

Application background previews use the Settings accent. Choose Plain for a flat surface or Subtle, Balanced or Vivid for fixed waves in each module color. Reset appearance restores Vivid and both tracker grid styles. Restoring a Dashboard layout affects the view being edited. Changing the first day of the week does not rewrite existing weekly rules. Demo reset regenerates temporary content. Switching workspaces keeps their data separate.

## Compatibility and review

The redesign reuses the existing preferences, IndexedDB schema and backup format. No migration is required. Use the workspace card to exit or reset Demo. Choose a mode on the entry page. Calendar and Vision Board have no standalone settings sections.

Run the [README checks](../README.md) before merging. Review the following flows with synthetic records.

1. Use the keyboard to open a desktop section, reload it and follow the existing Dashboard customization link.
2. Check both locales on narrow screens. Return to the index, verify focus and check for horizontal scrolling.
3. Choose Use locally on the entry page. Change the theme, individual tracker styles, week start and Dashboard defaults. Reload and verify persistence.
4. Export a Local backup, cancel a replacement, then restore into a disposable workspace. Verify category links, images and activity history. Confirm Demo has no Local data controls.
5. Check About in a production build, including the generated third-party notices.
