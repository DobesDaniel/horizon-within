# Design system

## M7.5–M7.12

The ten shared palettes assign a color to each module. See [Brand guidelines](BRAND_GUIDELINES.md). Light and dark variants use the same semantic tokens. Custom stores one choice per module. Settings has its own accent. Keep five module links on the bottom bar and Settings at the top on mobile. Show annual and long-term selection side by side. Keep optional fields collapsed on creation and provide an explicit dismiss button. Use confirmation dialogs for destructive operations and short feedback for successful saves.

## Settings and backup (M7.1–M7.4)

Keep destructive actions separate from export. Show current and incoming counts in a labeled modal with an explicit acknowledgment and a cancel action. Use native file and radio inputs. Usage figures wrap on narrow screens. Display Local errors inline and announce operation status.

## Dashboard (M6.2–M6.4)

Widgets follow the saved reading order in a two-column grid. At 680 px of available width or less, switch to one column. The overview reuses the horizon artwork and central tagline. Pair icons with headings and provide text alongside the year progress bar. Use native disclosures, labeled checkboxes and move buttons for keyboard and touch personalization. Keep customization reachable when all widgets are hidden.

## Vision Board (M5.3–M5.5)

A dotted surface separates the canvas from the page. Notes use an accent edge, quotes use Georgia and goal summaries include text status. The selected card has an outline and resize grip. Use the card list for overlapping items and Edit for full text and numeric geometry. Touch gestures are confined to the canvas. Toolbars wrap on narrow screens.

## Foundations

The preview uses a system sans-serif stack with Georgia for the brand tagline. Edit product identity in src/config/branding.ts and semantic tokens in src/style.css.

Use surface and background tokens for hierarchy, ink for titles, muted for supporting text, line for boundaries and accent with wash for selection. The initial accent is teal. The decorative landscape is an original SVG. Respect the system color scheme unless Light or Dark is selected.

Choose Teal, Blue, Violet, Green, Amber or Rose. Each preset defines a light and dark foreground. The selected background mixes 9% of the foreground into the surface. Browser tests measure a minimum contrast ratio of 4.5:1 for active navigation text in both schemes.

Use the full sidebar above 980 CSS pixels, a compact rail with short labels from 761 through 980 and bottom navigation below that. Cards stack at 980 pixels. Keep controls keyboard accessible with visible focus. Use ChoiceGroup for labeled, mutually exclusive settings. Verify Czech labels, zoom and physical touch targets before release.

## M7.13–M7.20

The approved W5.3 mark is independent of module accents. Board text uses Segoe UI, Georgia, Verdana, Trebuchet MS or Courier New.

## M7.21–M7.25

Place tracker actions and search above status groups. Align the view switch to the trailing grid edge and allow wrapping with explicit row gaps. Stack type and category in tables. Use row subgrids for neighboring cards and retain a flexible fallback. Board formatting uses labeled native controls with visible keyboard focus and selected states.

## M7.26–M7.31

Use a dedicated creative toolbar alongside the existing card controls. The lock indicator stays outside exported content. Design preview uses the target aspect ratio. A locked card is an obstacle, and heading space is optional. Background colors belong to a board, independent of application accents. Inspire me generates a fresh background and contrasting text (at least 4.5:1), with random alignment, size, weight, italic and one of the five supported fonts. Keep the current generated background available in the card editor.

## Vision Board palettes

Horizon uses the five brand colors. Horizon Extended adds cyan, blue and coral. The other choices are Ocean, Sunset, Forest, Pastel, Earth, Lavender, Midnight and Monochrome. Place swatches beside the name in each option and in the closed field. Only Custom palette shows editing controls below. Preview random colors before selection and keep them stable until a new draw. Generated harmonies use monochromatic, analogous, complementary or triadic hues. Automatically assigned ink targets 4.5:1 or better on solid card colors. Check manual text overrides, locked headings and text over images or gradients visually.

Background color controls display centered labels over the selected fill. Use the same contrast calculation as card text. Keep the native color input over the full control with a visible keyboard focus ring and a subtle edge on pale fills.

Inspire me uses a growing, styled plain-text field inside the preview. A pencil and focus outline signal editing. Keep automatic quotation marks outside the editable value and use the same display rule for previews, saved cards and exports.

## Alpha surfaces

Follow [brand guidelines](BRAND_GUIDELINES.md) for the shared B and B+ artwork, tracker card colors and export signatures. Keep tracker surface choices independent of category assignment. Retain text labels and visible focus indicators. About pairs the package version with a separate phase label and keeps public issue guidance near the links. Wrap links on narrow screens.
