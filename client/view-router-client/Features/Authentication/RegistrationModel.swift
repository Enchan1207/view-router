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
    case .waiting, .failed:
      pollingUnavailable = false
      state = .idle
    default:
      break
    }
  }

  func retry() async {
    guard case .failed(let recovery) = state else { return }
    state = .completing

    switch recovery {
    case .completeRegistration(let registration):
      await complete(registration)
    case .saveCredentials(let credentials):
      await establish(credentials)
    }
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
      state = .failed(.completeRegistration(registration))
    }
  }

  private func establish(_ credentials: DeviceCredentials) async {
    do {
      try await establishSession(credentials)
    } catch {
      // 完了APIを再実行せず、受領済みトークンの保存だけを再試行できるようにする。
      state = .failed(.saveCredentials(credentials))
    }
  }
}
