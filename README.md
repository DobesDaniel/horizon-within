# HorizonWithin

*See beyond. Grow within.*

A free, source-available personal development workspace by Daniel Dobeš.

## Foundation preview

Explore five screens and switch between English and Czech. In Settings, choose System, Light or Dark and one of six accent colors. Use Tab to move between groups and arrow keys to select an option. Preferences reset on reload. Dashboard links open preview screens. Goal tracking, challenges, board editing and personal data storage are planned.

## Local development

Use Node.js 24 and npm. No environment file or cloud account is required.

~~~sh
npm ci
npm run dev
~~~

Open the printed URL including `/horizon-within/`. To check the project, run the following from the repository root.

~~~sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
~~~

Browser tests require Microsoft Edge and an available port 4173. They serve the existing production build. Use `npm run preview` separately to inspect it manually.

## Privacy and deployment

The preview uses no backend. Future modes include temporary Demo data, browser-local IndexedDB with explicit backups, and invite-only Supabase storage. Local data can be lost when browser storage is cleared. Cloud hosting and authentication require separate approval.

Vite builds static files in `dist/` for the GitHub Pages project path with hash routing. No deployment is configured. Client environment variables are public. Never put secrets in them.

See the [specification](docs/PROJECT_SPEC.md), [roadmap](docs/ROADMAP.md), [architecture](docs/ARCHITECTURE.md) and [contribution guide](CONTRIBUTING.md).

## License

[PolyForm Noncommercial 1.0.0](LICENSE), sourced from the [SPDX license list](https://spdx.org/licenses/PolyForm-Noncommercial-1.0.0.html). Third-party dependencies retain their respective licenses.
