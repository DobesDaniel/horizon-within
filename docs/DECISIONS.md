# Decisions

## M1.2

- Use native radio groups for mutually exclusive preferences. Arrow keys move the selection and a checkmark identifies it without relying on color.
- Keep accent colors independent of workspace content and illustrations. Teal remains the default. Defer persistence until M2.

## M1.1

- Use React, TypeScript, Vite and Tailwind. Use native controls for the preview. Add component libraries when interaction complexity warrants them.
- Use hash routes with the Vite base /horizon-within/ so refreshes load the same static entry point. Verify auth callbacks before enabling Cloud.
- Use English and system appearance by default. Keep the product tagline unchanged in both locales.
- Build Demo and Local first. Verify backup before provisioning Cloud.
- Defer deployment. Review GitHub Pages password guidance, shared-origin storage, Supabase email delivery and free limits before approving Cloud. No paid services are authorized.
