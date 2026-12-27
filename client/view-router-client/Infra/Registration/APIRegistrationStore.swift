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

        let response: Response = try await api.request(
            path: "registrations",
            method: "POST",
            expectedStatus: 201,
            response: Response.self
        )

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

        let response: Response
        do {
            response = try await api.request(
                path: "registrations",
                method: "GET",
                token: token,
                expectedStatus: 200,
                response: Response.self
            )
        } catch APIError.httpStatus(404) {
            throw RegistrationStoreError.invalidRegistration
        }

        switch response.state {
        case .pending:
            return .pending
        case .approved:
            return .approved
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

        let response: Response
        do {
            response = try await api.request(
                path: "registrations/complete",
                method: "POST",
                token: token,
                expectedStatus: 201,
                response: Response.self
            )
        } catch APIError.httpStatus(404) {
            throw RegistrationStoreError.invalidRegistration
        }

        return DeviceCredentials(
            deviceId: response.deviceId,
            accessToken: response.accessToken
        )
    }
}
