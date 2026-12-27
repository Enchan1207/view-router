import Foundation

struct APITransactionStore: TransactionStore {
  let api: APIClient

  func list(cursor: String?) async throws -> TransactionPage {
    struct Query: Encodable {
      let cursor: String?
    }
    struct Response: Decodable {
      struct Item: Decodable {
        let id: String
        let usedAt: Date
        let amount: Int
        let merchantName: String

        enum CodingKeys: String, CodingKey {
          case id, amount
          case usedAt = "used_at"
          case merchantName = "merchant_name"
        }
      }
      let items: [Item]
      let nextCursor: String?

      enum CodingKeys: String, CodingKey {
        case items
        case nextCursor = "next_cursor"
      }
    }

    let result = try await api.request(
      path: "transactions",
      method: .get,
      authorization: .device,
      query: Query(cursor: cursor),
      response: Response.self
    )
    let response = try result.get()
    return TransactionPage(
      items: response.items.map {
        Transaction(id: $0.id, usedAt: $0.usedAt, amount: $0.amount, merchantName: $0.merchantName)
      },
      nextCursor: response.nextCursor
    )
  }
}
