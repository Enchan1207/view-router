import Observation

@MainActor
@Observable
final class SessionModel {
    private(set) var state: SessionState = .checking

    private let getDevice: @MainActor (String) async throws -> Device
    private let loadAccessToken: @MainActor () throws -> String?
    private let saveAccessToken: @MainActor (String) throws -> Void
    private let deleteAccessToken: @MainActor () throws -> Void
    private var isRestoring = false

    init(
        getDevice: @escaping @MainActor (String) async throws -> Device,
        loadAccessToken: @escaping @MainActor () throws -> String?,
        saveAccessToken: @escaping @MainActor (String) throws -> Void,
        deleteAccessToken: @escaping @MainActor () throws -> Void
    ) {
        self.getDevice = getDevice
        self.loadAccessToken = loadAccessToken
        self.saveAccessToken = saveAccessToken
        self.deleteAccessToken = deleteAccessToken
    }

    func restore() async {
        guard !isRestoring else { return }
        isRestoring = true
        defer { isRestoring = false }

        state = .checking

        do {
            guard let accessToken = try loadAccessToken() else {
                state = .unregistered
                return
            }

            do {
                let device = try await getDevice(accessToken)
                state = .registered(device)
            } catch APIError.httpStatus(401) {
                // 認証が拒否された場合に限り、保存済みのトークンを破棄する。
                try deleteAccessToken()
                state = .unregistered
            }
        } catch {
            // 通信障害やKeychainの一時的なエラーでは登録情報を保持する。
            state = .unavailable
        }
    }

    func establish(credentials: DeviceCredentials) async throws {
        try saveAccessToken(credentials.accessToken)
        await restore()
    }
}
