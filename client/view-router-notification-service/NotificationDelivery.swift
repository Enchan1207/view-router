import Foundation
import UserNotifications

// OSの期限通知と非同期処理の完了は異なるスレッドから到達するため、状態をロックで保護する。
final class NotificationDelivery: @unchecked Sendable {
  private let lock = NSLock()
  private let original: UNNotificationContent
  private var handler: ((UNNotificationContent) -> Void)?
  private var task: Task<Void, Never>?

  init(content: UNNotificationContent, handler: @escaping (UNNotificationContent) -> Void) {
    original = content
    self.handler = handler
  }

  func setTask(_ task: Task<Void, Never>) {
    lock.lock()
    let finished = handler == nil
    if !finished { self.task = task }
    lock.unlock()
    if finished { task.cancel() }
  }

  func finish(message: TransactionNotificationMessage? = nil) {
    lock.lock()
    let completion = handler
    handler = nil
    let runningTask = task
    task = nil
    lock.unlock()

    runningTask?.cancel()
    guard let completion else { return }
    guard let message, let content = original.mutableCopy() as? UNMutableNotificationContent else {
      completion(original)
      return
    }
    content.title = message.title
    content.body = message.body
    completion(content)
  }
}
