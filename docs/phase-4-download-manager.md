# Phase 4 — Download Manager

## Included

- Browser-side source discovery from HTML video/source nodes and Resource Timing entries.
- Native download-source picker.
- Direct HTTPS media downloads with background URLSession, byte progress, and persistent Documents storage.
- HLS offline asset downloads using AVAssetDownloadURLSession and AVFoundation's .movpkg representation.
- SQLite records and migration for local URI, source kind, status, progress, file size, and playback position.
- Pause, resume, cancel, retry, and delete actions.
- Offline playback in AVPlayerViewController.
- Periodic native playback position updates into the local Library, with playback resuming at the saved position.

## Build the iOS app

This project uses a local Expo native module. A fresh native build is required after adding it.

1. Install Node dependencies with npm ci.
2. Run npm run typecheck and npm test -- --runInBand.
3. Generate the iOS project with npx expo prebuild --platform ios.
4. Install CocoaPods dependencies from the generated ios directory with pod install.
5. Open ios/CineJoy.xcworkspace in Xcode and select your Apple Developer Team and iPhone.
6. Build and run on a physical device. Or use the project's configured EAS development profile if you have one.

Do not use Expo Go; the native CineJoyDownloadManager module is not present there.

## Device testing checklist

- Browse to a page with a direct HTTPS MP4 and verify source detection.
- Start a download and verify byte progress updates.
- Background the app briefly and confirm URLSession continues.
- Pause, resume, and cancel a direct download.
- Complete a download and confirm it appears in Downloads.
- Force-close and relaunch to verify SQLite metadata and task reconciliation.
- Play a saved file with airplane mode enabled.
- Confirm playback position updates in Library.
- Test a publicly accessible, non-DRM HLS manifest that AVFoundation supports.
- Confirm unsupported or protected streams produce a useful failure instead of a broken saved file.
- Delete direct files and HLS .movpkg packages and verify device storage is reclaimed.
- Test low storage, failed HTTP responses, and network interruption.

## Source detection scope

The app lists only URLs exposed in HTML video/source elements or the page's Resource Timing API. This may not reveal media inside cross-origin iframes or opaque third-party players. It does not scrape private player internals, replay hidden authorization credentials, decrypt media, or bypass DRM/access restrictions.

Direct file downloads use a new native URLSession request. A source that requires site cookies, special authorization headers, or a signed URL that has expired may fail. HLS downloads are delegated to AVFoundation; encrypted/DRM streams and unsupported manifests are not guaranteed to work offline.

## Background transfer notes

The implementation uses iOS background URLSession identifiers and restores task IDs from taskDescription when the module queries active transfers. Background completion and relaunch behavior must be validated on-device with the app's Expo AppDelegate configuration. If iOS does not wake the app for completed transfers, add explicit AppDelegate handling for application(_:handleEventsForBackgroundURLSession:completionHandler:) and retain the system completion handler until URLSession finishes delivering events.
