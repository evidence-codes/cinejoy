import AVFoundation
import AVKit
import ExpoModulesCore
import Foundation
import ObjectiveC

private let mediaFolder = "CineJoyMedia"
private var playbackObserverKey: UInt8 = 0
private var playbackPlayerKey: UInt8 = 0

public class CineJoyDownloadManagerModule: Module, URLSessionDownloadDelegate, AVAssetDownloadDelegate {
  private var directTasks: [String: URLSessionDownloadTask] = [:]
  private var hlsTasks: [String: AVAssetDownloadTask] = [:]
  private lazy var directSession: URLSession = {
    let configuration = URLSessionConfiguration.background(withIdentifier: "pk.cinejoy.companion.downloads")
    configuration.isDiscretionary = false
    configuration.sessionSendsLaunchEvents = true
    configuration.waitsForConnectivity = true
    return URLSession(configuration: configuration, delegate: self, delegateQueue: OperationQueue.main)
  }()
  private lazy var hlsSession: AVAssetDownloadURLSession = {
    let configuration = URLSessionConfiguration.background(withIdentifier: "pk.cinejoy.companion.hls-downloads")
    configuration.isDiscretionary = false
    configuration.sessionSendsLaunchEvents = true
    configuration.waitsForConnectivity = true
    return AVAssetDownloadURLSession(configuration: configuration, assetDownloadDelegate: self, delegateQueue: OperationQueue.main)
  }()

