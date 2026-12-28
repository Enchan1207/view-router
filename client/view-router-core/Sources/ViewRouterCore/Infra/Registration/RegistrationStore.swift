public enum RegistrationStoreError: Error {
  case invalidRegistration
}

@MainActor
public protocol RegistrationStore {
  func start() async throws -> PendingRegistration
  func get(token: String) async throws -> RegistrationStatus
  func complete(token: String) async throws -> DeviceCredentials
}
