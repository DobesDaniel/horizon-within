# Workspace access

## M11.3 optional Drive entry

When configured, Connect Google Drive loads Google's sign-in library. Choose Google account opens consent and routes to Local → Settings → Data & backup for review. Existing Local users can start there directly. Demo stays isolated. Exiting ends the session. Disconnect removes the device link and offers a separate option to clear Local. Neither action removes Drive files. See [Drive setup and recovery](BYOS.md).

## Entry design

M10.13 applies Harmonized B curves to the Balanced layout from M10.12. The logo remains the only sun on the landing page. The four decorative Horizon layers occupy 26% of the small viewport height, or 18% at widths up to 620px. The content stays centered above the waves. Check the collapsed privacy section at 1440 × 900 and 390 × 844 without scrolling.

The desktop design places two equally prominent choices below the W5.3 symbol and tagline. Side-by-side descriptions let visitors compare where their changes go. On phones the same choices stack in reading order. Both layouts keep the language switch, privacy details, license and repository accessible without entering a workspace. The Horizon palette and system appearance apply before a profile opens.

| Action | Result |
| --- | --- |
| Open the site root for the first time | Show the entry page without opening IndexedDB. |
| Try Demo | Open temporary examples in the selected language. No account is required. |
| Use locally | Load the browser profile. A new profile starts with the entry language. Existing preferences take precedence. |
| Open the root with Local remembered | Resume the saved startup page. |
| Open a valid module or Settings link | Honor the link before the startup preference. Use Local when remembered, otherwise Demo. |
| Reload an open Demo module | Keep the route and start fresh examples. A new visit to the root shows the entry page. |
| Change workspace | Exit, then select a mode on the entry page. No records are transferred. |
| Reset Demo | Confirm before replacing temporary content. Keep Demo preferences. |
| Exit Demo | Return to the entry page and discard temporary changes without confirmation. |
| Exit workspace | Stop automatic Local return and go to the entry page. Preserve Local records. |

The workspace card sits above the section links in Settings. From a module on a phone, tap the Settings gear, then Exit Demo or Exit workspace. The mode label next to the gear is informational. From a Settings detail page, return to All settings to reach the card. Only Demo offers reset, with confirmation. Local deletion remains a separate confirmed action under Data & backup.

Above 760 CSS pixels the header also provides the same actions in a dropdown. Tab moves between actions and Escape returns focus to its trigger. Clicking or moving focus outside closes it. At 335 pixels and below only the brand symbol is shown beside the mode label and gear.

## Storage and privacy

The existing `horizon-within:mode` choice controls automatic return. Exiting clears this choice. It does not sign out an account, lock the browser profile, erase records or close other tabs. Anyone using that profile can reopen Local. Keep private backups outside browser storage. Clearing site data or changing origin can make existing records unavailable.

When storage fails, the app reports the problem. A failed Local load does not import sample records into Local. If the browser cannot forget a Local session, exit reports the failure instead of claiming success. No data migration or hosted service is required.

## Future sign-in proposal

M19 can place an invitation-only sign-in form above the two existing choices on desktop. On mobile, use a single column and keep both alternatives reachable below the form. Recovery should open a separate step with a return to sign-in. An authenticated workspace would show identity, account settings and sign-out in the same card. No credentials, registration, recovery links or inactive account controls are delivered in M10.

## Validation

Run the [README checks](../README.md#local-development) with a disposable browser profile. Test keyboard dismissal, English and Czech, narrow dark screens, a fresh visit, a saved Local startup preference, direct links, Demo reset, Local re-entry after exit and blocked storage. Verify a synthetic Local goal survives exit and never appears in Demo. Repeat on the deployed origin only after an approved release.
