import OSLog
import Observation

// 認証情報とアプリ全体の認証状態を管理する。通信は行わない。
@MainActor
@Observable
final class DeviceSession {
  private(set) var state: SessionState = .checking
  private(set) var revision = 0
  private let credentialStore: any CredentialStore
  private let logger: Logger
  private var token: String?

  init(credentialStore: any CredentialStore, logger: Logger) {
    self.credentialStore = credentialStore
    self.logger = logger
  }

  func load() async throws -> String? {
    let currentRevision = revision
    let saved = try await credentialStore.load()
    guard currentRevision == revision else { return token }
    token = saved
    return saved
  }

  func credential() throws -> String {
    guard let token else { throw DeviceAPIError.missingCredentials }
    return token
  }

  func save(_ credentials: DeviceCredentials) async throws {
    revision += 1
    let currentRevision = revision
    try await credentialStore.save(accessToken: credentials.accessToken)
    guard currentRevision == revision else { return }
    token = credentials.accessToken
  }

  func update(_ state: SessionState, ifRevision currentRevision: Int) {
    guard currentRevision == revision else { return }
    self.state = state
  }

  func invalidate(_ rejectedToken: String) async {
    guard token == rejectedToken else { return }
    revision += 1
    let currentRevision = revision
    token = nil
    state = .checking
    logger.notice("Device authentication rejected; removing credentials")
    do {
      try await credentialStore.delete()
      update(.unregistered, ifRevision: currentRevision)
    } catch {
      logger.error("Device credential removal failed")
      update(.unavailable, ifRevision: currentRevision)
    }
  }
}
