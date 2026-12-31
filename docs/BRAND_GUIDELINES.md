# HorizonWithin brand guidelines

![HorizonWithin with tagline](../public/brand/tagline.svg)

**See beyond. Grow within.** Use a calm, direct voice. Emphasize personal progress and the next achievable action. Use HorizonWithin as one word, with a capital H and W.

## Identity

![Horizon and Horizon Extended reference board](brand/identity.png)

The board is the design reference for the two signature themes. Production layouts adapt to screen width and language.

## Construction and use

W5.3 uses a 1000-unit square. The outer circle and sun share the center (500, 500). Their radii are 500 and 250. Two shallow waves cross the symbol around 57% and 73% of its height. The upper wave masks the lower edge of the sun. Keep the sky and water gradients and the transparent exterior.

Use the standalone symbol for browser tabs, mobile icons and the navigation rail. Use the horizontal lockup for headers and the tagline version only where the text stays readable. Allow clear space of at least one quarter of the symbol diameter around standalone marketing artwork. For compact UI layouts allow at least 4 px. Prefer 32 px or larger for navigation. Minimum sizes are 16 px for favicons, 180 px for a wordmark and 300 px for a tagline lockup.

Use the dark-surface variant on deep backgrounds. Reserve the monochrome cutout for one-color applications. Do not recolor the symbol to match module accents, stretch it, rotate the waterline, detach the sun or place it over a busy photograph.

## Color

| Brand color | Value | Role |
| --- | --- | --- |
| Deep Horizon | #034F45 | Upper sky, brand type |
| Horizon Teal | #098F81 | Horizon, primary identity |
| Sunrise Gold | #FEC23F | Sun and activity highlights |
| Ocean Mist | #6BD9C9 | Upper wave |
| Morning Mint | #C5F1E3 | Lower wave |

| Module | Horizon (default) | Horizon Extended |
| --- | --- | --- |
| Dashboard | #098F81 | #098F81 |
| Calendar | #6BD9C9 | #269CAF |
| Challenge Tracker | #FEC23F | #FEC23F |
| Goal Tracker | #34B8A7 | #287EAE |
| Vision Board | #C5F1E3 | #E47761 |
| Settings | #034F45 | #034F45 |

Ocean, Sunset, Forest, Pastel, Earth, Lavender, Midnight and Monochrome use the five shared swatches in navigation order. Settings repeats the first swatch in these eight presets. Custom allows independent choices for all six sections. App palette copies five colors into creative tools. The default Horizon board palette follows brand order, while Horizon Extended and Custom use content-module order.

| Surface | Light | Dark |
| --- | --- | --- |
| Page | #EFF4F2 | #0E2329 |
| Card | #FFFFFF | #183339 |
| Text | #142D38 | #F2FAF8 |
| Secondary text | #50656C | #B4CCC9 |
| Divider | #D5E0DC | #38545A |

System follows the device. Use the contrast-adjusted accent pair for labels, buttons, focus rings and progress. Keep green for success, amber for warnings, red for errors, blue for information and neutral tones for inactive states. Always include a label or icon with meaning. Target at least 4.5:1 for normal text and 3:1 for meaningful control boundaries, focus indicators and graphics. Check manual artwork separately.

## Typography

Use Segoe UI with system sans-serif fallbacks. Use regular body text, semibold controls and bold headings. Keep Czech diacritics intact. Allow labels to wrap and retain keyboard focus visibility. Board typography remains user-controlled.

## Assets

All production files are under public/brand. The default SVG files are symbol.svg, logo.svg and tagline.svg. Each also has -dark and -mono variants. PNG assets are icon-16.png, icon-32.png, icon-48.png, icon-192.png and icon-512.png. The two large icons prepare for future installation work. No service worker or install manifest is enabled.

Update src/config/branding.ts and src/config/colors.ts together with the artwork when changing the identity. Run the README checks and inspect the signature theme captures from tests/identity.spec.ts before release.

## Dashboard artwork

The Harmonized B landing page uses all four paths in branding.waves, from foam to deep teal. Welcome and Year overview use B+ with the first three paths in sea, wave and foam colors across the bottom 34% of the card. Center the circular sun horizontally at 80% of the width and retain its original responsive diameter (60–140px). The first wave masks the lower edge. Keep the 55% halo independent of the disc size. Scale the water and disc independently on narrow cards. Reserve space for the Welcome progress ring. Branded uses dashboardArt in src/config/branding.ts. Themed follows the widget palette. Simple has no illustration. This landscape treatment does not change the W5.3 symbol.

## Tracker grid cards

Use the current module accent by default, or resolve the assigned category through the same contrast-adjusted palette. Unassigned cards retain the module accent. Simple uses a plain surface, Accent adds a top stripe, Tinted mixes 10% accent into the surface, and Colored reverses the surface and accent for primary actions. Keep category names and status text visible independently of color. Table rows and detail surfaces remain neutral.

## Vision Board export signatures

Use the local W5.3 symbol, logo and tagline assets at 90% opacity. Sample the footer background to select the light or dark artwork. Treat transparency as white. Reserve space inside the printable area at the bottom right and keep the aspect ratio of both the artwork and the board. None retains the full unsigned composition. Dashboard previews stay unsigned.

## Release identity

Show the version prefixed with v and the independent release phase in Settings → About. Use a short text badge alongside the name and symbol. Keep phase indicators out of board exports.

## M10.14 Application background

Keep the four shared curves in the lower 30% of the workspace above mobile navigation. Use a transparent-to-13% module accent wash and per-layer opacity of 3.3% (Subtle), 8.5% (Balanced) or 16% (Vivid). Multiply wave opacity by 0.78 on Dashboard. Plain removes both wash and waves. Keep entry, widget art and exported boards independent.
