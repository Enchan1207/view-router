import Foundation

struct APIDeviceStore: DeviceStore {
    let api: APIClient

    func get(accessToken: String) async throws -> Device {
        struct Response: Decodable {
            let id: String
            let createdAt: Date
            let apnsTokenRegistered: Bool

            enum CodingKeys: String, CodingKey {
                case id
                case createdAt = "created_at"
                case apnsTokenRegistered = "apns_token_registered"
            }
        }

        let response: Response
        do {
            response = try await api.request(
                path: "device",
                method: "GET",
                token: accessToken,
                expectedStatus: 200,
                response: Response.self
            )
        } catch APIError.httpStatus(401) {
            throw DeviceStoreError.unauthorized
        }

        return Device(
            id: response.id,
            createdAt: response.createdAt,
            apnsTokenRegistered: response.apnsTokenRegistered
        )
    }

    func putAPNsToken(accessToken: String, apnsToken: String) async throws {
        struct Body: Encodable {
            let token: String
        }

        do {
            try await api.request(
                path: "device/apns-token",
                method: "PUT",
                token: accessToken,
                expectedStatus: 204,
                body: Body(token: apnsToken)
            )
        } catch APIError.httpStatus(401) {
            throw DeviceStoreError.unauthorized
        }
    }
}
