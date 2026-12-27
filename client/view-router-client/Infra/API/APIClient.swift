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
        response responseType: Response.Type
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
        decoder.dateDecodingStrategy = .millisecondsSince1970
        return try decoder.decode(responseType, from: data)
    }
}
