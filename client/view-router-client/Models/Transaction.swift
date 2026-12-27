import Foundation

struct Transaction: Identifiable {
  let id: String
  let usedAt: Date
  let amount: Int
  let merchantName: String
}

struct TransactionPage {
  let items: [Transaction]
  let nextCursor: String?
}
