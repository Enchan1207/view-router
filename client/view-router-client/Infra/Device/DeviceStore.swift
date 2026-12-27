enum DeviceStoreError: Error {
    case unauthorized
}

@MainActor
protocol DeviceStore {
    func get(accessToken: String) async throws -> Device
}
