public nonisolated protocol CredentialStore: Sendable {
  func load() async throws -> String?
  func save(accessToken: String) async throws
  func delete() async throws
}
