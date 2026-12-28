import UserNotifications

final class NotificationService: UNNotificationServiceExtension {
  private let handler = NotificationHandler { content in
    let buildNotification = BuildTransactionNotification { id in
      try await NotificationTransactionProvider().get(id: id)
    }
    return try await buildNotification.execute(content: content)
  }

  override func didReceive(
    _ request: UNNotificationRequest,
    withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void
  ) {
    handler.receive(content: request.content, completion: contentHandler)
  }

  override func serviceExtensionTimeWillExpire() {
    handler.expire()
  }
}
