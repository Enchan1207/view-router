import Foundation
import ViewRouterCore

struct TransactionNotificationPayload {
  let transactionID: String

  init?(userInfo: [AnyHashable: Any]) {
    guard let id = userInfo["transaction_id"] as? String,
      id.wholeMatch(of: /TRANSACTION_[0-7][0-9A-HJKMNP-TV-Z]{25}/) != nil
    else { return nil }
    transactionID = id
  }
}

struct TransactionNotificationMessage {
  let title: String
  let body: String

  @MainActor
  init(transaction: Transaction) {
    title = "VIEWカードの利用がありました"
    let amount = transaction.amount.formatted(
      .number.locale(Locale(identifier: "ja_JP"))
    )
    body = "\(transaction.merchantName)で\(amount)円の利用がありました"
  }
}

@MainActor
struct TransactionNotification {
  let provider: NotificationTransactionProvider

  func message(
    for payload: TransactionNotificationPayload
  ) async throws -> TransactionNotificationMessage {
    let transaction = try await provider.get(id: payload.transactionID)
    try Task.checkCancellation()
    return TransactionNotificationMessage(transaction: transaction)
  }
}
