import Foundation
import UserNotifications
import ViewRouterCore
import XCTest

final class NotificationDeliveryTests: XCTestCase {
  private func originalContent() -> UNMutableNotificationContent {
    let content = UNMutableNotificationContent()
    content.title = "VIEWカードの利用がありました"
    content.body = "詳細はアプリで確認できます"
    content.sound = .default
    content.userInfo = ["transaction_id": "TRANSACTION_01ARZ3NDEKTSV4RRFFQ69G5FAV"]
    return content
  }

  @MainActor
  func testSuccessEnrichesContentAndCompletesOnce() {
    let original = originalContent()
    var results: [UNNotificationContent] = []
    let delivery = NotificationDelivery(content: original) { results.append($0) }
    let message = TransactionNotificationMessage(
      transaction: Transaction(id: "test", usedAt: Date(), amount: 100, merchantName: "店舗")
    )
    delivery.finish(message: message)
    delivery.finish()
    XCTAssertEqual(results.count, 1)
    XCTAssertEqual(results.first?.body, message.body)
    XCTAssertEqual(
      results.first?.userInfo["transaction_id"] as? String,
      original.userInfo["transaction_id"] as? String)
    XCTAssertNotNil(results.first?.sound)
    XCTAssertEqual(original.body, "詳細はアプリで確認できます")
  }

  @MainActor
  func testExpiryPreservesOriginalAndIgnoresLateSuccess() {
    let original = originalContent()
    var results: [UNNotificationContent] = []
    let delivery = NotificationDelivery(content: original) { results.append($0) }
    delivery.finish()
    delivery.finish(
      message: TransactionNotificationMessage(
        transaction: Transaction(id: "test", usedAt: Date(), amount: 100, merchantName: "店舗")
      ))
    XCTAssertEqual(results.count, 1)
    XCTAssertTrue(results.first === original)
  }

  func testExpiryCancelsRunningTask() {
    let task = Task<Void, Never> {}
    let delivery = NotificationDelivery(content: originalContent()) { _ in }
    delivery.setTask(task)
    delivery.finish()
    XCTAssertTrue(task.isCancelled)
  }

  func testExpiryBeforeTaskRegistrationCancelsTask() {
    let delivery = NotificationDelivery(content: originalContent()) { _ in }
    delivery.finish()
    let task = Task<Void, Never> {}
    delivery.setTask(task)
    XCTAssertTrue(task.isCancelled)
  }

  func testConcurrentCompletionCallsHandlerOnce() {
    let count = CompletionCount()
    let delivery = NotificationDelivery(content: originalContent()) { _ in count.increment() }
    DispatchQueue.concurrentPerform(iterations: 100) { _ in delivery.finish() }
    XCTAssertEqual(count.value, 1)
  }

  func testInvalidPayloadCompletesWithoutFetching() {
    let content = originalContent()
    content.userInfo = [:]
    let request = UNNotificationRequest(identifier: "test", content: content, trigger: nil)
    let service = NotificationService()
    var results: [UNNotificationContent] = []
    service.didReceive(request) { results.append($0) }
    service.serviceExtensionTimeWillExpire()
    XCTAssertEqual(results.count, 1)
    XCTAssertEqual(results.first?.body, content.body)
  }
}

private final class CompletionCount: @unchecked Sendable {
  private let lock = NSLock()
  private var count = 0

  var value: Int {
    lock.lock()
    defer { lock.unlock() }
    return count
  }

  func increment() {
    lock.lock()
    count += 1
    lock.unlock()
  }
}
