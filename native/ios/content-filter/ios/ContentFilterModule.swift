import ExpoModulesCore
import ObjectiveC
import WebKit

private var attachedRevisionKey: UInt8 = 0

/// Compiles WebKit content rules and attaches them to the app's web view.
/// All state is read and written on the main queue.
public class ContentFilterModule: Module {
  private var loaded: [String: WKContentRuleList] = [:]
  private var active: [WKContentRuleList] = []
  private var revision = 1
  // Web views seen so far. iOS takes the browser out of its window while another
  // screen is showing, and rule changes made there must still reach it.
  private let known = NSHashTable<WKWebView>.weakObjects()

  public func definition() -> ModuleDefinition {
    Name("ContentFilter")

    // Resolves to false when WebKit has no compiled copy under this identifier.
    AsyncFunction("load") { (id: String, promise: Promise) in
      guard let store = WKContentRuleListStore.default() else {
        promise.resolve(false)
        return
      }
      store.lookUpContentRuleList(forIdentifier: id) { list, _ in
        self.loaded[id] = list
        promise.resolve(list != nil)
      }
    }.runOnQueue(.main)

    AsyncFunction("compile") { (id: String, rules: String, promise: Promise) in
      guard let store = WKContentRuleListStore.default() else {
        promise.reject("ERR_FILTER_STORE", "WebKit's rule store is unavailable")
        return
      }
      store.compileContentRuleList(forIdentifier: id, encodedContentRuleList: rules) { list, error in
        guard let list else {
          promise.reject("ERR_FILTER_COMPILE", error?.localizedDescription ?? "The rules did not compile")
          return
        }
        self.loaded[id] = list
        promise.resolve(nil)
      }
    }.runOnQueue(.main)

    // Makes exactly these lists active. An empty array turns filtering off.
    AsyncFunction("activate") { (ids: [String]) in
      self.active = ids.compactMap { self.loaded[$0] }
      self.revision += 1
      self.attach()
    }.runOnQueue(.main)

    // Called while a navigation awaits its decision. The decision is queued on
    // main after this block, so the rules are in place before the page loads.
    Function("attach") {
      DispatchQueue.main.async { self.attach() }
    }

    // Deletes compiled lists left over from earlier settings or versions.
    AsyncFunction("prune") { (keep: [String]) in
      guard let store = WKContentRuleListStore.default() else { return }
      store.getAvailableContentRuleListIdentifiers { ids in
        for id in ids ?? [] where !keep.contains(id) {
          self.loaded[id] = nil
          store.removeContentRuleList(forIdentifier: id) { _ in }
        }
      }
    }.runOnQueue(.main)
  }

  private func attach() {
    let windows = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap(\.windows)
    windows.flatMap(Self.webViews).forEach(known.add)
    for webView in known.allObjects {
      let controller = webView.configuration.userContentController
      let attached = objc_getAssociatedObject(controller, &attachedRevisionKey) as? Int
      if attached == revision { continue }
      controller.removeAllContentRuleLists()
      active.forEach(controller.add)
      objc_setAssociatedObject(controller, &attachedRevisionKey, revision, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
    }
  }

  private static func webViews(in view: UIView) -> [WKWebView] {
    if let webView = view as? WKWebView { return [webView] }
    return view.subviews.flatMap(webViews)
  }
}
