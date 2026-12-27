import Observation

@MainActor
@Observable
final class SessionModel {
    private(set) var state: SessionState = .checking

    private let credentialStore: any CredentialStore
    private let deviceStore: any DeviceStore
    private var isRestoring = false

    init(
        credentialStore: any CredentialStore,
        deviceStore: any DeviceStore
    ) {
        self.credentialStore = credentialStore
        self.deviceStore = deviceStore
    }

    func restore() async {
        guard !isRestoring else { return }
        isRestoring = true
        defer { isRestoring = false }

        state = .checking

        do {
            guard let accessToken = try credentialStore.load() else {
                state = .unregistered
                return
            }

            do {
                let device = try await deviceStore.get(accessToken: accessToken)
                state = .registered(device)
            } catch DeviceStoreError.unauthorized {
                // 認証が拒否された場合に限り、保存済みのトークンを破棄する。
                try credentialStore.delete()
                state = .unregistered
            }
        } catch {
            // 通信障害やKeychainの一時的なエラーでは登録情報を保持する。
            state = .unavailable
        }
    }

    func establish(credentials: DeviceCredentials) async throws {
        try credentialStore.save(accessToken: credentials.accessToken)
        await restore()
    }
}
