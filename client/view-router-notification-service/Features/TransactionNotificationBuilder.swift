import Foundation
import UserNotifications
import ViewRouterCore

@MainActor
struct TransactionNotificationBuilder {
  private let store: any TransactionStore

  init(store: any TransactionStore) {
    self.store = store
  }

  func build(content original: UNNotificationContent) async throws -> UNNotificationContent {
    guard let payload = TransactionNotificationPayload(userInfo: original.userInfo),
      let content = original.mutableCopy() as? UNMutableNotificationContent
    else { return original }

    try Task.checkCancellation()
    let transaction = try await store.get(id: payload.transactionID)
    try Task.checkCancellation()
    let amount = transaction.amount.formatted(.number.locale(Locale(identifier: "ja_JP")))
    content.title = "VIEWカードの利用がありました"
    content.body = "\(transaction.merchantName)で\(amount)円の利用がありました"
    return content
  }
}
