@MainActor
protocol CredentialStore {
    func load() throws -> String?
    func save(accessToken: String) throws
    func delete() throws
}
