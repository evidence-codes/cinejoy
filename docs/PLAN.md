# CineJoy: implementation plan

Personal iOS app. Expo SDK 58 (React Native 0.88), development build, prebuild workflow. `ios/` is generated and not edited by hand.

## Decisions

- **SDK 58, not 59.** SDK 59 was 17 days old when the project began. Dependencies are exact versions published on or before 2026-12-12, installed with `--ignore-scripts`.
- **Tabs stay mounted**, so the browser keeps its page when you switch tabs. Hidden tabs must not use `display: none` around the WebView, because the new architecture destroys the native view.
- **Files are stored by relative path.** iOS changes the app container path on update, so absolute paths in SQLite would lose downloads.
- **One WebView.** Popups never create another. The rules for popups, redirects and link types are pure functions in `features/browser/navigation.ts`, covered by tests.
- **Filtering.** `native/ios/content-filter` compiles WebKit rules and attaches them just before a navigation is allowed, so the first page is filtered too. Compiled lists are cached by a hash of their content. Lists live in `features/adblock/lists/`, with network and cosmetic rules kept apart. To update the hosts, replace `hosts.json` and its `version`.
- **Site name.** Shown only away from the home site, so another site cannot pass as CineJoy.
- **Test site.** Development builds accept `EXPO_PUBLIC_HOME_URL` to browse a local page instead of the live site. Release builds ignore it.
- **Sample data** lives in `dev/`, sits behind `__DEV__`, and is off by default.

## To be done later

- Media detection in Browse, with a native download action.

## Phases

1. **Shell (done).** Project, native build, design system, four tabs, persisted settings, empty states.
2. **Browser (done).** `react-native-webview`, one bottom toolbar and no address bar, back/forward/reload, progress, pull to refresh, fullscreen video, offline and crash recovery, popup and scheme policy.
3. **Filtering (done).** Swift module compiling `WKContentRuleList`; versioned local lists; strict, balanced, permissive and off; allowlist; separate cosmetic rules; compatibility checks on the live site.
4. **Downloads.** Swift module over background `URLSession` and `AVAssetDownloadURLSession`; add by URL; Files import; URL, type and size validation; pause, resume, retry; SQLite records; verification before "Completed".
5. **Player and library.** AVPlayer, custom overlay, speed, subtitles, audio tracks, sleep timer, lock-screen controls, saved position, history.
6. **Hardening.** Clear-data actions, background behaviour, performance, device signing.

Each phase ends with type check, tests, a native build and a simulator check.
