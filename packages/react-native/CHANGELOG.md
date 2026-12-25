# uitheme-rn

## 2.5.0

### Minor Changes

- 6c5d731: The React Native package is now `@ui-theme/react-native` and releases with the
  same version as the other `@ui-theme` packages. Install `@ui-theme/react-native`
  and replace `uitheme-rn` in your imports. The entry points, exports, and saved
  choices do not change. `uitheme-rn` 1.0.4 stays on npm.

## 1.0.4

### Patch Changes

- c56cc32: Link each package to its documentation and issue tracker on npm. Update the package descriptions and search keywords. Remove the Angular and Svelte keywords until UI-Theme supports those frameworks.

## 1.0.3

### Patch Changes

- 4cffbe9: Remove the `zod` runtime dependency. The package now has no runtime dependencies, and a consumer bundle of the main entry drops from about 460 kB to about 6 kB minified. The `nativewind` peer range is now `>=5.0.0-rc.0 <6`, so a stable NativeWind 5 release does not cause a peer conflict.

## 1.0.2

### Patch Changes

- 1555020: The package metadata no longer sets an unused `alpha` publish tag.

## 1.0.2-next.0

### Patch Changes

- 1555020: The package metadata no longer sets an unused `alpha` publish tag.

## 1.0.1

### Patch Changes

- 454ab1a: Update Zod and support Expo 58, React Native 0.88, Skia 2.14, Reanimated 4.7, and Worklets 0.13 versions. Keep the NativeWind 5 release candidate and Tailwind 4 integration.

## 1.0.0

### Major Changes

- e2affed: Add the React Native theme package with independent appearance and color palette
  state, persistence, native Expo controls, and optional Reanimated color animation.

  Add nine Skia screen effects for appearance and palette changes, with Reduce
  Motion support, capture fallback, and cleanup after interruptions.

  Add optional NativeWind 5 and Uniwind adapters for Tailwind v4 CSS themes. Include
  separate Expo examples that use the web example's 32 color tokens across six
  light/dark palettes, plus independent native and TypeScript palette support.

### Patch Changes

- 9440106: Restrict animation peers to the verified Reanimated 4.5, Worklets 0.10, and Skia
  2.11 families. Pin NativeWind support to the tested v5 RC0. Prevent ordinary npm
  installs from selecting incompatible animation engines. Correct the custom
  palette transition example.

  Require Skia 2.11.1 to restore overflow clipping in Android snapshots. The Expo
  examples use custom native builds for this upstream fix.
