import Foundation
import ViewRouterCore
import XCTest

final class TransactionNotificationTests: XCTestCase {
  private let transactionID = "TRANSACTION_01ARZ3NDEKTSV4RRFFQ69G5FAV"

  func testPayloadAcceptsTransactionID() {
    let payload = TransactionNotificationPayload(userInfo: ["transaction_id": transactionID])
    XCTAssertEqual(payload?.transactionID, transactionID)
  }

  func testPayloadRejectsMissingMalformedAndPathIDs() {
    let invalid: [[AnyHashable: Any]] = [
      [:], ["transaction_id": 42], ["transaction_id": ""],
      ["transaction_id": "../device"], ["transaction_id": "\(transactionID)/../device"],
      ["transaction_id": "TRANSACTION_81ARZ3NDEKTSV4RRFFQ69G5FAV"],
      ["transaction_id": "DEVICE_01ARZ3NDEKTSV4RRFFQ69G5FAV"]
    ]
    for userInfo in invalid {
      XCTAssertNil(TransactionNotificationPayload(userInfo: userInfo))
    }
  }

  @MainActor
  func testFetchesRequestedTransactionAndFormatsMessage() async throws {
    let transaction = Transaction(
      id: transactionID, usedAt: Date(), amount: 1234, merchantName: "テスト店舗"
    )
    let store = StubTransactionStore(transaction: transaction)
    let notification = TransactionNotification(
      provider: NotificationTransactionProvider(store: store))
    let payload = try XCTUnwrap(
      TransactionNotificationPayload(userInfo: ["transaction_id": transactionID])
    )
    let message = try await notification.message(for: payload)
    XCTAssertEqual(store.requestedID, transactionID)
    XCTAssertEqual(message.title, "VIEWカードの利用がありました")
    XCTAssertEqual(message.body, "テスト店舗で1,234円の利用がありました")
  }

  @MainActor
  func testFetchFailurePropagatesForFallback() async throws {
    let store = StubTransactionStore(transaction: nil)
    let notification = TransactionNotification(
      provider: NotificationTransactionProvider(store: store))
    let payload = try XCTUnwrap(
      TransactionNotificationPayload(userInfo: ["transaction_id": transactionID])
    )
    do {
      _ = try await notification.message(for: payload)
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
    let notification = TransactionNotification(
      provider: NotificationTransactionProvider(store: store))
    let payload = try XCTUnwrap(
      TransactionNotificationPayload(userInfo: ["transaction_id": transactionID])
    )
    let task = Task { @MainActor in try await notification.message(for: payload) }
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
