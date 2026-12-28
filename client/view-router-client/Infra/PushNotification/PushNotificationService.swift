import OSLog
import UIKit
import UserNotifications
import ViewRouterCore

@MainActor
final class PushNotificationService {
  private let logger = Logger(
    subsystem: Bundle.main.bundleIdentifier ?? "me.enchan.view-router-client",
    category: "push-notification"
  )
  private var deviceStore: (any DeviceStore)?

  func register(deviceStore: any DeviceStore) async {
    self.deviceStore = nil

    let center = UNUserNotificationCenter.current()
    let settings = await center.notificationSettings()
    guard !Task.isCancelled else { return }

    do {
      switch settings.authorizationStatus {
      case .notDetermined:
        guard try await center.requestAuthorization(options: [.alert, .badge, .sound]) else {
          return
        }
      case .denied:
        return
      case .authorized, .provisional, .ephemeral:
        break
      @unknown default:
        return
      }
    } catch {
      logger.error("Notification authorization request failed")
      return
    }

    guard !Task.isCancelled else { return }
    self.deviceStore = deviceStore
    UIApplication.shared.registerForRemoteNotifications()
  }

  func didRegister(deviceToken: Data) {
    guard let deviceStore else { return }
    send(deviceToken: deviceToken, using: deviceStore)
  }

  func didFailToRegister(error: Error) {
    let code = (error as NSError).code
    logger.error("APNs registration failed: code=\(code, privacy: .public)")
  }

  private func send(deviceToken: Data, using deviceStore: any DeviceStore) {
    let token = deviceToken.map { String(format: "%02x", $0) }.joined()
    Task {
      do {
        try await deviceStore.putAPNsToken(apnsToken: token)
        logger.notice("APNs token registered")
      } catch {
        logger.error("APNs token registration failed")
      }
    }
  }
}
