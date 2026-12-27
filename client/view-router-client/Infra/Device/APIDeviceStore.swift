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

        let result = try await api.request(
            path: "device",
            method: .get,
            token: accessToken,
            response: Response.self
        )

        switch result {
        case .success(let response):
            return Device(
                id: response.id,
                createdAt: response.createdAt,
                apnsTokenRegistered: response.apnsTokenRegistered
            )
        case .failure(let error) where error.statusCode == 401:
            throw DeviceStoreError.unauthorized
        case .failure(let error):
            throw error
        }
    }

    func putAPNsToken(accessToken: String, apnsToken: String) async throws {
        struct Body: Encodable {
            let token: String
        }

        let result = try await api.request(
            path: "device/apns-token",
            method: .put,
            token: accessToken,
            body: Body(token: apnsToken)
        )

        switch result {
        case .success:
            return
        case .failure(let error) where error.statusCode == 401:
            throw DeviceStoreError.unauthorized
        case .failure(let error):
            throw error
        }
    }
}
