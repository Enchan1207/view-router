enum DeviceStoreError: Error {
    case unauthorized
}

@MainActor
protocol DeviceStore {
    func get(accessToken: String) async throws -> Device
    func putAPNsToken(accessToken: String, apnsToken: String) async throws
}
