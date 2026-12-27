import OSLog
import Observation

@MainActor
@Observable
final class SessionModel {
  var state: SessionState { session.state }

  private let session: DeviceSession
  private let deviceStore: any DeviceStore
  private let logger: Logger
  private var isRestoring = false

  init(session: DeviceSession, deviceStore: any DeviceStore, logger: Logger) {
    self.session = session
    self.deviceStore = deviceStore
    self.logger = logger
  }

  func restore() async {
    guard !isRestoring else { return }
    isRestoring = true
    defer { isRestoring = false }

    let revision = session.revision
    session.update(.checking, ifRevision: revision)
    logger.debug("Restoring device session")

    do {
      guard try await session.load() != nil else {
        session.update(.unregistered, ifRevision: revision)
        logger.debug("No saved device credentials")
        return
      }

      let device = try await deviceStore.get()
      session.update(.registered(device), ifRevision: revision)
      logger.notice("Device session restored")
    } catch DeviceStoreError.unauthorized {
      // DeviceAPIClient が認証情報の削除と状態更新を行う。
    } catch {
      session.update(.unavailable, ifRevision: revision)
      logger.notice("Device session unavailable")
    }
  }

  func establish(credentials: DeviceCredentials) async throws {
    try await session.save(credentials)
    logger.notice("Device credentials saved")
    await restore()
  }
}
