import CoreFoundation
import Foundation

enum HTTPMethod: String {
    case get = "GET"
    case post = "POST"
    case put = "PUT"
    case patch = "PATCH"
    case delete = "DELETE"
}

struct HTTPError: Error {
    let statusCode: Int
}

enum APIError: Error {
    case invalidResponse
    case invalidQuery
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
        method: HTTPMethod,
        token: String? = nil,
        query: (any Encodable)? = nil,
        body: (any Encodable)? = nil,
        response: Response.Type
    ) async throws -> Result<Response, HTTPError> {
        let result = try await send(
            path: path,
            method: method,
            token: token,
            query: query,
            body: body
        )

        switch result {
        case .success(let data):
            let decoder = JSONDecoder()
            decoder.dateDecodingStrategy = .millisecondsSince1970
            return .success(try decoder.decode(response, from: data))
        case .failure(let error):
            return .failure(error)
        }
    }

    func request(
        path: String,
        method: HTTPMethod,
        token: String? = nil,
        query: (any Encodable)? = nil,
        body: (any Encodable)? = nil
    ) async throws -> Result<Void, HTTPError> {
        let result = try await send(
            path: path,
            method: method,
            token: token,
            query: query,
            body: body
        )

        return result.map { _ in () }
    }

    private func send(
        path: String,
        method: HTTPMethod,
        token: String?,
        query: (any Encodable)?,
        body: (any Encodable)?
    ) async throws -> Result<Data, HTTPError> {
        var request = URLRequest(
            url: try makeURL(path: path, query: query),
            cachePolicy: .reloadIgnoringLocalCacheData,
            timeoutInterval: 20
        )
        request.httpMethod = method.rawValue
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let token {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        if let body {
            request.httpBody = try encode(body)
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        }

        let (data, response) = try await session.data(for: request)

        guard let response = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }
        guard (200..<300).contains(response.statusCode) else {
            return .failure(HTTPError(statusCode: response.statusCode))
        }

        return .success(data)
    }

    private func makeURL(path: String, query: (any Encodable)?) throws -> URL {
        let url = baseURL.appending(path: path)
        guard let query else { return url }

        let items = try encodeQuery(query)
        guard !items.isEmpty else { return url }

        guard var components = URLComponents(url: url, resolvingAgainstBaseURL: false) else {
            throw APIError.invalidQuery
        }

        components.queryItems = (components.queryItems ?? []) + items
        // サーバー側のクエリ解析で "+" が空白に変換されるのを防ぐ。
        if let encodedQuery = components.percentEncodedQuery {
            components.percentEncodedQuery = encodedQuery.replacingOccurrences(of: "+", with: "%2B")
        }

        guard let result = components.url else {
            throw APIError.invalidQuery
        }
        return result
    }

    private func encode(_ value: any Encodable) throws -> Data {
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .millisecondsSince1970
        return try encoder.encode(value)
    }

    private func encodeQuery(_ query: any Encodable) throws -> [URLQueryItem] {
        let data = try encode(query)
        let json = try JSONSerialization.jsonObject(with: data, options: .fragmentsAllowed)
        guard let object = json as? [String: Any] else {
            throw APIError.invalidQuery
        }

        return try object.keys.sorted().compactMap { key -> URLQueryItem? in
            guard let value = object[key], !(value is NSNull) else { return nil }

            if let string = value as? String {
                return URLQueryItem(name: key, value: string)
            }

            if let number = value as? NSNumber {
                // JSONSerializationではBoolと数値がどちらもNSNumberに変換される。
                let string = CFGetTypeID(number) == CFBooleanGetTypeID()
                    ? (number.boolValue ? "true" : "false")
                    : number.stringValue
                return URLQueryItem(name: key, value: string)
            }

            // 配列やネストしたオブジェクトの表現形式は現時点では定義しない。
            throw APIError.invalidQuery
        }
    }
}
