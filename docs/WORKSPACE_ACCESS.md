# Workspace access

## Entry design

The desktop design places two equally prominent choices below the W5.3 symbol and tagline. Side-by-side descriptions let visitors compare where their changes go. On phones the same choices stack in reading order. Both layouts keep the language switch, privacy details, license and repository accessible without entering a workspace. The Horizon palette and system appearance apply before a profile opens.

| Action | Result |
| --- | --- |
| Open the site root for the first time | Show the entry page without opening IndexedDB. |
| Try Demo | Open temporary examples in the selected language. No account is required. |
| Use locally | Load the browser profile. A new profile starts with the entry language. Existing preferences take precedence. |
| Open the root with Local remembered | Resume the saved startup page. |
| Open a valid module or Settings link | Honor the link before the startup preference. Use Local when remembered, otherwise Demo. |
| Reload an open Demo module | Keep the route and start fresh examples. A new visit to the root shows the entry page. |
| Switch from the header | Stay on the current module using the other workspace's records and preferences. Demo changes survive switching within the same page session. |
| Reset Demo | Confirm before replacing temporary content. Keep Demo preferences. |
| Exit workspace | Return to the root, end the temporary session and forget automatic Local return. Preserve Local records. |

Select the current mode in the header to open the dialog. Escape dismisses it. Reset is available only in Demo. To remove Local records, use the separate confirmation flow in [Settings](SETTINGS.md).

## Storage and privacy

The existing `horizon-within:mode` choice controls automatic return. Exiting clears this choice. It does not sign out an account, lock the browser profile, erase records or close other tabs. Anyone using that profile can reopen Local. Keep private backups outside browser storage. Clearing site data or changing origin can make existing records unavailable.

When storage fails, the app reports the problem. A failed Local load does not import sample records into Local. If the browser cannot forget a Local session, exit reports the failure instead of claiming success. No data migration or hosted service is required.

## Future sign-in proposal

M11 can place an invitation-only sign-in form above the two existing choices on desktop. On mobile, use a single column and keep both alternatives reachable below the form. Recovery should open a separate step with a return to sign-in. An authenticated workspace would offer sign-out. No credentials, registration, recovery links or inactive account controls are delivered in M10.

## Validation

Run the [README checks](../README.md#local-development) with a disposable browser profile. Test keyboard dismissal, English and Czech, narrow dark screens, a fresh visit, a saved Local startup preference, direct links, Demo reset, Local re-entry after exit and blocked storage. Verify a synthetic Local goal survives exit and never appears in Demo. Repeat on the deployed origin only after an approved release.
