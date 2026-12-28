import Foundation

struct TransactionNotificationPayload {
  let transactionID: String

  init?(userInfo: [AnyHashable: Any]) {
    guard let id = userInfo["transaction_id"] as? String,
      id.wholeMatch(of: /TRANSACTION_[0-7][0-9A-HJKMNP-TV-Z]{25}/) != nil
    else { return nil }
    transactionID = id
  }
}
