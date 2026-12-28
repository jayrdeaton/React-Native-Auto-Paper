# TODO

## Code review of the apps (2026-12-24)

From the 2026-12-24 review of the eleven released apps: this is the share of it that lands in this package. Each app's TODO.md has its own half under "Code review (2026-12-24)". Found by reading the apps' code and checked against this repo's `src` the same day. Nothing was run on a device.

- **Navigation theme.** SlingScan has no navigation theme derived from the Paper theme, and nothing here provides one. A `useNavigationTheme` was the review's proposal.
- **Readable color for a background.** `getContrastRatio` and `getLuminance` are exported (`src/index.ts:48`), but nothing picks the readable color for a given background, so the apps write the math again: AlphaTastic (`src/utils/readableColor.ts`, with its own `luminance` and `contrastRatio`), HexFleet (`src/components/ships/liveries.ts`), Lumber (`src/utils/appColor.ts`) and Swirlio (`src/constants/navigationBar.ts`, `src/constants/fabTheme.ts`). Found by name, not compared line by line.
- **Status bar in Crumby and SlingScan.** Both still rely on the `StatusBar` that `ThemeProvider` mounts (`src/ThemeProvider.tsx`) and set no `statusBarStyle` per screen, though their generated Info.plist has `UIViewControllerBasedStatusBarAppearance` true. It needs a look on a device before anything changes here.
