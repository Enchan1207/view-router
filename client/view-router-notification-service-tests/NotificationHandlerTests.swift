import Foundation
import UserNotifications
import XCTest

final class NotificationHandlerTests: XCTestCase {
  private func originalContent() -> UNMutableNotificationContent {
    let content = UNMutableNotificationContent()
    content.title = "VIEWカードの利用がありました"
    content.body = "詳細はアプリで確認できます"
    return content
  }

  @MainActor
  func testSuccessReturnsProcessedContentOnce() async {
    let updated = originalContent()
    updated.body = "店舗で100円の利用がありました"
    let handler = NotificationHandler { _ in updated }
    let completed = expectation(description: "Completed")
    completed.assertForOverFulfill = true
    let results = CompletionResults()
    handler.receive(content: originalContent()) {
      results.append($0)
      completed.fulfill()
    }
    await fulfillment(of: [completed], timeout: 2)
    handler.expire()
    XCTAssertEqual(results.contents.count, 1)
    XCTAssertTrue(results.contents.first === updated)
  }

  @MainActor
  func testProcessingFailureReturnsOriginal() async {
    let handler = NotificationHandler { _ in throw URLError(.notConnectedToInternet) }
    let original = originalContent()
    let completed = expectation(description: "Fallback")
    completed.assertForOverFulfill = true
    let results = CompletionResults()
    handler.receive(content: original) {
      results.append($0)
      completed.fulfill()
    }
    await fulfillment(of: [completed], timeout: 2)
    handler.expire()
    XCTAssertEqual(results.contents.count, 1)
    XCTAssertTrue(results.contents.first === original)
  }

  @MainActor
  func testExpiryCancelsRunningProcessing() async {
    let started = expectation(description: "Processing started")
    let cancelled = expectation(description: "Processing cancelled")
    let handler = NotificationHandler { content in
      started.fulfill()
      do {
        try await Task.sleep(for: .seconds(60))
      } catch {
        XCTAssertTrue(Task.isCancelled)
        cancelled.fulfill()
        throw error
      }
      return content
    }
    let original = originalContent()
    let results = CompletionResults()
    handler.receive(content: original) { results.append($0) }
    await fulfillment(of: [started], timeout: 2)
    handler.expire()
    await fulfillment(of: [cancelled], timeout: 2)
    XCTAssertEqual(results.contents.count, 1)
    XCTAssertTrue(results.contents.first === original)
  }

  @MainActor
  func testExpiryIgnoresLateSuccess() async {
    let started = expectation(description: "Processing started")
    let returned = expectation(description: "Late result returned")
    var continuation: CheckedContinuation<UNNotificationContent, Never>?
    let handler = NotificationHandler { _ in
      let content = await withCheckedContinuation {
        continuation = $0
        started.fulfill()
      }
      returned.fulfill()
      return content
    }
    let original = originalContent()
    let results = CompletionResults()
    handler.receive(content: original) { results.append($0) }
    await fulfillment(of: [started], timeout: 2)
    handler.expire()
    let updated = originalContent()
    updated.body = "遅れて返った結果"
    continuation?.resume(returning: updated)
    await fulfillment(of: [returned], timeout: 2)
    await Task.yield()
    XCTAssertEqual(results.contents.count, 1)
    XCTAssertTrue(results.contents.first === original)
  }

  func testConcurrentExpiryCompletesOnce() {
    let handler = NotificationHandler { content in
      try await Task.sleep(for: .seconds(60))
      return content
    }
    let original = originalContent()
    let results = CompletionResults()
    handler.receive(content: original) { results.append($0) }
    DispatchQueue.concurrentPerform(iterations: 100) { _ in handler.expire() }
    XCTAssertEqual(results.contents.count, 1)
    XCTAssertTrue(results.contents.first === original)
  }

  @MainActor
  func testImmediateExpiryPreventsProcessing() async {
    let handler = NotificationHandler { _ in
      XCTFail("Expired request must not begin processing")
      return UNNotificationContent()
    }
    let original = originalContent()
    let results = CompletionResults()
    handler.receive(content: original) { results.append($0) }
    handler.expire()
    await Task.yield()
    XCTAssertEqual(results.contents.count, 1)
    XCTAssertTrue(results.contents.first === original)
  }

  func testNewRequestCompletesPreviousWithOriginal() {
    let handler = NotificationHandler { content in
      try await Task.sleep(for: .seconds(60))
      return content
    }
    let first = originalContent()
    let second = originalContent()
    let results = CompletionResults()
    handler.receive(content: first) { results.append($0) }
    handler.receive(content: second) { results.append($0) }
    XCTAssertEqual(results.contents.count, 1)
    XCTAssertTrue(results.contents.first === first)
    handler.expire()
    XCTAssertEqual(results.contents.count, 2)
    XCTAssertTrue(results.contents.last === second)
  }

  @MainActor
  func testServiceExpiryReturnsOriginalOnce() async {
    let content = originalContent()
    let request = UNNotificationRequest(identifier: "test", content: content, trigger: nil)
    let service = NotificationService()
    let completed = expectation(description: "Service expiry fallback")
    completed.assertForOverFulfill = true
    let results = CompletionResults()
    service.didReceive(request) {
      results.append($0)
      completed.fulfill()
    }
    service.serviceExtensionTimeWillExpire()
    await fulfillment(of: [completed], timeout: 2)
    service.serviceExtensionTimeWillExpire()
    XCTAssertEqual(results.contents.count, 1)
    XCTAssertEqual(results.contents.first?.body, content.body)
  }
}

private final class CompletionResults: @unchecked Sendable {
  private let lock = NSLock()
  private var results: [UNNotificationContent] = []

  var contents: [UNNotificationContent] {
    lock.withLock { results }
  }

  func append(_ content: UNNotificationContent) {
    lock.withLock { results.append(content) }
  }
}
