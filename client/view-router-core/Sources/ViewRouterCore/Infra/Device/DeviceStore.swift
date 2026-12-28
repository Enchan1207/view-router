public enum DeviceStoreError: Error {
  case unauthorized
}

@MainActor
public protocol DeviceStore {
  func get() async throws -> Device
  func putAPNsToken(apnsToken: String) async throws
}
