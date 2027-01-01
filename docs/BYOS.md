# Personal storage (BYOS)

## M11.1 — Feasibility

No provider registration, consent flow, mobile device test or live transfer has been completed. No billing is authorized. Public rollout depends on the checks below.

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
