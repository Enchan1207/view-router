import Foundation
import SwiftUI

@main
struct ClientApp: App {
    private let registrationStore: any RegistrationStore
    @State private var session: SessionModel

    init() {
        let baseURL = URL(string: "https://api.view-router.enchan.me")!
        let api = APIClient(baseURL: baseURL)
        let credentialStore = KeychainCredentialStore(service: baseURL.absoluteString)
        let deviceStore = APIDeviceStore(api: api)

        registrationStore = APIRegistrationStore(api: api)
        _session = State(initialValue: SessionModel(
            credentialStore: credentialStore,
            deviceStore: deviceStore
        ))
    }

    var body: some Scene {
        WindowGroup {
            RootView(registrationStore: registrationStore)
                .environment(session)
        }
    }
}
