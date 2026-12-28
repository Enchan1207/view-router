public protocol TransactionStore {
  func get(id: String) async throws -> Transaction
  func list(cursor: String?) async throws -> TransactionPage
}
