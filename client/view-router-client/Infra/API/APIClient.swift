import Foundation

enum APIError: Error {
    case invalidResponse
    case httpStatus(Int)
}

struct APIClient {
    private let baseURL: URL
    private let session: URLSession

    init(baseURL: URL, session: URLSession = .shared) {
        self.baseURL = baseURL
        self.session = session
    }

    func request<Response: Decodable>(
        path: String,
        method: String,
        token: String? = nil,
        expectedStatus: Int,
        body: (any Encodable)? = nil,
        response: Response.Type
    ) async throws -> Response {
        let data = try await send(
            path: path,
            method: method,
            token: token,
            expectedStatus: expectedStatus,
            body: body
        )

        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .millisecondsSince1970
        return try decoder.decode(response, from: data)
    }

    func request(
        path: String,
        method: String,
        token: String? = nil,
        expectedStatus: Int,
        body: (any Encodable)? = nil
    ) async throws {
        _ = try await send(
            path: path,
            method: method,
            token: token,
            expectedStatus: expectedStatus,
            body: body
        )
    }

    private func send(
        path: String,
        method: String,
        token: String?,
        expectedStatus: Int,
        body: (any Encodable)?
    ) async throws -> Data {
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

        if let body {
            let encoder = JSONEncoder()
            encoder.dateEncodingStrategy = .millisecondsSince1970
            request.httpBody = try encoder.encode(body)
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        }

        let (data, response) = try await session.data(for: request)

        guard let response = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }
        guard response.statusCode == expectedStatus else {
            throw APIError.httpStatus(response.statusCode)
        }

        return data
    }
}
