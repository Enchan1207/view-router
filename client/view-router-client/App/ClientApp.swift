import Foundation
import SwiftUI

@main
struct ClientApp: App {
    private let api: APIClient
    @State private var session: SessionModel

    init() {
        let baseURL = URL(string: "https://api.view-router.enchan.me")!
        let api = APIClient(baseURL: baseURL)
        let credentialStore = CredentialStore(service: baseURL.absoluteString)

        self.api = api
        _session = State(initialValue: SessionModel(
            getDevice: api.getDevice,
            loadAccessToken: credentialStore.load,
            saveAccessToken: credentialStore.save,
            deleteAccessToken: credentialStore.delete
        ))
    }

    var body: some Scene {
        WindowGroup {
            RootView(api: api)
                .environment(session)
        }
    }
}
