import Foundation

public struct Transaction: Identifiable {
  public let id: String
  public let usedAt: Date
  public let amount: Int
  public let merchantName: String

  public init(id: String, usedAt: Date, amount: Int, merchantName: String) {
    self.id = id
    self.usedAt = usedAt
    self.amount = amount
    self.merchantName = merchantName
  }
}

public struct TransactionPage {
  public let items: [Transaction]
  public let nextCursor: String?

  public init(items: [Transaction], nextCursor: String?) {
    self.items = items
    self.nextCursor = nextCursor
  }
}
