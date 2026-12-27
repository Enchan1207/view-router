import Observation

enum SessionState {
    case checking
    case unregistered
    case registered(Device)
    case unavailable
}

@MainActor
@Observable
final class DeviceSession {
    private(set) var state: SessionState = .checking

    private let api: APIClient
    private let credentialStore: CredentialStore
    private var isRestoring = false

    init(api: APIClient, credentialStore: CredentialStore) {
        self.api = api
        self.credentialStore = credentialStore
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
                let device = try await api.getDevice(accessToken: accessToken)
                state = .registered(device)
            } catch APIError.httpStatus(401) {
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
