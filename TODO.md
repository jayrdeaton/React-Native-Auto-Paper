# TODO

## React Native 0.88 strict types

**Fixed 2026-12-27, not released yet.** The source type-checks under both the strict and the legacy types. Release it, then delete this section. What it was:

Deferred 2026-10-16 to ship Expo SDK 58 apps the same day: `@infinitetoken/tsconfig` 0.6 and `@infinitetoken/jest-config` 0.5 resolve React Native 0.88's legacy (pre-strict) types, and React Native removes those after 0.88. Under the strict types this package's own source still fails `tsc` here (checked by type-checking with `customConditions: ["react-native"]` only):

- `src/components/Dialog.tsx:111` and `:119` (TS2322): the Animated `opacity` style objects and the style array don't fit the strict `ViewStyle` unions.
- `src/components/TextInput.tsx:9` (TS2322): the forwarded ref is typed `TextInputType`; strict types want `TextInputInstance`.

Fix these and release before the fleet moves past SDK 58 (see TSConfig's TODO.md for the whole plan).

## Code review of the apps (2026-12-24)

From the 2026-12-24 review of the eleven released apps: this is the share of it that lands in this package. Each app's TODO.md has its own half under "Code review (2026-12-24)". Found by reading the apps' code and checked against this repo's `src` the same day. Nothing was run on a device.

- **Navigation theme.** SlingScan has no navigation theme derived from the Paper theme, and nothing here provides one. A `useNavigationTheme` was the review's proposal.
- **Readable color for a background.** `getContrastRatio` and `getLuminance` are exported (`src/index.ts:48`), but nothing picks the readable color for a given background, so the apps write the math again: AlphaTastic (`src/utils/readableColor.ts`, with its own `luminance` and `contrastRatio`), HexFleet (`src/components/ships/liveries.ts`), Lumber (`src/utils/appColor.ts`) and Swirlio (`src/constants/navigationBar.ts`, `src/constants/fabTheme.ts`). Found by name, not compared line by line.
- **Status bar in Crumby and SlingScan.** Both still rely on the `StatusBar` that `ThemeProvider` mounts (`src/ThemeProvider.tsx`) and set no `statusBarStyle` per screen, though their generated Info.plist has `UIViewControllerBasedStatusBarAppearance` true. It needs a look on a device before anything changes here.
