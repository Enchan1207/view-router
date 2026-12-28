import Foundation
import OSLog
import UserNotifications

final class NotificationHandler: @unchecked Sendable {
  private struct PendingNotification {
    let id: UUID
    let original: UNNotificationContent
    let completion: (UNNotificationContent) -> Void
    var task: Task<Void, Never>?

    func complete(with content: UNNotificationContent? = nil) {
      task?.cancel()
      completion(content ?? original)
    }
  }

  // 期限通知と非同期処理の完了は異なるスレッドから到達するため、実行状態をロックで保護する
  private let lock = NSLock()
  private var pending: PendingNotification?
  private let process:
    @MainActor @Sendable (UNNotificationContent) async throws -> UNNotificationContent
  private let logger = Logger(
    subsystem: "me.enchan.view-router-client.notification-service", category: "notification"
  )

  init(
    process:
      @escaping @MainActor @Sendable (UNNotificationContent) async throws -> UNNotificationContent
  ) {
    self.process = process
  }

  func receive(
    content: UNNotificationContent, completion: @escaping (UNNotificationContent) -> Void
  ) {
    let id = UUID()
    let previous = lock.withLock {
      let previous = pending
      pending = PendingNotification(id: id, original: content, completion: completion)
      return previous
    }
    previous?.complete()

    let task = Task { @MainActor in
      do {
        try Task.checkCancellation()
        let updated = try await process(content)
        try Task.checkCancellation()
        finish(id: id, content: updated)
      } catch {
        logger.notice("Notification processing failed; using original content")
        finish(id: id)
      }
    }
    let registered = lock.withLock {
      guard pending?.id == id else { return false }
      pending?.task = task
      return true
    }
    if !registered { task.cancel() }
  }

  func expire() {
    finish()
  }

  private func finish(id: UUID? = nil, content: UNNotificationContent? = nil) {
    let finished: PendingNotification? = lock.withLock {
      guard let current = pending, id == nil || current.id == id else { return nil }
      pending = nil
      return current
    }
    finished?.complete(with: content)
  }
}
