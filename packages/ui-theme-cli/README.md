# @ui-theme/cli

Add animated theme controls to your app.

## Preview first

Use the `--dry-run` flag on any command to see the plan without writing files.

```bash
npx @ui-theme/cli init --dry-run
```

## info

Use the `info` command to see what the CLI detects in your app.

```bash
npx @ui-theme/cli info
```

## init

Use the `init` command to set up UI-Theme in your app.

The `init` command installs `@ui-theme/core` and the package for your framework,
adds the theme provider, and adds the theme CSS. In an app on `uitheme-web`, run
`npx @ui-theme/cli migrate packages` first.

```bash
npx @ui-theme/cli init
```

## add

Use the `add` command to add controls to your app.

```bash
npx @ui-theme/cli add [control]
```

### Example

```bash
npx @ui-theme/cli add theme-toggle
```

You can also add several controls at once.

```bash
npx @ui-theme/cli add theme-toggle color-theme-selector
```

If you've changed a file, the CLI asks before replacing it. Use `--overwrite` to
replace it without asking.

## list

Use the `list` command to see the available controls.

```bash
npx @ui-theme/cli list
```

## diff

Use the `diff` command to compare a control in your app with the registry
version.

```bash
npx @ui-theme/cli diff theme-toggle
```

## migrate

Use the `migrate` command to move an app from UI-Theme 1 to the `@ui-theme`
packages.

The `migrate` command previews the changes. Add `--yes` to apply them.

```bash
npx @ui-theme/cli migrate
```

Use `migrate packages` to move an app from `uitheme-web` or `uitheme-rn` to the
`@ui-theme` packages. The command changes imports and dependencies. Run your
package manager after you apply the changes.

```bash
npx @ui-theme/cli migrate packages
npx @ui-theme/cli migrate packages --yes
```

## Documentation

Visit https://www.ui-theme.dev/docs/cli to view the documentation.

## License

MIT
