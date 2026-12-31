# HorizonWithin development

- Communicate with Daniel in Czech. Write code, comments, documentation and suggested commit messages in English.
- Follow docs/PROJECT_SPEC.md and the current approved milestone. Record major choices in docs/DECISIONS.md.
- Ask before changing scope, architecture, security or costs. Keep recurring costs at zero. Never provision services, enable billing or deploy without explicit approval.
- Never commit or push. The owner uses GitHub Desktop.
- Check the current branch before implementation. The owner creates and switches branches, merges and removes them in GitHub Desktop. For each major milestone, use a temporary feature branch from up-to-date main. If it is missing, coordinate with the owner before implementation. Small fixes and documentation may go directly on main.
- Keep main tested and ready to deploy. Run the full README checks and report results before a feature merge. No permanent develop branch or mandatory pull request is required. Deploy manually from main only with explicit approval. Change versions only during release preparation.
- Centralize branding in src/config/branding.ts. Follow docs/BRAND_GUIDELINES.md, src/config/colors.ts and src/styles/tokens.css for palettes and semantic colors. Keep both locales complete. Preserve keyboard and touch access.
- Keep shared business rules independent of React, layouts and persistence. Add dependencies only when needed and review licenses.
- Keep credentials, personal records and private assets out of source, logs, fixtures and builds. Use synthetic demo data.
- Run the checks in README.md, update relevant docs and roadmap, report changed files, results and unresolved issues, then wait for the next instruction.
- Use decimal milestone IDs consistently in documentation, tests, reports and suggested commit messages. Use M3 for a phase, M3.1 for a milestone and M3.1.1 for a follow-up. Keep release versions separate. Use former IDs only in the roadmap cross-reference.
- Ignore NOTES.md
