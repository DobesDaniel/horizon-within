# Design system

The preview uses a system sans-serif stack with Georgia for the brand tagline. Edit product identity in src/config/branding.ts and semantic tokens in src/style.css.

Use surface and background tokens for hierarchy, ink for titles, muted for supporting text, line for boundaries and accent with wash for selection. The initial accent is teal. The decorative landscape is an original SVG. Respect the system color scheme unless Light or Dark is selected.

Choose Teal, Blue, Violet, Green, Amber or Rose. Each preset defines a light and dark foreground. The selected background mixes 9% of the foreground into the surface. Browser tests measure a minimum contrast ratio of 4.5:1 for active navigation text in both schemes.

Use the full sidebar above 980 CSS pixels, a compact rail with short labels from 761 through 980 and bottom navigation below that. Cards stack at 980 pixels. Keep controls keyboard accessible with visible focus. Use ChoiceGroup for labeled, mutually exclusive settings. Verify Czech labels, zoom and physical touch targets before release.
