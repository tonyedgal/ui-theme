# UI-Theme

**Read [AGENTS.md](AGENTS.md) first.** It holds the rules for coding, testing,
human communication, and commits. This file describes the project.

UI-Theme is a TypeScript monorepo for a theme library, its website and
reference applications. The published runtime is `@ui-theme/core` and one
package for each framework, such as `@ui-theme/react` and `@ui-theme/vue`.
`uitheme-web` is the compatibility package: it bundles their sources with the
2.3.0 entry points. The website workspace is `ui-theme-web`; these names refer
to different packages. Reserve `@ui-theme/web` for future Web Components.

## Stack

- pnpm workspaces and Turborepo; Node.js >=22.18.0. Use the pnpm version in
  the root `packageManager` field.
- Runtime: TypeScript, a framework-free core with one package per framework, tsup, Vitest, and Playwright. UI primitives belong to copied registry controls.
- Framework packages have `@ui-theme/core` and their framework as peer
  dependencies. They import only the core entry points, never core source files.
- `@ui-theme/core/internal` is private to the `@ui-theme` packages, but
  append-only within a major version: add exports, but never remove them or
  change them incompatibly. Breaking changes wait for a major release. Peers use
  `^` ranges, so an older framework package can run with a newer core.
- Website: Next.js App Router, React, Fumadocs with MDX, Tailwind CSS v4,
  shadcn components, and Hugeicons.
- ESLint uses the root flat configuration. Prettier controls formatting.

## Project structure

```text
packages/core/                 # @ui-theme/core: state, storage, scripts, transitions
  src/server.ts                # Server helpers (./server)
  src/vite.ts                  # Vite plugin (./vite)
  src/internal.ts              # Helpers for the framework packages only
packages/react/                # @ui-theme/react: hooks and providers
  src/next.ts                  # Next.js provider (./next)
  src/tanstack.ts              # TanStack server helpers (./tanstack)
  tests/browser/               # React browser fixture and Playwright tests
  tests/types/                 # Consumer type contracts
packages/vue/                  # @ui-theme/vue: plugin, provider, and composables
  src/nuxt-module.ts           # Nuxt 4 module (./nuxt)
  tests/vue-browser/           # Vue and Nuxt browser fixtures
packages/svelte/               # @ui-theme/svelte: context provider and SvelteKit hooks (ESM only)
  src/sveltekit.ts             # SvelteKit handle and cookie storage (./sveltekit)
  tests/svelte-browser/        # Svelte and SvelteKit browser fixtures
packages/solid/                # @ui-theme/solid: provider and useUITheme for Solid 2 (ESM only)
  tests/solid-browser/         # Solid and Solid SSR browser fixtures
packages/angular/              # @ui-theme/angular: providers and signals for Angular 21 and 22 (ESM only)
  src/ssr.ts                   # Angular SSR response helpers (./ssr)
  tests/angular-browser/       # Angular SSR browser fixture
packages/react-native/         # @ui-theme/react-native: provider, native pickers, and styling adapters
  src/core/                    # Own theme store; does not use @ui-theme/core
  src/expo.tsx                 # Expo UI pickers (./expo)
  src/screen-transitions.tsx   # Skia screen transitions (./transitions)
packages/ui-theme/             # uitheme-web: compatibility bundle of core, React, and Vue
packages/ui-theme-cli/         # Optional installation and migration CLI
packages/ui-theme-registry/    # Private templates, builder, and immutable release archives
apps/ui-theme-web/             # Website and documentation
  app/(home)/                  # Home page
  app/docs/                    # Documentation routes
  components/                  # Website components
  content/docs/                # MDX documentation
  lib/source.ts                # Fumadocs content adapter
.changeset/                    # Pending package release notes
```

## Common commands

Run these from the repository root:

```bash
pnpm install --frozen-lockfile
pnpm --filter @ui-theme/core build
pnpm --filter @ui-theme/react build
pnpm --filter @ui-theme/react test
pnpm --filter @ui-theme/react test:types
pnpm --filter @ui-theme/react test:browser
pnpm --filter @ui-theme/vue test:browser
pnpm --filter @ui-theme/svelte test:browser
pnpm --filter @ui-theme/solid test:browser
pnpm --filter @ui-theme/angular test:browser
pnpm --filter uitheme-web build
pnpm --filter uitheme-web test:package
pnpm --filter ui-theme-web dev
pnpm --filter ui-theme-web typecheck
pnpm --filter ui-theme-web build
pnpm lint:check
pnpm format:check
```

The React browser fixture uses `http://127.0.0.1:4179`. The website normally
uses port 3000. Check for an existing server before starting another server.
Build `@ui-theme/core` before a framework package, and build a package before
testing a consumer: the browser fixtures import the published entry points from
`dist`, rather than importing source files directly.

