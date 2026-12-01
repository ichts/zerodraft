/**
 * [INPUT]: 依赖 AppKit、App/AppState、App/RootWindowController、App/MainMenuBuilder、Update/UpdateController
 * [OUTPUT]: 纯 AppKit 入口、AppDelegate 菜单动作与验证；main() 在任何窗口绘制前先调用 TextSmoothing.matchWeb()（关闭 CoreText 字体平滑，D-098）
 * [POS]: 建立 NSApplication、菜单与主窗口；生产应用注入 Waffo-backed client 并启动缓存许可校验；无试用余额且未激活时禁用写作/Home/Settings 菜单，新篇命令同步清理房间、路由复制与设置；真实 .app 内启动 Sparkle 更新器，Session 房间显示时禁用 Check for Updates…；applicationShouldTerminate 与 Begin/Home 菜单在有未保留草稿时先走房间的两步退出确认（D-118）
 * [PROTOCOL]: 变更时更新此头部，然后检查 FirstLine/AGENTS.md
 *
 * 重写决策：删去 SwiftUI `@main struct FirstLineApp: App`。纯 AppKit 启动由
 * `@main enum FirstLineMain` 提供：main() 在主线程构造 NSApplication、AppDelegate 与
 * AppState，applicationDidFinishLaunching 里构建主菜单、显示主窗口并激活 app。
 * 完整 AppKit 应用由 RootWindowController 托管常驻 RootContainerViewController；Home、Writing、
 * Session 在单一房间承载 rest/typing/warn/wipe/kept；Settings 与 Upgrade 是容器内切换的原生 AppKit surface。
 */

import AppKit

@main
enum FirstLineMain {
    @MainActor
    static func main() {
        TextSmoothing.matchWeb()
        let app = NSApplication.shared
        let delegate = FirstLineAppDelegate()
        app.delegate = delegate
        app.run()
    }
}

@MainActor
final class FirstLineAppDelegate: NSObject, NSApplicationDelegate {
    let appState: AppState
    private var rootWindowController: RootWindowController?
    private var updateController: UpdateController?

    init(appState: AppState = AppState(), windowController: RootWindowController? = nil) {
        self.appState = appState
        self.rootWindowController = windowController
        super.init()
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)

        // The updater only exists inside a real .app; bare executables have no update configuration.
        let update = UpdateController.make(appState: appState)
        updateController = update

        let menu = MainMenuBuilder.buildMenu(appState: appState, validationOwner: self,
                                             showsUpdateCheck: update != nil)
        NSApp.mainMenu = menu

        let controller = RootWindowController(appState: appState, updateSettings: update)
        rootWindowController = controller
        controller.showWindow(nil)

        NSApp.activate(ignoringOtherApps: true)
        Task { await appState.validateLicenseIfNeeded() }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }

    /// Quit (Cmd+Q, the Dock, a quit from another app) is the same loss as closing the window: an unkept draft
    /// asks first, in the room. The app comes forward so the question is seen.
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        if rootWindowController?.mayAbandonDraft() ?? true { return .terminateNow }
        rootWindowController?.window?.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        return .terminateCancel
    }

    // MARK: - Menu actions (target-action bridge to AppState)

    @objc func newPiece(_ sender: Any?) {
        guard rootWindowController?.mayAbandonDraft() ?? true else { return }
        appState.newPiece()
        rootWindowController?.refreshRoom()
    }
    @objc func copyKept(_ sender: Any?) { rootWindowController?.copyKeptText() }
    @objc func closeWindow(_ sender: Any?) { rootWindowController?.closeWindow() }
    @objc func openWriting(_ sender: Any?) {
        appState.openWritingMode()
        rootWindowController?.refreshRoom()
    }
    @objc func goHome(_ sender: Any?) {
        guard rootWindowController?.mayAbandonDraft() ?? true else { return }
        appState.goHome()
    }
    @objc func openSettings(_ sender: Any?) { appState.openSettings() }
    @objc func terminateApp(_ sender: Any?) { NSApp.terminate(nil) }
    @objc func checkForUpdates(_ sender: Any?) { updateController?.checkForUpdates() }
    @objc func sendFeedback(_ sender: Any?) { appState.openFeedback() }
    @objc func orderFrontStandardAboutPanel(_ sender: Any?) {
        NSApp.orderFrontStandardAboutPanel(nil)
    }
}

// MARK: - Menu item validation

extension FirstLineAppDelegate: NSMenuItemValidation {
    func validateMenuItem(_ menuItem: NSMenuItem) -> Bool {
        switch menuItem.action {
        case #selector(copyKept):
            return appState.sessionEngine.phase == .success && appState.selectedSurface == .session
        case #selector(openSettings), #selector(newPiece):
            return appState.canUseApp
        case #selector(checkForUpdates):
            // Available even when the trial is used up; never while a writing session is active.
            return UpdatePolicy.mayRunUserInitiatedCheck(hasUpdater: updateController != nil,
                                                         isWritingSessionActive: appState.isWritingSessionActive)
        case #selector(sendFeedback):
            // The browser never takes the screen from a writing session.
            return !appState.isWritingSessionActive
        case #selector(closeWindow):
            return true
        case #selector(openWriting), #selector(goHome):
            // success 阶段锁定导航（复刻原 SwiftUI .disabled 语义）。
            return appState.canUseApp && appState.sessionEngine.phase != .success
        default:
            return true
        }
    }
}
