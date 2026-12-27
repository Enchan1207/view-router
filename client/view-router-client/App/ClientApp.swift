import Foundation
import SwiftUI

@main
struct ClientApp: App {
    private let api: APIClient
    @State private var session: DeviceSession

    init() {
        let baseURL = URL(string: "https://api.view-router.enchan.me")!
        let api = APIClient(baseURL: baseURL)
        let credentialStore = CredentialStore(service: baseURL.absoluteString)

        self.api = api
        _session = State(initialValue: DeviceSession(
            api: api,
            credentialStore: credentialStore
        ))
    }

    var body: some Scene {
        WindowGroup {
            RootView(api: api)
                .environment(session)
        }
    }
}