  public func definition() -> ModuleDefinition {
    Name("CineJoyDownloadManager")
    Events("downloadProgress", "downloadCompleted", "downloadFailed", "downloadCancelled", "playbackProgress")

    AsyncFunction("startDirect") { (id: String, source: String, filename: String) throws -> String in
      guard let url = URL(string: source), url.scheme == "https", url.host != nil else {
        throw NSError(domain: "CineJoyDownload", code: 1, userInfo: [NSLocalizedDescriptionKey: "Only HTTPS media sources are supported."])
      }
      await self.restoreTasks()
      guard self.directTasks[id] == nil, self.hlsTasks[id] == nil else {
        throw NSError(domain: "CineJoyDownload", code: 2, userInfo: [NSLocalizedDescriptionKey: "This download is already active."])
      }
      var request = URLRequest(url: url)
      request.timeoutInterval = 60
      let task = self.directSession.downloadTask(with: request)
      task.taskDescription = id + "|" + self.sanitized(filename)
      self.directTasks[id] = task
      task.resume()
      return id
    }

    AsyncFunction("startHLS") { (id: String, source: String, filename: String) throws -> String in
      guard let url = URL(string: source), url.scheme == "https" else {
        throw NSError(domain: "CineJoyDownload", code: 1, userInfo: [NSLocalizedDescriptionKey: "Only HTTPS HLS sources are supported."])
      }
      guard self.directTasks[id] == nil, self.hlsTasks[id] == nil else {
        throw NSError(domain: "CineJoyDownload", code: 2, userInfo: [NSLocalizedDescriptionKey: "This download is already active."])
      }
      let asset = AVURLAsset(url: url)
      guard let task = self.hlsSession.makeAssetDownloadTask(asset: asset, assetTitle: self.sanitized(filename), options: nil) else {
        throw NSError(domain: "CineJoyDownload", code: 3, userInfo: [NSLocalizedDescriptionKey: "AVFoundation could not create an offline asset task."])
      }
      task.taskDescription = id + "|" + self.sanitized(filename)
      self.hlsTasks[id] = task
      task.resume()
      return id
    }

    AsyncFunction("cancel") { (id: String) async in
      await self.restoreTasks()
      self.directTasks[id]?.cancel()
      self.hlsTasks[id]?.cancel()
    }

    AsyncFunction("pause") { (id: String) async in
      await self.restoreTasks()
      self.directTasks[id]?.suspend()
      self.hlsTasks[id]?.suspend()
    }

    AsyncFunction("resume") { (id: String) async in
      await self.restoreTasks()
      self.directTasks[id]?.resume()
      self.hlsTasks[id]?.resume()
    }

    AsyncFunction("activeDownloads") { () async -> [String] in
      await self.restoreTasks()
      return Array(Set(Array(self.directTasks.keys) + Array(self.hlsTasks.keys)))
    }

    AsyncFunction("playOffline") { (id: String, uri: String, positionSeconds: Double) throws in
      guard let url = URL(string: uri), url.isFileURL else {
        throw NSError(domain: "CineJoyDownload", code: 4, userInfo: [NSLocalizedDescriptionKey: "Invalid local media URL."])
      }
      DispatchQueue.main.async {
        guard let presenter = Self.topViewController() else {
          self.sendEvent("downloadFailed", ["id": id, "message": "Could not present the offline player."])
          return
        }
        let controller = AVPlayerViewController()
        let player = AVPlayer(url: url)
        controller.player = player
        controller.allowsPictureInPicturePlayback = true
        let observer = player.addPeriodicTimeObserver(forInterval: CMTime(seconds: 10, preferredTimescale: 600), queue: .main) { time in
          let duration = CMTimeGetSeconds(player.currentItem?.duration ?? .zero)
          self.sendEvent("playbackProgress", [
            "id": id,
            "positionSeconds": max(0, CMTimeGetSeconds(time)),
            "durationSeconds": duration.isFinite && duration > 0 ? duration : NSNull(),
            "lastWatchedAt": Date().timeIntervalSince1970 * 1000
          ])
        }
        controller.presentationController?.delegate = nil
        presenter.present(controller, animated: true) {
          if positionSeconds > 0 {
            player.seek(to: CMTime(seconds: positionSeconds, preferredTimescale: 600), toleranceBefore: .zero, toleranceAfter: .zero) { _ in player.play() }
          } else {
            player.play()
          }
        }
        // Keep the observer associated with the presented player for its lifetime.
        objc_setAssociatedObject(controller, &playbackObserverKey, observer, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
        objc_setAssociatedObject(controller, &playbackPlayerKey, player, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
      }
    }
  }

  private func restoreTasks() async {
    let direct = await directSession.allTasks()
    for task in direct {
      guard let download = task as? URLSessionDownloadTask else { continue }
      let id = taskParts(download).id
      directTasks[id] = download
    }
    let hls = await hlsSession.allTasks()
    for task in hls {
      guard let download = task as? AVAssetDownloadTask else { continue }
      let id = taskParts(download).id
      hlsTasks[id] = download
    }
  }

  private func sanitized(_ name: String) -> String {
    let cleaned = name.replacingOccurrences(of: "[^a-zA-Z0-9._-]+", with: "-", options: .regularExpression)
    return String((cleaned.isEmpty ? "video" : cleaned).prefix(90))
  }

  private func destinationDirectory() throws -> URL {
    let documents = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    let directory = documents.appendingPathComponent(mediaFolder, isDirectory: true)
    try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    return directory
  }

  private func taskParts(_ task: URLSessionTask) -> (id: String, name: String) {
    let parts = (task.taskDescription ?? "").components(separatedBy: "|")
    guard parts.count >= 2, !parts[0].isEmpty else { return ("", "video") }
    return (parts[0], parts.dropFirst().joined(separator: "|"))
  }

  public func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask, didWriteData bytesWritten: Int64, totalBytesWritten: Int64, totalBytesExpectedToWrite: Int64) {
    let id = taskParts(downloadTask).id
    guard !id.isEmpty else { return }
    sendEvent("downloadProgress", [
      "id": id,
      "bytesWritten": totalBytesWritten,
      "bytesTotal": totalBytesExpectedToWrite > 0 ? totalBytesExpectedToWrite : NSNull()
    ])
  }

  public func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask, didFinishDownloadingTo location: URL) {
    let parts = taskParts(downloadTask)
    guard !parts.id.isEmpty else { return }
    if let response = downloadTask.response as? HTTPURLResponse, !(200...299).contains(response.statusCode) {
      sendEvent("downloadFailed", ["id": parts.id, "message": "The server rejected the media request."])
      directTasks[parts.id] = nil
      return
    }
    let mime = downloadTask.response?.mimeType?.lowercased() ?? ""
    let ext = downloadTask.originalRequest?.url?.pathExtension.lowercased() ?? ""
    let knownVideoExtension = ["mp4", "m4v", "mov", "webm"].contains(ext)
    guard mime.hasPrefix("video/") || mime.contains("mpegurl") || mime == "application/octet-stream" || knownVideoExtension else {
      sendEvent("downloadFailed", ["id": parts.id, "message": "The response is not a recognized video file."])
      directTasks[parts.id] = nil
      return
    }
    do {
      let directory = try destinationDirectory()
      let requestedExtension = downloadTask.originalRequest?.url?.pathExtension.lowercased() ?? ""
      let fileExtension = ["mp4", "m4v", "mov", "webm"].contains(requestedExtension) ? requestedExtension : "mp4"
      let destination = directory.appendingPathComponent(parts.name + "-" + String(parts.id.suffix(8))).appendingPathExtension(fileExtension)
      if FileManager.default.fileExists(atPath: destination.path) {
        try FileManager.default.removeItem(at: destination)
      }
      try FileManager.default.moveItem(at: location, to: destination)
      let size = (try? FileManager.default.attributesOfItem(atPath: destination.path)[.size] as? NSNumber)?.int64Value ?? 0
      sendEvent("downloadCompleted", ["id": parts.id, "localUri": destination.absoluteString, "bytesWritten": size, "bytesTotal": size, "sourceKind": "file"])
    } catch {
      sendEvent("downloadFailed", ["id": parts.id, "message": error.localizedDescription])
    }
    directTasks[parts.id] = nil
  }

