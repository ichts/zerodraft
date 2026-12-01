import AppKit
import Foundation
import Testing
@testable import WriteItDown

/// Board #78: Help > Send Feedback… opens the shared feedback page in the browser, never during a session.
@MainActor
struct FeedbackMenuTests {
    private func makeState(opened: @escaping (URL) -> Void) -> AppState {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        return AppState(settingsStore: SettingsStore(configDirectory: root), licenseClient: MockLicenseClient(),
                        checkoutClient: MockCheckoutClient(), installIDStore: InstallIDStore(configDirectory: root),
                        productID: "prod_mock", openExternalURL: opened)
    }

    private func feedbackItem(_ menu: NSMenu) throws -> NSMenuItem {
        let help = try #require(menu.items.last?.submenu)
        #expect(help.title == "Help")
        return try #require(help.items.first)
    }

    @Test func theHelpMenuOpensTheFeedbackPageWithVersionAndPlatform() throws {
        var opened: [URL] = []
        let state = makeState { opened.append($0) }
        let delegate = FirstLineAppDelegate(appState: state)
        let item = try feedbackItem(MainMenuBuilder.buildMenu(appState: state, validationOwner: delegate))
        #expect(item.title == "Send Feedback…")
        #expect(item.target === delegate)
        state.selectedSurface = .home
        #expect(delegate.validateMenuItem(item))
        _ = (item.target as AnyObject).perform(try #require(item.action), with: item)
        let version = AppState.displayVersion
        #expect(!version.isEmpty)
        #expect(opened.map(\.absoluteString) == ["https://feedback.trefoilstudio.com/?app=writeitdown&v=\(version)&os=mac"])
    }

    @Test func theItemIsDisabledWhileAWritingSessionMayBeLive() throws {
        let state = makeState { _ in }
        let delegate = FirstLineAppDelegate(appState: state)
        let item = try feedbackItem(MainMenuBuilder.buildMenu(appState: state, validationOwner: delegate))
        state.selectedSurface = .session
        #expect(!delegate.validateMenuItem(item))
    }
}