`uitheme-web` 2.3.0 and `uitheme-cli` 1.4.0 are frozen: they stay public on npm
and never release again. `@ui-theme/cli` releases in the same fixed group as the
runtime packages. `uitheme-cli` 1.4.0 reads `/r/manifest.json`, so that file
stays frozen in `packages/ui-theme-registry/releases/manifest.json`.
`@ui-theme/cli` reads `/r/v2/manifest.json`.

`uitheme-web` must keep the exports, formats, and names of 2.3.0.
`packages/ui-theme/tests/uitheme-web-2.3.0.json` records them, and
`test:package` compares the build with that record. Add new frameworks to the
`@ui-theme/*` packages only. Registry controls, the CLI, and the website use the
`@ui-theme/*` packages. Never mix them with `uitheme-web` in one app: the
providers do not share state.

## Theme and animation contracts

- Keep light/dark mode and color palettes distinct. Provider controls share
  provider state. Standalone controls may own their state.
- Preserve storage behavior, hydration, reduced motion, interrupted transitions,
  and error cleanup when changing the transition path.
- Read official View Transitions documentation before animation changes. Inspect
  actual browser behavior, including the relevant high DPI display conditions.
- Animation origins use viewport-relative CSS pixels. Use the clicked element
  or an explicit origin. Do not multiply DOM rectangles by `devicePixelRatio`.
- Paired SVG logos use the current theme's asset. `logoDark` is normally light
  or white and starts a dark-to-light transition. `logoLight` is normally dark
  or black and starts a light-to-dark transition. Both assets are required.