  public func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
    let id = taskParts(task).id
    guard !id.isEmpty else { return }
    if let error {
      let nsError = error as NSError
      if nsError.code == NSURLErrorCancelled {
        sendEvent("downloadCancelled", ["id": id])
      } else {
        sendEvent("downloadFailed", ["id": id, "message": error.localizedDescription])
      }
    }
    directTasks[id] = nil
  }

  public func urlSession(_ session: AVAssetDownloadURLSession, assetDownloadTask: AVAssetDownloadTask, didLoad timeRange: CMTimeRange, totalTimeRangesLoaded loadedTimeRanges: [NSValue], timeRangeExpectedToLoad: CMTimeRange) {
    let id = taskParts(assetDownloadTask).id
    guard !id.isEmpty else { return }
    let total = CMTimeGetSeconds(timeRangeExpectedToLoad.duration)
    let loaded = loadedTimeRanges.reduce(0.0) { $0 + CMTimeGetSeconds($1.timeRangeValue.duration) }
    let progress = total > 0 ? min(1, max(0, loaded / total)) : 0
    sendEvent("downloadProgress", ["id": id, "progress": progress, "bytesWritten": 0, "bytesTotal": NSNull()])
  }

  public func urlSession(_ session: AVAssetDownloadURLSession, assetDownloadTask: AVAssetDownloadTask, didFinishDownloadingTo location: URL) {
    let parts = taskParts(assetDownloadTask)
    guard !parts.id.isEmpty else { return }
    do {
      let directory = try destinationDirectory()
      let destination = directory.appendingPathComponent(parts.name + "-" + String(parts.id.suffix(8))).appendingPathExtension("movpkg")
      if FileManager.default.fileExists(atPath: destination.path) {
        try FileManager.default.removeItem(at: destination)
      }
      try FileManager.default.moveItem(at: location, to: destination)
      sendEvent("downloadCompleted", ["id": parts.id, "localUri": destination.absoluteString, "bytesWritten": 0, "bytesTotal": NSNull(), "sourceKind": "hls"])
    } catch {
      sendEvent("downloadFailed", ["id": parts.id, "message": error.localizedDescription])
    }
    hlsTasks[parts.id] = nil
  }

  public func urlSession(_ session: AVAssetDownloadURLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
    let id = taskParts(task).id
    if let error {
      let nsError = error as NSError
      if nsError.code == NSURLErrorCancelled {
        sendEvent("downloadCancelled", ["id": id])
      } else {
        sendEvent("downloadFailed", ["id": id, "message": error.localizedDescription])
      }
    }
    hlsTasks[id] = nil
  }

  private static func topViewController() -> UIViewController? {
    let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
    var current = scene?.windows.first(where: { $0.isKeyWindow })?.rootViewController
    while let presented = current?.presentedViewController { current = presented }
    return current
  }
}
