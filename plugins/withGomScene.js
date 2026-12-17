const { withAppDelegate } = require("expo/config-plugins");

// Expo SDK 54 starts React in a standalone window. Bind it to the iOS scene instead.
module.exports = (config) => withAppDelegate(config, (mod) => {
  const source = mod.modResults.contents;
  if (source.includes("@objc(GomSceneDelegate)")) return mod;
  const startup = /#if os\(iOS\)[^\n]*\n\s*window = UIWindow\(frame: UIScreen.main.bounds\)\s*factory\.startReactNative\([^#]*?#endif/;
  if (!startup.test(source) || !source.includes("  var window: UIWindow?")) {
    throw new Error("Review the Expo AppDelegate template before applying withGomScene");
  }
  mod.modResults.contents = source
    .replace(startup, "    startupOptions = launchOptions\n")
    .replace("  var window: UIWindow?", "  var startupOptions: [UIApplication.LaunchOptionsKey: Any]?\n  var window: UIWindow?")
    + `
@objc(GomSceneDelegate)
final class GomSceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    for context in contexts {
      if GomLiveBridge.capture(context.url) { continue }
      if let app = UIApplication.shared.delegate as? AppDelegate {
        _ = app.application(UIApplication.shared, open: context.url, options: [:])
      }
    }
  }

  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
    guard let scene = scene as? UIWindowScene, let app = UIApplication.shared.delegate as? AppDelegate else { return }
    _ = GomLiveBridge.capture(connectionOptions.urlContexts.first?.url)
    let win = UIWindow(windowScene: scene)
    window = win
    app.window = win
    app.reactNativeFactory?.startReactNative(withModuleName: "main", in: win, launchOptions: app.startupOptions)
    win.makeKeyAndVisible()
  }
}
`;
  return mod;
});
