# Contributing

Discuss substantial changes with the maintainer first. Keep patches focused and use English for code, documentation and commit messages. Include tests and update the roadmap when scope changes.

## Branch workflow

1. Keep `main` working, tested and ready to deploy. Start each major milestone from an up-to-date `main` on a temporary branch such as `feature/m9-settings-redesign`. Related submilestones can share it. Small fixes and documentation may go directly to `main`.
2. Use focused branches such as `fix/mobile-navigation`, `refactor/dashboard` or `experiment/new-layout` when isolation helps. For an urgent fix during feature work, start from `main` and bring the merged fix back into the feature branch.
3. Before merging, review the diff, update documentation, incorporate any changes from `main` and run the full [local checks](README.md#local-development) on the combined changes. Resolve failures and report outstanding issues.
4. The owner uses GitHub Desktop to manage branches, commits, pushes and merges. After confirming the merge on `main`, remove the temporary branch locally and on GitHub if published. Pull requests are optional. No permanent `develop` or release branch is needed.
5. A merge does not trigger deployment. Only change the version when preparing a release. Publish manually from `main` with the owner's explicit approval.

## Checks and licensing

Run all [local checks](README.md#local-development) before submitting. Include viewport details for UI changes. Use synthetic examples only. Never include credentials or personal data.

Review the [license](LICENSE) and identify any third-party code and its notices. Only contribute work you have permission to share. Do not assume permission for commercial relicensing.

For changes affecting packaging, also follow the [Alpha release checks](docs/RELEASE.md). Leave releases under Unreleased until publication. Never include a real backup in a bug report. Publishing requires a separate owner decision.
