import XCTest

final class TransactionNotificationPayloadTests: XCTestCase {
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
}
