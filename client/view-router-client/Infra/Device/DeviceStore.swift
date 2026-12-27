enum DeviceStoreError: Error {
  case unauthorized
}

@MainActor
protocol DeviceStore {
  func get() async throws -> Device
  func putAPNsToken(apnsToken: String) async throws
}
