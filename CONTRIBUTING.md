# Contributing

Thank you for your help. Before you start, search the open issues and pull
requests. For a new component or a large change, open a
[discussion](https://github.com/tonyedgal/ui-theme/discussions) first.

## About this repository

- [pnpm](https://pnpm.io) workspaces manage the packages.
- [Turborepo](https://turbo.build/repo) runs the builds.
- [Changesets](https://github.com/changesets/changesets) manages the releases.

## Structure

| Path                         | Workspace                | Contents                                     |
| ---------------------------- | ------------------------ | -------------------------------------------- |
| `packages/core`              | `@ui-theme/core`         | Framework-free web runtime                   |
| `packages/react`             | `@ui-theme/react`        | React, Next.js, and TanStack Start bindings  |
| `packages/vue`               | `@ui-theme/vue`          | Vue and Nuxt bindings                        |
| `packages/svelte`            | `@ui-theme/svelte`       | Svelte and SvelteKit bindings                |
| `packages/solid`             | `@ui-theme/solid`        | Solid bindings                               |
| `packages/angular`           | `@ui-theme/angular`      | Angular and Angular SSR bindings             |
| `packages/ui-theme`          | `uitheme-web`            | Compatibility bundle of core, React, and Vue |
| `packages/ui-theme-cli`      | `@ui-theme/cli`          | CLI that sets up apps and installs controls  |
| `packages/ui-theme-registry` | `@ui-theme/registry`     | Control templates and the registry build     |
| `packages/react-native`      | `@ui-theme/react-native` | React Native runtime                         |
| `apps/ui-theme-web`          | `ui-theme-web`           | Website and documentation                    |

`@ui-theme/*` and `uitheme-web` are libraries. `ui-theme-web` is the website.

## Development

You need Node.js 22.18 or later. Run `corepack enable` to use the pnpm version
in `package.json`.

1. Fork the repository, then clone your fork:

   ```sh
   git clone https://github.com/<your-username>/ui-theme.git
   cd ui-theme
   ```

2. Create a branch:

   ```sh
   git checkout -b my-new-branch
   ```

3. Install the dependencies and build the packages:

   ```sh
   pnpm install
   pnpm build:packages
   ```

### Run a workspace

Use `pnpm --filter <workspace>` to run a script in one workspace. For example:

```sh
pnpm --filter ui-theme-web dev
pnpm --filter @ui-theme/react test
pnpm --filter @ui-theme/cli test
```

The website opens at `http://localhost:3000`.

## Components

The control templates are in `packages/ui-theme-registry/src/templates`, with
one folder for each primitive base and framework: `react/base-ui`,
`react/radix`, `react/ui-sdk`, `vue/reka`, `vue/ui-sdk`, `svelte/ui-sdk`,
`solid/ui-sdk`, and `angular/ui-sdk`. Write TypeScript for Tailwind 4. The build creates the other
variants. In Svelte templates, keep TypeScript in the `<script lang="ts">`
block. The build removes the types from that block only, so the markup must be
plain JavaScript. Solid templates use Solid 2 JSX: `class`, not `className`.
Import their icons from `@lucide/solid`, not `lucide-solid`, which is for Solid 1.
Angular templates are standalone components with inline templates. They have
no JavaScript variant, so the build emits TypeScript only.

When you add or change a control:

1. Make the change for each base.
2. Update its page in `apps/ui-theme-web/content/components`.
3. Run `pnpm build:packages`. The registry tests need the built packages.
4. Run `pnpm --filter @ui-theme/registry test`.

Do not change `packages/ui-theme-registry/releases`. It holds frozen releases.

## Running the registry locally

Use a local registry to try a control change in a real app before you open a
pull request.

1. Start the registry:

   ```sh
   pnpm registry:dev
   ```

   It serves `http://127.0.0.1:4000/r` and rebuilds when you change a template.

2. Keep it running. Open a second terminal, and install a control in your app
   with the CLI or with shadcn.

### Install from the local registry with the CLI

`pnpm uitheme` runs the CLI from this repository. `npx @ui-theme/cli` runs the
published version, so it does not include your changes.

1. Build the packages. Do this again after you change the CLI:

   ```sh
   pnpm build:packages
   ```

2. In the repository root, set up your app. Use `--cwd` for the path to your
   app, because pnpm runs the script from the repository root:

   ```sh
   pnpm uitheme init --cwd <path-to-your-app> --registry http://127.0.0.1:4000/r
   ```

3. Add a control:

   ```sh
   pnpm uitheme add theme-toggle --cwd <path-to-your-app> --registry http://127.0.0.1:4000/r
   ```

### Install from the local registry with shadcn

1. In your app's `components.json`, add the local registry:

   ```json
   {
     "registries": {
       "@uitheme": "http://127.0.0.1:4000/r/{style}/{name}.json"
     }
   }
   ```

2. Add a control:

   ```sh
   npx shadcn@latest add @uitheme/theme-toggle
   ```

### Test the registry

| Command                                 | What it checks                                         |
| --------------------------------------- | ------------------------------------------------------ |
| `pnpm --filter @ui-theme/registry test` | The registry build                                     |
| `pnpm test:registry:shadcn`             | A shadcn dry-run install of each control in each style |
| `pnpm test:registry:minimum`            | The oldest supported version of each icon package      |

The shadcn and minimum version checks need network access.

## Documentation

The documentation is MDX in `apps/ui-theme-web/content`. Follow the
[writing guide](./WRITING.md).

## Before you open a pull request

- Run `pnpm lint:check` and `pnpm format:check`.
- For a change to a published package, such as `@ui-theme/react`,
  `@ui-theme/cli`, or `@ui-theme/react-native`, add a changeset with
  `pnpm changeset`. All public `@ui-theme` packages release together with one
  version.
  `uitheme-web` and `uitheme-cli` do not change.

## Commit convention

Use [Conventional Commits](https://www.conventionalcommits.org):
`type(scope): description`, in lowercase and the imperative mood. The types are
`feat`, `fix`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`, and `chore`.

For example: `fix(registry): keep focus on the theme toggle after a change`.
