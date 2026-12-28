import Foundation
import UserNotifications
import ViewRouterCore
import XCTest

final class BuildTransactionNotificationTests: XCTestCase {
  private let transactionID = "TRANSACTION_01ARZ3NDEKTSV4RRFFQ69G5FAV"

  @MainActor
  func testFetchesRequestedTransactionAndFormatsMessage() async throws {
    let transaction = Transaction(
      id: transactionID, usedAt: Date(), amount: 1234, merchantName: "テスト店舗"
    )
    let store = StubTransactionStore(transaction: transaction)
    let buildNotification = BuildTransactionNotification(fetchTransaction: store.get)
    let original = originalContent()
    let content = try await buildNotification.execute(content: original)
    XCTAssertEqual(store.requestedID, transactionID)
    XCTAssertEqual(content.title, "VIEWカードの利用がありました")
    XCTAssertEqual(content.body, "テスト店舗で1,234円の利用がありました")
    XCTAssertEqual(content.userInfo["transaction_id"] as? String, transactionID)
    XCTAssertNotNil(content.sound)
    XCTAssertEqual(original.body, "詳細はアプリで確認できます")
  }

  @MainActor
  func testInvalidPayloadReturnsOriginalWithoutFetching() async throws {
    let store = StubTransactionStore(transaction: nil)
    let buildNotification = BuildTransactionNotification(fetchTransaction: store.get)
    let original = originalContent()
    original.userInfo = [:]
    let content = try await buildNotification.execute(content: original)
    XCTAssertTrue(content === original)
    XCTAssertNil(store.requestedID)
  }

  private func originalContent() -> UNMutableNotificationContent {
    let content = UNMutableNotificationContent()
    content.title = "VIEWカードの利用がありました"
    content.body = "詳細はアプリで確認できます"
    content.sound = .default
    content.userInfo = ["transaction_id": transactionID]
    return content
  }

  @MainActor
  func testFetchFailurePropagatesForFallback() async throws {
    let store = StubTransactionStore(transaction: nil)
    let buildNotification = BuildTransactionNotification(fetchTransaction: store.get)
    let original = originalContent()
    do {
      _ = try await buildNotification.execute(content: original)
      XCTFail("Failed fetch must not produce enriched content")
    } catch {
      XCTAssertTrue(error is StubTransactionError)
    }
  }

  @MainActor
  func testCancelledFetchDoesNotProduceMessage() async throws {
    let transaction = Transaction(
      id: transactionID, usedAt: Date(), amount: 100, merchantName: "テスト店舗"
    )
    let store = StubTransactionStore(transaction: transaction)
    let buildNotification = BuildTransactionNotification(fetchTransaction: store.get)
    let original = originalContent()
    let task = Task { @MainActor in try await buildNotification.execute(content: original) }
    task.cancel()
    do {
      _ = try await task.value
      XCTFail("Cancelled work must not produce enriched content")
    } catch {
      XCTAssertTrue(error is CancellationError)
    }
  }
}

private enum StubTransactionError: Error {
  case unavailable
}

@MainActor
private final class StubTransactionStore: TransactionStore {
  let transaction: Transaction?
  var requestedID: String?

  init(transaction: Transaction?) {
    self.transaction = transaction
  }

  func get(id: String) async throws -> Transaction {
    requestedID = id
    guard let transaction else { throw StubTransactionError.unavailable }
    return transaction
  }

  func list(cursor: String?) async throws -> TransactionPage {
    fatalError("List is not used by notification enrichment")
  }
}
