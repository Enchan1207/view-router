public protocol TransactionStore {
  func list(cursor: String?) async throws -> TransactionPage
}
