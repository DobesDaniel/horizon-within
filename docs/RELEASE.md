# First Alpha release

Target **v0.1.0 · Alpha**. M8.1–M8.6 cover local preparation only. A successful local check does not publish an artifact, create a tag or establish that the repository is safe to make public.

## Scope and audit

| Area | Local evidence | Remaining work |
| --- | --- | --- |
| Demo and Local | Separate stores, reset, reload, backup and restore browser scenarios | Test the final origin with synthetic data |
| Goals, challenges, boards and Dashboard | Domain tests and browser flows including mobile sizes, Czech and English | Real-device smoke tests |
| Calendar | Placeholder in navigation | Event management is deferred |
| Cloud, authentication, RLS and quotas | Outside this Alpha | Separate M9 design and security review |
| Landing page, PWA and additional layouts | Outside this Alpha | Future roadmap review |
| Packaging | Hash routes, local assets, third-party notices and output allowlist | Confirm hosted HTTPS, paths and links |

Use the version in package.json and the phase in src/config/branding.ts. Keep the lockfile version aligned. The package and backup format versions are independent. Record a dated changelog entry only when a release is actually published.

## Repeatable local validation

1. Use Node 24 and a clean checkout. Run npm ci and the [README checks](../README.md#local-development), then npm audit. Investigate advisories without applying automatic upgrades. Audit results describe known advisories at query time.
2. The production build runs scripts/check-pages.mjs. Review dist for unexpected public files, including images and third-party notices. The path allowlist cannot detect private content inside an allowed file. Never put backups, credentials, private images or real user records into source, public or client environment variables.
3. Use npm run preview and open /horizon-within/ on the printed origin. Verify each hash route after refresh. Test Settings → About, theme, language, Demo reset, Local reload, backup restoration and board export with synthetic records. Use a disposable profile for destructive checks.
4. The full suite uses Edge. The workflow smoke test uses Playwright Chromium with PAGES_CHECK=1. It checks all six routes, page errors, unexpected external requests, About and production notices. A smoke test does not replace the full local suite.

## Privacy and publication gate

- Local data belongs to the browser profile and [origin](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy). Paths on the same host do not isolate IndexedDB. Review every other project served from the same GitHub Pages origin. If another project is untrusted, stop and evaluate an isolated origin before encouraging Local use.
- Localhost, preview, Pages and a future custom domain have separate storage. Use a private, unencrypted .hwb backup for transfer. Import replaces the destination workspace after confirmation. Site data removal can destroy the only copy.
- Check repository visibility and history separately from the deployed site. Ignoring a file or removing it from the index does not erase prior commits. Review old private notes and assets before any visibility change. Never include a backup in a public issue.
- Confirm [Pages eligibility](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), current [limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), Actions availability and zero-cost eligibility. Stop if billing, a visibility change or a new service would be needed. No password collection or Cloud credentials belong in this build.

## M8.7 — only after explicit approval

1. Confirm the repository name, default branch main, expected project path /horizon-within/, owner authorization and reviewed commit. The owner manages commits and pushes. The [manual workflow](../.github/workflows/pages.yml) must exist on the [default branch](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
2. Review repository permissions and restrict the github-pages environment to main. Select GitHub Actions as the Pages source following the [custom workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Do not enable billing.
3. Only for the approved revision, manually dispatch Publish HorizonWithin to GitHub Pages on main and enter PUBLISH. The input guards against accidental runs. Repository permissions and environment rules control authorization. A push or pull request cannot trigger this workflow.
4. A read-only job installs locked dependencies, runs lint, unit tests, type checking, build checks and the Chromium smoke test. Only dist is uploaded. A separate job receives Pages and OIDC write permissions. Check the resulting URL and revision.

## M8.8 — hosted verification

Check HTTPS, direct navigation, refresh, assets, About links, mobile Safari and Android Chrome, desktop keyboard access, language and theme changes, Demo and Local isolation, reload, PNG/PDF download and a synthetic backup round trip. Record browser versions, URL, revision and any failures. If a release breaks, pause publication and request approval to restore a reviewed revision on main or unpublish. Never clear browser data as part of rollback. Verify storage compatibility before serving older code.
