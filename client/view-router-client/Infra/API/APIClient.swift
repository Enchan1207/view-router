import Foundation

enum APIError: Error {
    case invalidResponse
    case httpStatus(Int)
}

struct APIClient {
    let baseURL: URL
    let session: URLSession

    init(baseURL: URL, session: URLSession = .shared) {
        self.baseURL = baseURL
        self.session = session
    }

    func startRegistration() async throws -> PendingRegistration {
        struct Response: Decodable {
            struct Registration: Decodable {
                let token: String
                let code: String
            }

            let registration: Registration
            let expiresAt: Date
        }

        let response: Response = try await request(
            path: "registrations",
            method: "POST",
            expectedStatus: 201
        )

        return PendingRegistration(
            token: response.registration.token,
            code: response.registration.code,
            expiresAt: response.expiresAt
        )
    }

    func getRegistration(token: String) async throws -> RegistrationStatus {
        struct Response: Decodable {
            let state: RegistrationStatus
        }

        let response: Response = try await request(
            path: "registrations",
            method: "GET",
            token: token,
            expectedStatus: 200
        )
        return response.state
    }

    func completeRegistration(token: String) async throws -> DeviceCredentials {
        try await request(
            path: "registrations/complete",
            method: "POST",
            token: token,
            expectedStatus: 201
        )
    }

    func getDevice(accessToken: String) async throws -> Device {
        try await request(
            path: "device",
            method: "GET",
            token: accessToken,
            expectedStatus: 200
        )
    }

    private func request<Response: Decodable>(
        path: String,
        method: String,
        token: String? = nil,
        expectedStatus: Int
    ) async throws -> Response {
        var request = URLRequest(
            url: baseURL.appending(path: path),
            cachePolicy: .reloadIgnoringLocalCacheData,
            timeoutInterval: 20
        )
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let token {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        let (data, response) = try await session.data(for: request)

        guard let response = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }
        guard response.statusCode == expectedStatus else {
            throw APIError.httpStatus(response.statusCode)
        }

        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase
        decoder.dateDecodingStrategy = .millisecondsSince1970
        return try decoder.decode(Response.self, from: data)
    }
}
