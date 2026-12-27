import Foundation

struct PendingRegistration {
    let token: String
    let code: String
    let expiresAt: Date
}

enum RegistrationStatus: String, Decodable {
    case pending
    case approved
}

struct DeviceCredentials: Decodable {
    let deviceId: String
    let accessToken: String
}

struct Device: Decodable {
    let id: String
    let createdAt: Date
    let apnsTokenRegistered: Bool
}
