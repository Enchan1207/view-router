import Foundation
import OSLog
import Observation
import ViewRouterCore

@MainActor
@Observable
final class RegistrationModel {
  private(set) var state: RegistrationState = .idle
  private(set) var pollingUnavailable = false

  private let registrationStore: any RegistrationStore
  private let establishSession: @MainActor (DeviceCredentials) async throws -> Void
  private let logger: Logger

  init(
    registrationStore: any RegistrationStore,
    establishSession: @escaping @MainActor (DeviceCredentials) async throws -> Void,
    logger: Logger
  ) {
    self.registrationStore = registrationStore
    self.establishSession = establishSession
    self.logger = logger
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
      logger.notice("Device registration started")
    } catch {
      state = .startFailed
      logger.notice("Device registration could not be started")
    }
  }

  func cancel() {
    switch state {
    case .waiting, .failed:
      pollingUnavailable = false
      state = .idle
      logger.notice("Device registration cancelled")
    default:
      break
    }
  }

  func retry() async {
    guard case .failed(let recovery) = state else { return }
    state = .completing

    switch recovery {
    case .completeRegistration(let registration):
      logger.notice("Retrying device registration completion")
      await complete(registration)
    case .saveCredentials(let credentials):
      logger.notice("Retrying device credential storage")
      await establish(credentials)
    }
  }

  func poll() async {
    guard case .waiting(let registration) = state else { return }

    while !Task.isCancelled, pollingToken == registration.token {
      // 照会できない間だけ、ローカルの有効期限で登録を打ち切る。
      if pollingUnavailable, registration.expiresAt <= Date.now {
        pollingUnavailable = false
        state = .invalid
        logger.notice("Device registration expired while polling unavailable")
        return
      }

      do {
        let status = try await registrationStore.get(token: registration.token)
        try Task.checkCancellation()
        guard pollingToken == registration.token else { return }
        if pollingUnavailable {
          logger.notice("Registration polling recovered")
        }
        pollingUnavailable = false

        if status == .approved {
          logger.notice("Device registration approved")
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
        logger.notice("Device registration is no longer valid")
        return
      } catch {
        guard !Task.isCancelled, pollingToken == registration.token else { return }
        if !pollingUnavailable {
          logger.notice("Registration polling interrupted; retrying")
        }
        pollingUnavailable = true
      }

      let delay = pollingUnavailable
        ? min(3, registration.expiresAt.timeIntervalSinceNow)
        : 3
      guard delay > 0 else { continue }

      do {
        try await Task.sleep(for: .seconds(delay))
      } catch {
        return
      }
    }
  }

  private func complete(_ registration: PendingRegistration) async {
    do {
      let credentials = try await registrationStore.complete(token: registration.token)
      logger.notice("Device registration credentials received")
      await establish(credentials)
    } catch RegistrationStoreError.invalidRegistration {
      state = .invalid
      logger.notice("Device registration completion rejected; new registration required")
    } catch {
      state = .failed(.completeRegistration(registration))
      logger.notice("Device registration completion failed; retry available")
    }
  }

  private func establish(_ credentials: DeviceCredentials) async {
    do {
      try await establishSession(credentials)
    } catch {
      // 完了APIを再実行せず、受領済みトークンの保存だけを再試行できるようにする。
      state = .failed(.saveCredentials(credentials))
      logger.notice("Device credential storage failed; retry available")
    }
  }
}
