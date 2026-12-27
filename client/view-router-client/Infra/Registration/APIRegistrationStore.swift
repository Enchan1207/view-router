import Foundation

struct APIRegistrationStore: RegistrationStore {
    let api: APIClient

    func start() async throws -> PendingRegistration {
        struct Response: Decodable {
            struct Registration: Decodable {
                let token: String
                let code: String
            }

            let registration: Registration
            let expiresAt: Date

            enum CodingKeys: String, CodingKey {
                case registration
                case expiresAt = "expires_at"
            }
        }

        let result = try await api.request(
            path: "registrations",
            method: .post,
            response: Response.self
        )
        let response = try result.get()

        return PendingRegistration(
            token: response.registration.token,
            code: response.registration.code,
            expiresAt: response.expiresAt
        )
    }

    func get(token: String) async throws -> RegistrationStatus {
        struct Response: Decodable {
            enum State: String, Decodable {
                case pending
                case approved
            }

            let state: State
        }

        let result = try await api.request(
            path: "registrations",
            method: .get,
            token: token,
            response: Response.self
        )

        switch result {
        case .success(let response):
            switch response.state {
            case .pending:
                return .pending
            case .approved:
                return .approved
            }
        case .failure(let error) where error.statusCode == 404:
            throw RegistrationStoreError.invalidRegistration
        case .failure(let error):
            throw error
        }
    }

    func complete(token: String) async throws -> DeviceCredentials {
        struct Response: Decodable {
            let deviceId: String
            let accessToken: String

            enum CodingKeys: String, CodingKey {
                case deviceId = "device_id"
                case accessToken = "access_token"
            }
        }

        let result = try await api.request(
            path: "registrations/complete",
            method: .post,
            token: token,
            response: Response.self
        )

        switch result {
        case .success(let response):
            return DeviceCredentials(
                deviceId: response.deviceId,
                accessToken: response.accessToken
            )
        case .failure(let error) where error.statusCode == 404:
            throw RegistrationStoreError.invalidRegistration
        case .failure(let error):
            throw error
        }
    }
}
