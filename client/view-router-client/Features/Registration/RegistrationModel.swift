import Foundation
import Observation

@MainActor
@Observable
final class RegistrationModel {
    private(set) var state: RegistrationState = .idle
    private(set) var pollingUnavailable = false

    private let registrationStore: any RegistrationStore
    private let establishSession: @MainActor (DeviceCredentials) async throws -> Void

    init(
        registrationStore: any RegistrationStore,
        establishSession: @escaping @MainActor (DeviceCredentials) async throws -> Void
    ) {
        self.registrationStore = registrationStore
        self.establishSession = establishSession
    }

    var pollingToken: String? {
        guard case .waiting(let registration) = state else { return nil }
        return registration.token
    }

    func start() async {
        switch state {
        case .idle, .invalid, .startFailed:
            break
        default:
            return
        }

        pollingUnavailable = false
        state = .starting
        do {
            state = .waiting(try await registrationStore.start())
        } catch {
            state = .startFailed
        }
    }

    func cancel() {
        switch state {
        case .waiting, .completionFailed:
            pollingUnavailable = false
            state = .idle
        default:
            break
        }
    }

    func retryCompletion() {
        guard case .completionFailed(let registration) = state else { return }
        // 完了リクエストの再送前に、登録がまだ有効か照会し直す。
        state = .waiting(registration)
    }

    func retryStorage() async {
        guard case .storageFailed(let credentials) = state else { return }
        state = .completing
        await establish(credentials)
    }

    func poll() async {
        guard case .waiting(let registration) = state else { return }

        while !Task.isCancelled, pollingToken == registration.token {
            do {
                let status = try await registrationStore.get(token: registration.token)
                try Task.checkCancellation()
                guard pollingToken == registration.token else { return }
                pollingUnavailable = false

                if status == .approved {
                    state = .completing
                    // 承認後の完了処理は画面のポーリングタスクから切り離す。
                    // バックグラウンドへの遷移などで完了リクエストを中断しない。
                    Task {
                        await complete(registration)
                    }
                    return
                }
            } catch RegistrationStoreError.invalidRegistration {
                guard !Task.isCancelled, pollingToken == registration.token else { return }
                pollingUnavailable = false
                state = .invalid
                return
            } catch {
                guard !Task.isCancelled, pollingToken == registration.token else { return }
                pollingUnavailable = true
            }

            do {
                try await Task.sleep(for: .seconds(3))
            } catch {
                return
            }
        }
    }

    private func complete(_ registration: PendingRegistration) async {
        do {
            let credentials = try await registrationStore.complete(token: registration.token)
            await establish(credentials)
        } catch RegistrationStoreError.invalidRegistration {
            state = .invalid
        } catch {
            state = .completionFailed(registration)
        }
    }

    private func establish(_ credentials: DeviceCredentials) async {
        do {
            try await establishSession(credentials)
        } catch {
            // 完了APIを再実行せず、受領済みトークンの保存だけを再試行できるようにする。
            state = .storageFailed(credentials)
        }
    }
}
