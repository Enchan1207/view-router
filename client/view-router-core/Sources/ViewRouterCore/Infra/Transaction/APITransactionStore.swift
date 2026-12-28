import Foundation

public struct APITransactionStore: TransactionStore {
  private let api: DeviceAPIClient

  public init(api: DeviceAPIClient) {
    self.api = api
  }

  private struct Item: Decodable {
    let id: String
    let usedAt: Date
    let amount: Int
    let merchantName: String

    enum CodingKeys: String, CodingKey {
      case id, amount
      case usedAt = "used_at"
      case merchantName = "merchant_name"
    }

    var transaction: Transaction {
      Transaction(id: id, usedAt: usedAt, amount: amount, merchantName: merchantName)
    }
  }

  public func get(id: String) async throws -> Transaction {
    let result = try await api.request(
      path: "transactions/\(id)", method: .get, response: Item.self
    )
    return try result.get().transaction
  }

  public func list(cursor: String?) async throws -> TransactionPage {
    struct Query: Encodable {
      let cursor: String?
    }
    struct Response: Decodable {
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
      query: Query(cursor: cursor),
      response: Response.self
    )
    let response = try result.get()
    return TransactionPage(
      items: response.items.map(\.transaction),
      nextCursor: response.nextCursor
    )
  }
}
