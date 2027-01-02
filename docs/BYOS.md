# Personal storage (BYOS)

## M11.1 — Feasibility

The Google development client is registered. Live desktop tests have started. No billing is authorized. Public rollout depends on the checks below.

## M11.3 — Google Drive development preview

Use the development project's web client with Drive API enabled, an approved test account and the drive.appdata scope. Set VITE_GOOGLE_CLIENT_ID in the ignored .env.development.local and restart Vite at http://localhost:5173/horizon-within/. Register the origin without the path. Never put a client secret or token in the frontend. Leave the client ID unset for release builds.

1. Use a clean browser profile with synthetic Local data. Export a safety backup before replacement. Choose Connect Google Drive and then Choose Google account on entry or in Local settings under Data & backup. The first click contacts Google. Access expires and must be renewed after reload.
2. Compare record counts and image sizes. Use local copy uploads the complete workspace. Use Drive copy replaces Local after confirmation. The app adds no encryption to the archive. Keep independent backups.
3. Sync now checks for changes. Optional automatic uploads wait four seconds after edits while the app is running and connected. Remote replacements still require confirmation. Offline edits stay local. After errors, check again before retrying. Wait after rate limits and check available storage after quota errors.
4. Each upload adds a full workspace.hws in the hidden app folder. Reported usage covers retained workspace files. No old versions are pruned. Above 5 MB the app starts a [resumable upload session](https://developers.google.com/workspace/drive/api/guides/manage-uploads) and sends one PUT. Interrupted transfers restart after review.
5. On simultaneous edits, review the copies and choose the version to keep. Selecting a Drive sibling creates a new revision before comparing with Local again. There is no field-level merge. If the remote copy disappeared, investigate before disconnecting and linking again.
6. Disconnect clears the device checkpoint. Keep Local unless intentionally clearing it. Manage authorization separately in [Google account connections](https://myaccount.google.com/connections).

### Live acceptance progress

After the owner revoked Google access, Chrome prompted for reconnection and retained four goals, one board, eight categories and one image locally. The header now also offers reconnection when access expires.

The test account's Google permissions page listed only access to the app's own Drive configuration data (drive.appdata). Drive reported 27 kB of hidden app data, consistent with the app's 27.2 kB reading. This check covers the Google grant. It does not verify how the app handles workspace content.

Using isolated Edge and Chrome sessions on one computer, the owner verified a goal upload and restore. After the stale preview fix, Chrome automatically uploaded a third goal and Edge restored all three. Chrome also restored an Edge board with its image, styled note and relative card placement intact.

Chrome detected conflicting edits even with four goals on each side. Choosing the Drive copy restored the Edge goal and discarded the Chrome-only edit as intended. The owner confirmed the final Synced status.

After manual conflict resolution in Edge and restoring the Drive copy in Chrome, the palette changed from Horizon to Pastel. Chrome showed Dark, Vivid and Pastel with Synced status. Chrome also showed the completed test goal with a dated Completed entry in Progress history.

Disconnect preserved Local and reconnect found the Drive copy with the same counts. A restore increments local edit counters, which could trigger unnecessary review after reconnect. Content matching now ignores these counters while keeping transaction and remote version checks. After the fix, Chrome reconnected to the live account and showed Synced with unchanged reported usage of 59.7 kB. Reauthorization after revocation also returned to Synced at 59.7 kB. A separate synthetic archive of 6,746,040 bytes passed a live resumable upload, download, size check and content checksum comparison in Chrome. This test did not simulate an interrupted connection.

### Future automatic sync experience (discussion only)

Ask once for explicit automatic sync consent. After the initial copy decision, handle routine uploads and safe incoming changes without repeated prompts. Keep a quiet status indicator and offer optional details in Settings including last success, pending changes, errors, storage use, synced preferences and granted access. Explain how to inspect Google permissions and export a readable summary of the stored data. Ask for intervention when access must be renewed or changes cannot be reconciled safely.

### Future conflict handling ideas (discussion only)

- Compare stable IDs and content fingerprints against the last shared version. Keep independent additions with different IDs. Check for deletion before treating a missing record as new.
- For the same ID, compare revisions and content. Consider modification times as context. Review divergent edits and edit-versus-delete cases explicitly. Show differences, device and time when available.
- Consider temporary deletion markers (deleted flag, ID and deletion revision or time). Omit deleted content from active records and new devices while sharing enough metadata to prevent stale copies from restoring it.
- Evaluate periodic cleanup, acknowledgement by other devices and a fresh comparison for devices returning after retention expires. Leave the retention period and merge policy open.

## Provider decision

1. **Google Drive first.** Register a web OAuth client only after approval. Test the narrow [drive.appdata scope](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) for a hidden [application folder](https://developers.google.com/workspace/drive/api/guides/appdata). Users cannot browse it like ordinary files and can lose it when removing the integration. Retain independent downloadable backups. Stay on the no-charge [Standard tier](https://developers.google.com/workspace/drive/api/guides/quotas), respect project and user limits, back off on throttling and report full storage. Recheck quotas before rollout. The [browser token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model) needs a user gesture to renew expired access. Offer Reconnect and Sync now. Promise foreground sync only.
2. **OneDrive second.** Check the owner's existing [Azure subscription, tenant and registration role](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app) before committing to a free setup. Stop if paid enrollment is required. Target personal accounts using [SPA authorization code with PKCE](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow). Test delegated Files.ReadWrite.AppFolder, currently marked preview in the [permissions reference](https://learn.microsoft.com/en-us/graph/permissions-reference). Handle user deletion of the [app folder](https://learn.microsoft.com/en-us/graph/onedrive-sharepoint-appfolder), consent withdrawal and [session renewal](https://learn.microsoft.com/en-us/entra/identity-platform/refresh-tokens). Recheck [metered APIs](https://learn.microsoft.com/en-us/graph/metered-api-list). Do not broaden permissions as a fallback.
3. **Apple devices.** Test both providers in Safari and the [Home Screen web app](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27). Test manual .hwb export and restore through Files with iCloud Drive. This is a user-controlled backup. [CloudKit JS](https://developer.apple.com/documentation/cloudkitjs) targets an Apple app's databases, not arbitrary iCloud Drive files. Defer it under the zero recurring cost target.

## Hosting and privacy gates

- The current project path shares IndexedDB and script trust with other sites on the same origin. [Google JavaScript origins](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow) exclude paths. Review all sibling sites, [domain authorization](https://developers.google.com/identity/protocols/oauth2/policies), [brand verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification) and [Pages restrictions](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Do not assume approval of dobesdaniel.github.io. Prefer a dedicated controlled origin before real data. If moving, retain an export path on the old origin and verify import before switching.
- Publish a public privacy notice, support contact and disconnect instructions. Request consent only on Connect. Use provider-hosted login, separate development and production registrations, exact HTTPS callbacks and SDK state checks before hash routing. Never collect passwords or ship client secrets. Keep tokens out of logs, URLs after callback, backups and workspace records. Prefer in-memory access. Verify popup cancellation and redirect recovery.
- Identify the provider account and workspace before uploading. Confirm first transfer and show counts, direction and image sizes. Default to keeping both copies if both contain data. Never upload Demo or another account's pending changes. Explain that provider access controls do not provide end-to-end encryption. Decide encryption and shared-device retention before real data tests. Distinguish disconnect, revoke, clear device and delete remote data.

## M11.2 — Transfer foundation

Implemented without provider SDKs, UI, timers or persistent credentials. The application still runs entirely in Demo or Local. The in-memory remote lives only in tests.

1. Bind a WorkspaceStorage instance to immutable provider, account and workspace identifiers. Its read operation returns a complete, revisioned Blob. Only confirmed absence returns null. A network or access error rejects. Writes must atomically match the expected revision, including create-only writes. Never reuse revisions.
2. Call previewSync with localWorkspace, the adapter and the last confirmed checkpoint for that target, if available. The preview includes counts and image bytes. On first connection, confirm an upload to empty storage or review a download. Export a safety copy before accepting replacement. Do not silently restore over a populated device.
3. Execute only the confirmed preview operation. A changed Local snapshot invalidates replacement inside the IndexedDB transaction. A changed remote revision invalidates the upload. The checkpoint uses the actual committed Local revisions, which can differ from remote revisions.
4. Keep checkpoints on the device. The caller owns their lifetime. Save a returned checkpoint only after success or a verified content match. A match also recovers a lost write response. With no checkpoint, start from review again. Invalidate pending previews on disconnect. Persistent checkpoint storage and provider session handling belong to integration.
5. On conflict or remote deletion, both copies stay untouched. Keep Local available, preserve separate exports and require review. There is no automatic merge. After a failure retry from a fresh preview. A provider without atomic writes needs an alternative such as immutable sibling revisions before enabling sync.

### Format and migration

The internal horizon-within-sync v2 manifest reuses [backup framing](BACKUP.md) and validation. Its checksum includes image hashes and excludes wall time. This detects changes, not authenticity. Local period and lastYear stay on the receiving device. Explicit startup page, language, appearance, greeting, dashboard and tracker choices travel with the data. Navigation history, current zoom, tokens, storage identity and checkpoints are outside the archive.

The reader validates manual v1 backups before applying device choices in memory. Manual .hwb export and import remain v1 only. A newer sync version or unknown top-level module stops preview before any write. For a new module, bump the sync version, add a validated field and migration default, update the Local transaction and test old and new readers. Storage providers continue to transport opaque files.

### Integration follow-up

The 32 MiB limit covers the manifest only. Measure mobile memory, transfer size and [resumable uploads](https://developers.google.com/workspace/drive/api/guides/manage-uploads) before splitting immutable images from versioned records.

Save locally first. Refresh on connect, resume and explicit sync. Verify atomic revision preconditions per provider. Until proven, allow explicit backup and restore only.

## Acceptance before release

Use synthetic accounts and two devices. Test concurrent edits, two browser tabs, offline edits, interrupted uploads, quota exhaustion, corrupt files, expired access, wrong account, remote deletion and disconnect. Confirm recovery of links, progress, preferences and images. Test desktop Edge and Chrome, Android Chrome and physical iPhone Safari plus Home Screen. Check storage separately after installation, login return, relaunch and [storage eviction](https://webkit.org/blog/14403/updates-to-storage-policy/).

M14 should reuse the web UI and keep storage adapters independent of browser login. A future App Store build needs separate review of [native authorization](https://developers.google.com/identity/protocols/oauth2/native-app), local persistence, signing, [membership costs](https://developer.apple.com/programs/enroll/) and [minimum functionality](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality). No native release is scheduled.

### iPhone installation handoff

[WebKit describes copying cookies but not IndexedDB](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/) when creating a Home Screen app. Treat installation as a new device. Before installation, offer a verified export or confirm the last successful sync. After installation, offer restore or reconnect. Never publish an empty workspace over an existing remote one. Keep the Safari copy until the user verifies the transfer.