- Keep the logo centered. Preserve intrinsic aspect ratios when a dimension is
  `"auto"`. See
  [the archived logo guide](https://github.com/tonyedgal/ui-theme/blob/568b282c61e1071ddb2d4acd470374de36862d4e/docs/stationary-logo-transition.md).

## Website work

The root layout renders `components/site-header.tsx` on the home and docs routes.
Keep its Docs and Components links centered on desktop. Below 1024px, move
navigation, search, GitHub, and the palette selector into the hamburger menu.
Keep the appearance toggle visible in the header. Fumadocs navigation stays disabled.
Use the shared header height and safe-area insets for sticky layout offsets.
The development-only `/dev/responsive` route exercises long and multilingual
labels, empty lists, one option, many options, and enlarged text. It returns 404
in production. Keep these fixtures out of public documentation.
For a phone preview over the local network, start the dev server with
`UITHEME_DEV_ORIGIN` set to the Mac's current LAN hostname or IP address.
Search follows `visualViewport` resize and scroll events. Keep the input and
Done control visible when the keyboard leaves little space. Reveal the results
when the keyboard closes. Recover focus once after an unusable rotation; do not
blur the input on each resize. Bound the results scroll area by the visible viewport.
Keep the HTTP clipboard fallback limited to development. Copy fetched content
through a promised `ClipboardItem` to preserve Safari's user gesture.
The landing page uses a short introduction and live registry controls below the
first screen. Keep those controls on the shared site provider.

`components/theme-tagline.tsx` reads the theme preference and resolved appearance.
Its browser animation hook waits for the shared theme transition to finish.
Replay on appearance changes, including System changes, but not palette changes.
Keep the sentence readable before hydration and use a static result for reduced motion.
Use a reading pace for the stagger: Light, dark, everything, in, between.
Keep “and” plain. The full sequence takes about three seconds.

Use the existing design as a guide. Keep margins, padding, icon spacing, and
control sizes consistent. Preserve the existing hero and install snippet unless
changing them is part of the request. Use the shared theme library for examples.

`apps/ui-theme-web/instrumentation-client.ts` initializes PostHog once, only in
production on `www.ui-theme.dev`. It captures pageviews on every route,
including client navigation and back/forward, plus autocapture, session
recordings with console logs and network timing, heatmaps, dead clicks, web
vitals, and exceptions. Do not initialize a second client or add manual
pageview captures. The build needs `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` and
`NEXT_PUBLIC_POSTHOG_HOST`. Local and preview hosts do not send events.

The website has its own generated Next.js agent guidance in
`apps/ui-theme-web/AGENTS.md`. Read the relevant bundled Next.js documentation
under that app's `node_modules/next/dist/docs/` before changing Next.js code.

Scope website-only dependencies and rules to the website. Do not expand a
website task into package or workspace changes without a necessary reason.

## Documentation language and navigation

Follow [the writing guide](WRITING.md). Use ASD-STE-inspired clear
English for about 80% of documentation prose. Keep technical terms and exact
identifiers. This is a style target, not a formal compliance score. Review titles,
descriptions, tables, API text, and AI Agent notes as well as body text.
Preserve code examples and historical verification facts.

Write for library consumers. Include information that helps them install,
configure, use, customize, or troubleshoot UI-Theme. Keep internal build hashes
and maintenance details out of component guides. Consult comparable framework
or component documentation when unsure whether a detail helps the reader.

`apps/ui-theme-web/lib/docs-tree.ts` builds the ordered documentation tree.
`lib/docs-navigation.ts` derives the sidebar, mobile menu, and pagination from
that tree. General pages follow `content/docs/meta.json`. Component pages follow
the canonical component order and use titles from their MDX frontmatter. Do not
create another page-order list in a renderer. Preserve the selected primitive
base, Tailwind version, and language between component links.

The navigation includes `/docs/llms`. Link that page to `/llms.txt` and
`/llms-full.txt`. Serve individual Markdown pages through `/llms.mdx/docs/...`
and the `.mdx` URL rewrite. Use `lib/llm-docs.ts` for the page inventory and
`lib/component-markdown.ts` for expanded component text. Keep copied pages and
LLM component guides aligned with their MDX source. LLM examples use Tailwind 4
and TypeScript for each supported primitive base.

## Registry component documentation

Each control has a page at `/docs/components/<base>/<component>`. Keep the base
switcher, installation command, usage, and copied source aligned. Preserve
Tailwind and language choices when switching bases. Source comes from the built
registry; documentation must describe the canonical control's actual contract.

Use the shared section order: Preview, Examples, When to use, When not to use,
Installation, Usage, API reference, Keyboard, Accessibility, Theme behavior,
AI Agent notes, Source, Customization, and Credits. Keep decision guidance and
agent instructions specific to each control. Do not add empty or speculative
capabilities, integrations, or attribution.

Keep existing component previews and registry controls. Documentation references
inform section organization and writing, not new components or replacement demos.
Include reduced-motion behavior and provider requirements in the docs.

AI Agent notes explain the supported framework import, local control path,
provider wiring, controlled state, CSS requirements, and relevant verification.
They must not imply an MCP service or an integration that is not implemented.

Credits are the final content section. For components we design from a reference,
credit the source site or product with a direct link and an accurate description
of its contribution. Keep component inspiration and primitive dependencies
distinct. Do not apply shared documentation or layout credits to existing controls.
Reference names belong only in Credits and the metadata that renders them, as
specified by section 8 of `AGENTS.md`. Adapt examples to UI-Theme rather than
copying a reference's layout or wording without judgment.

Write component documentation in `apps/ui-theme-web/content/components/<name>.mdx`.
Each control has one document shared by Base UI, Radix, Reka, and UI SDK. Use H2 headings
for the required sections, in the order defined by `lib/component-sections.ts`.
The `componentContent` Fumadocs collection applies `remark-component-sections.ts`
during MDX compilation. Missing, duplicate, empty, or reordered sections fail the
build. Preview, Examples, Installation, Usage, API reference, and Source must each contain
their corresponding `Registry*` block exactly once. Do not hide written prose in
TypeScript objects or JSX. Keep only variant-dependent API data and primitive
credits in `lib/component-guides.ts`. Interactive blocks and preview state live
in `components/registry-preview.tsx`. Use
`content/components/_template.mdx.example` as the starting point for a new
document. Headings supply the page TOC.
The full-page Markdown copy must include decision guidance, API, AI Agent notes,
and Credits, matching the visible page.

## Documentation presentation

The content engine remains Fumadocs MDX and Core. Presentation lives in
`apps/ui-theme-web/components/docs/`. Use Tailwind for prose, navigation,
preview frames, tabs, code blocks, copy actions, tooltips, and pagination.
Keep CSS files for theme tokens and necessary stylesheet integration.

Use Outfit for site navigation, headings, and prose. Keep Geist Mono for code.
Preserve the measured rhythm:
14px prose at 1.75 line height, 20px section headings at weight 600, 12px code
at 24px line height, 12px sidebar links, and 48px between major sections.
Preview padding is 32px on smaller screens and 80px on desktop.

Highlight registry source and usage on the server with `lib/highlight-code.ts`.
Keep Shiki out of browser imports. MDX fences share `lib/code-themes.ts` and the
same code-block renderer. Copy raw source, without line numbers or HTML.
Preview/code and package-manager tabs must support keyboard navigation and keep
source aligned with the selected framework, Tailwind version, and language.

Preserve required license and copyright notices for adapted portions.

## Inline disclosure surfaces

Use the private `SourceDisclosure` component for documentation source sections.
Keep content in its bounded scroll area. The default maximum is 384px, limited
to 60% of viewport height. Keep the bright trigger inset inside the muted frame. The inset follows
`--disclosure-padding`, which uses `--spacing` with a 4px fallback. The outer
radius equals the inner radius plus that padding.

Theme Selector and Color Theme Selector contain floating menus only. Install
Theme Disclosure or Color Theme Disclosure separately for inline radio choices.
Use disclosures only where expansion can move content below the trigger. Their
scroll area defaults to 240px and is limited to 60% of viewport height. Inline
panels stay open after selection and do not close on Escape. They use solid
borders.

Keep each registry control and its small icon renderer in one main component
file. Icon Theme Toggle also installs Theme Toggle as a registry dependency.
Reuse the configured shared `cn` utility. Do not add copied transition, border,
icon, class, or disclosure helpers. Import `ThemeControlTransitionProps` from
`@ui-theme/react` or `@ui-theme/vue`. Pass settings to the runtime directly;
undefined settings preserve the provider defaults. Only slide controls accept
`slideDirection`.

The component catalog and sidebar use Toggles, Switchers, Selectors, and
Disclosures. Keep group labels smaller and muted in the sidebar. Use one
canonical component entry and one page per primitive base. Keep motion styles
as a secondary classification.

Disclosure labels follow the expansion direction: below an upward trigger and
above a downward trigger. Preserve this order in custom layouts. Reserve room
for the full bounded panel, trigger, label, and frame padding in every disclosure
preview. Anchor upward controls at the bottom and downward controls at the top.
The preview and trigger must keep their position when the panel opens. The
current examples use `h-96` for the default 240px scroll limit. Adjust reserved
height when the scroll limit changes.

## Website theme tokens

Use one `SiteThemeProvider` for the full website. It wraps `NextUIThemeProvider`
from `@ui-theme/react/next`. Disable the Fumadocs appearance provider. Header controls
and registry previews must consume the same UITheme state. Vue, Svelte, Solid, and Angular previews run in an isolated iframe: they follow the site theme, but their own changes stay in the preview. Set transition
overrides on each control through its props. Other controls keep their own settings.

Define default light and dark tokens in `apps/ui-theme-web/app/global.css`.
Named palettes use `.theme-<key>` and `.theme-<key>.dark`. Register keys through
the provider and expose them in the site selector. Keep palette tokens, radius,
shadows, typography, and spacing in theme variables. Map Fumadocs aliases to those
variables. Do not force a palette through a docs marker or a separate stylesheet.

Use thin scrollbars with theme colors for visible scroll areas. Keep the explicit
hidden-scrollbar rules in `components/docs/code-block.tsx` and
`components/docs/component-preview.tsx`. These areas must remain scrollable.

The next component framing pass must review nested rounded shapes. For a uniform
inset, use outer radius = inner radius + padding. Account for the visible border
when measuring the inset. Preserve circles and intentional pill shapes. Audit
frames after selecting each palette, including the palette with a zero radius.

## Verification and releases

Use browser tests for rendered theme behavior. Test both transition directions,
reduced motion, origins, and cleanup. The library browser configuration includes
Chromium at DPR 1/2/3, WebKit, and Firefox. Save repeatable visual evidence when
checking animation appearance. State any manual testing that remains.

Run the checks relevant to the change. Run the full repository lint check before
pushing and distinguish existing findings from failures introduced by the task.
Do not silence lint errors or edit generated source to hide a failure.

Use Changesets for public package changes. Keep separate features in separate
Changeset files. Use a patch for a bug fix. Do not hand-edit generated versions
or changelogs. Verify the packed package when exports or build output change.

Follow the `/auto-commit` workflow in [AGENTS.md](AGENTS.md). Keep commits scoped
and preserve stashes. A passing local check does not confirm publication or
remote CI. Push and publish only within the human's explicit authorization.

## Checks

| When                 | What runs                                                                                                                                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Each commit          | lint-staged: eslint and prettier on the staged files.                                                                                                                                                                                                          |
| On request           | `pnpm test:commit` validates the staged snapshot. `pnpm test:local` runs every local check, browser suites and release consumers included.                                                                                                                     |
| Pull request to main | CI audits the production dependencies, then builds, typechecks, and tests the affected packages and the website. Changes to runtime or registry code also run the Chromium browser suites. Pull requests into other branches and pushes to main run no checks. |
| Version pull request | The full release validation waits for maintainer approval, then runs every browser engine, the release consumers, and the CLI tests on Windows. It must pass to merge.                                                                                         |
| Publish              | The npm publish job waits for maintainer approval.                                                                                                                                                                                                             |

The example apps are in the
[uitheme-framework-guides](https://github.com/tonyedgal/uitheme-framework-guides)
repository.

`scripts/validation-plan.mjs` selects the checks for each changed path.
