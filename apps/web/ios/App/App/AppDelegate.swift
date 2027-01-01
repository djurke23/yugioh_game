import UIKit
import WebKit
import CoreHaptics
import Capacitor

@main
class AppDelegate: UIResponder, UIApplicationDelegate {

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        return true
    }

    func application(_ application: UIApplication, configurationForConnecting connectingSceneSession: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration", sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        config.storyboard = UIStoryboard(name: "Main", bundle: nil)
        return config
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        if window == nil {
            let win = UIWindow(windowScene: windowScene)
            win.rootViewController = YgoGameViewController()
            win.backgroundColor = UIColor(red: 2/255, green: 6/255, blue: 23/255, alpha: 1)
            win.makeKeyAndVisible()
            self.window = win
        }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        if let url = URLContexts.first?.url {
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
        }
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
    }
}

/// Custom Native iOS Game ViewController:
/// - Locks WKWebView against rubber-band bounce, link previews & Safari gestures
/// - Runs Apple CoreHaptics (CHHapticEngine) custom game patterns (card_snap, summon_slam, attack_impact, lp_drain, chain_pulse, victory_fanfare)
/// - Configures light status bar & auto-dimmed home indicator like AAA iOS games
class YgoGameViewController: CAPBridgeViewController, WKScriptMessageHandler {

    private var hapticEngine: CHHapticEngine?

    override var preferredStatusBarStyle: UIStatusBarStyle {
        return .lightContent
    }

    override var prefersHomeIndicatorAutoHidden: Bool {
        return true
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 2/255, green: 6/255, blue: 23/255, alpha: 1)
        configureNativeGameWebView()
        prepareCoreHaptics()
    }

    private func configureNativeGameWebView() {
        guard let wv = self.webView else { return }
        wv.isOpaque = false
        wv.backgroundColor = UIColor(red: 2/255, green: 6/255, blue: 23/255, alpha: 1)
        wv.scrollView.backgroundColor = UIColor(red: 2/255, green: 6/255, blue: 23/255, alpha: 1)
        wv.scrollView.bounces = false
        wv.scrollView.alwaysBounceVertical = false
        wv.scrollView.alwaysBounceHorizontal = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.allowsBackForwardNavigationGestures = false
        wv.allowsLinkPreview = false
        wv.configuration.userContentController.add(self, name: "ygoHaptics")
    }

    private func prepareCoreHaptics() {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }
        do {
            let engine = try CHHapticEngine()
            engine.isAutoShutdownEnabled = true
            engine.resetHandler = { [weak self] in
                try? self?.hapticEngine?.start()
            }
            try engine.start()
            self.hapticEngine = engine
        } catch {
            // Fallback to UIImpactFeedbackGenerator automatically
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "ygoHaptics", let pattern = message.body as? String else { return }
        playGameHaptic(pattern: pattern)
    }

    private func playGameHaptic(pattern: String) {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else {
            fallbackUIKitHaptic(pattern: pattern)
            return
        }
        if hapticEngine == nil {
            prepareCoreHaptics()
        }
        guard let engine = hapticEngine else {
            fallbackUIKitHaptic(pattern: pattern)
            return
        }

        var events: [CHHapticEvent] = []
        switch pattern {
        case "card_snap":
            events = [
                CHHapticEvent(
                    eventType: .hapticTransient,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.55),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.88)
                    ],
                    relativeTime: 0
                )
            ]
        case "summon_slam":
            events = [
                CHHapticEvent(
                    eventType: .hapticTransient,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.95),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.45)
                    ],
                    relativeTime: 0
                ),
                CHHapticEvent(
                    eventType: .hapticContinuous,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.65),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.25)
                    ],
                    relativeTime: 0.03,
                    duration: 0.14
                )
            ]
        case "attack_impact":
            events = [
                CHHapticEvent(
                    eventType: .hapticTransient,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 1.0),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.95)
                    ],
                    relativeTime: 0
                ),
                CHHapticEvent(
                    eventType: .hapticContinuous,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.85),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.35)
                    ],
                    relativeTime: 0.04,
                    duration: 0.20
                )
            ]
        case "lp_drain":
            events = [
                CHHapticEvent(
                    eventType: .hapticTransient,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.32),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.72)
                    ],
                    relativeTime: 0
                )
            ]
        case "chain_pulse":
            events = [
                CHHapticEvent(
                    eventType: .hapticTransient,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.75),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.9)
                    ],
                    relativeTime: 0
                ),
                CHHapticEvent(
                    eventType: .hapticTransient,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.9),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 1.0)
                    ],
                    relativeTime: 0.09
                )
            ]
        case "victory_fanfare":
            events = [
                CHHapticEvent(
                    eventType: .hapticTransient,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.6),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.6)
                    ],
                    relativeTime: 0
                ),
                CHHapticEvent(
                    eventType: .hapticTransient,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.8),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.75)
                    ],
                    relativeTime: 0.12
                ),
                CHHapticEvent(
                    eventType: .hapticContinuous,
                    parameters: [
                        CHHapticEventParameter(parameterID: .hapticIntensity, value: 1.0),
                        CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.55)
                    ],
                    relativeTime: 0.24,
                    duration: 0.25
                )
            ]
        default:
            fallbackUIKitHaptic(pattern: pattern)
            return
        }

        do {
            try engine.start()
            let hapticPattern = try CHHapticPattern(events: events, parameters: [])
            let player = try engine.makePlayer(with: hapticPattern)
            try player.start(atTime: CHHapticTimeImmediate)
        } catch {
            fallbackUIKitHaptic(pattern: pattern)
        }
    }

    private func fallbackUIKitHaptic(pattern: String) {
        let style: UIImpactFeedbackGenerator.FeedbackStyle =
            (pattern == "attack_impact" || pattern == "summon_slam") ? .heavy : .medium
        let gen = UIImpactFeedbackGenerator(style: style)
        gen.prepare()
        gen.impactOccurred()
    }
}
