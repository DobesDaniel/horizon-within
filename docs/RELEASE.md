# Alpha releases

## v0.2.0 · Alpha — 2027-01-01

[HorizonWithin v0.2.0 · Alpha](https://dobesdaniel.github.io/horizon-within/) was published from commit 3382f99. [Workflow run #4](https://github.com/DobesDaniel/horizon-within/actions/runs/53058960278) completed at 00:01 UTC. This Pages update includes the workspace transition fix, M9 Settings redesign and M10.1–M10.16.

Hosted verification in Edge passed 105 of 106 scenarios on the first run, including the version check in About. The mobile background test read colors before confirming navigation. After adding an active-route check and comparing wave fill to the module icon, both background tests passed three consecutive times on the same deployment. No application code changed. Physical devices remain unverified.

## v0.1.0 · Alpha

[HorizonWithin v0.1.0 · Alpha](https://dobesdaniel.github.io/horizon-within/) was published on 2026-12-31 from commit 0659358. [Workflow run #2](https://github.com/DobesDaniel/horizon-within/actions/runs/52923278303) completed at 07:26 UTC. This is a Pages deployment. Git tags and GitHub Releases are separate.

## First release scope and audit

| Area | Local evidence | Remaining work |
| --- | --- | --- |
| Demo and Local | Separate stores, reset, reload, backup and restore passed on Pages | Recheck the switch guard after the next deployment |
| Goals, challenges, boards and Dashboard | Domain tests and browser flows including mobile sizes, Czech and English | Real-device smoke tests |
| Calendar | Placeholder in navigation | Event management is deferred |
| Personal storage (BYOS) | Outside this Alpha | M11 provider feasibility and sync review |
| Cloud, authentication, RLS and quotas | Outside this Alpha | M19 hosting, design and security review |
| Landing page, PWA and additional layouts | Outside this Alpha | M10 entry implemented locally, tentative M14 and M18 extensions |
| Packaging | Hosted HTTPS, hash routes, About links, local assets and notices checked | Repeat on each deployment |

Use the version in package.json and the phase in src/config/branding.ts. Keep the lockfile version aligned. The package and backup format versions are independent. Record a dated changelog entry only when a release is actually published.

## Repeatable local validation

1. Use Node 24 and a clean checkout. Run npm ci and the [README checks](../README.md#local-development), then npm audit. Investigate advisories without applying automatic upgrades. Audit results describe known advisories at query time.
2. The production build runs scripts/check-pages.mjs. Review dist for unexpected public files, including images and third-party notices. The path allowlist cannot detect private content inside an allowed file. Never put backups, credentials, private images or real user records into source, public or client environment variables.
3. Use npm run preview and open /horizon-within/ on the printed origin. Check the [workspace entry flows](WORKSPACE_ACCESS.md) in a fresh profile and a returning Local profile. Verify each hash route after refresh. Test Settings → About, theme, language, Demo reset, Local reload, backup restoration and board export with synthetic records. Use a disposable profile for destructive checks.
4. The full suite uses Edge. The workflow smoke test uses Playwright Chromium with PAGES_CHECK=1. It checks all six routes, page errors, unexpected external requests, About and production notices. A smoke test does not replace the full local suite.

## Privacy and publication gate

- Local data belongs to the browser profile and [origin](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy). Paths on the same host do not isolate IndexedDB. Review every other project served from the same GitHub Pages origin. If another project is untrusted, stop and evaluate an isolated origin before encouraging Local use.
- Localhost, preview, Pages and a future custom domain have separate storage. Use a private, unencrypted .hwb backup for transfer. Import replaces the destination workspace after confirmation. Site data removal can destroy the only copy.
- Check repository visibility and history separately from the deployed site. Ignoring a file or removing it from the index does not erase prior commits. Review old private notes and assets before any visibility change. Never include a backup in a public issue.
- Confirm [Pages eligibility](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), current [limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), Actions availability and zero-cost eligibility. Stop if billing, a visibility change or a new service would be needed. No password collection or Cloud credentials belong in this build.

## M8.7 — deployment procedure for approved revisions

1. Confirm the repository name, default branch main, expected project path /horizon-within/, owner authorization and reviewed commit. The owner manages commits and pushes. The [manual workflow](../.github/workflows/pages.yml) must exist on the [default branch](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
2. Review repository permissions and restrict the github-pages environment to main. Select GitHub Actions as the Pages source following the [custom workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Do not enable billing.
3. Only for the approved revision, manually dispatch Publish HorizonWithin to GitHub Pages on main and enter PUBLISH. The input guards against accidental runs. Repository permissions and environment rules control authorization. A push or pull request cannot trigger this workflow.
4. A read-only job installs locked dependencies, runs lint, unit tests, type checking, build checks and the Chromium smoke test. Only dist is uploaded. A separate job receives Pages and OIDC write permissions. Check the resulting URL and revision.

## M8.8 — hosted verification

The original 90 Playwright scenarios passed on the live origin in Edge 159.0.4402.78 using isolated browser contexts. Coverage includes keyboard navigation, Demo reset, Local persistence, linked data, backup round trips with images, invalid imports, PNG/PDF downloads and the six hash routes. The root, LICENSE.txt, notices.txt, repository and changelog returned HTTP 200. The public issue link redirected to GitHub sign-in without submitting an issue.

Touch emulation in Chromium 161.0.8219.4 (Pixel 7) and WebKit 27.2 (iPhone 13) covered navigation, reload, horizontal overflow, Local mode, Czech and dark appearance. Physical Android Chrome and iOS Safari remain unverified.

On the published build a rapid theme edit can be ignored while opening Local. Wait for the Local indicator before editing. A local fix makes Settings inert only during a workspace switch. A blocked IndexedDB upgrade reproduced the unguarded state on Pages and verified the guard locally in WebKit. The new regression scenario targets the next deployment.

To retest the deployed revision from PowerShell, run the following in a fresh terminal. This uses the public URL instead of starting Vite. Run the tests matching the deployed revision, as unreleased fixes can introduce expectations that the current site cannot satisfy.

~~~powershell
$env:HOSTED_CHECK = '1'
try {
  npm.cmd run test:e2e -- --workers=3 --timeout=75000 --output=test-results-groups/hosted
} finally {
  Remove-Item Env:HOSTED_CHECK
}
~~~

### Follow-up checks and recovery

Check HTTPS, direct navigation, refresh, assets, About links, mobile Safari and Android Chrome, desktop keyboard access, language and theme changes, Demo and Local isolation, reload, PNG/PDF download and a synthetic backup round trip. Record browser versions, URL, revision and any failures. If a release breaks, pause publication and request approval to restore a reviewed revision on main or unpublish. Never clear browser data as part of rollback. Verify storage compatibility before serving older code.
