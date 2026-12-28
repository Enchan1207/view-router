import Foundation
import OSLog
import UserNotifications

final class NotificationService: UNNotificationServiceExtension {
  private let lock = NSLock()
  private var delivery: NotificationDelivery?

  override func didReceive(
    _ request: UNNotificationRequest,
    withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void
  ) {
    let delivery = NotificationDelivery(content: request.content, handler: contentHandler)
    lock.lock()
    let previous = self.delivery
    self.delivery = delivery
    lock.unlock()
    previous?.finish()

    guard let payload = TransactionNotificationPayload(userInfo: request.content.userInfo) else {
      delivery.finish()
      return
    }
    let task = Task { @MainActor in
      do {
        try Task.checkCancellation()
        let notification = TransactionNotification(provider: NotificationTransactionProvider())
        let message = try await notification.message(for: payload)
        delivery.finish(message: message)
      } catch {
        let logger = Logger(
          subsystem: "me.enchan.view-router-client.notification-service", category: "notification"
        )
        logger.notice("Transaction notification enrichment failed; using original content")
        delivery.finish()
      }
    }
    delivery.setTask(task)
  }

  override func serviceExtensionTimeWillExpire() {
    lock.lock()
    let delivery = self.delivery
    lock.unlock()
    delivery?.finish()
  }
}
