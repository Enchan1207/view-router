import Foundation
import UserNotifications
import ViewRouterCore

@MainActor
struct BuildTransactionNotification {
  let fetchTransaction: (String) async throws -> Transaction

  func execute(content original: UNNotificationContent) async throws -> UNNotificationContent {
    guard let payload = TransactionNotificationPayload(userInfo: original.userInfo),
      let content = original.mutableCopy() as? UNMutableNotificationContent
    else { return original }

    try Task.checkCancellation()
    let transaction = try await fetchTransaction(payload.transactionID)
    try Task.checkCancellation()
    let amount = transaction.amount.formatted(.number.locale(Locale(identifier: "ja_JP")))
    content.title = "VIEWカードの利用がありました"
    content.body = "\(transaction.merchantName)で\(amount)円の利用がありました"
    return content
  }
}
