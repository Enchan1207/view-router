import CoreFoundation
import Dispatch
import Foundation
import OSLog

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
  case missingDeviceCredentials
}

struct APIClient {
  private let baseURL: URL
  private let session: URLSession
  private let credentialStore: any CredentialStore
  private let logger: Logger

  init(
    baseURL: URL,
    credentialStore: any CredentialStore,
    logger: Logger,
    session: URLSession = .shared
  ) {
    self.baseURL = baseURL
    self.credentialStore = credentialStore
    self.session = session
    self.logger = logger
  }

  func request<Response: Decodable>(
    path: String,
    method: HTTPMethod,
    authorization: APIAuthorization,
    query: (any Encodable)? = nil,
    body: (any Encodable)? = nil,
    response: Response.Type
  ) async throws -> Result<Response, HTTPError> {
    let result = try await send(
      path: path,
      method: method,
      authorization: authorization,
      query: query,
      body: body
    )

    switch result {
    case .success(let data):
      let decoder = JSONDecoder()
      decoder.dateDecodingStrategy = .millisecondsSince1970
      do {
        return .success(try decoder.decode(response, from: data))
      } catch {
        let errorType = String(reflecting: type(of: error))
        logger.error(
          "HTTP response decode failed: \(method.rawValue, privacy: .public) \(path, privacy: .private), error=\(errorType, privacy: .public)"
        )
        throw error
      }
    case .failure(let error):
      return .failure(error)
    }
  }

  func request(
    path: String,
    method: HTTPMethod,
    authorization: APIAuthorization,
    query: (any Encodable)? = nil,
    body: (any Encodable)? = nil
  ) async throws -> Result<Void, HTTPError> {
    let result = try await send(
      path: path,
      method: method,
      authorization: authorization,
      query: query,
      body: body
    )

    return result.map { _ in () }
  }

  private func send(
    path: String,
    method: HTTPMethod,
    authorization: APIAuthorization,
    query: (any Encodable)?,
    body: (any Encodable)?
  ) async throws -> Result<Data, HTTPError> {
    let startedAt = DispatchTime.now()
    logger.debug("HTTP request: \(method.rawValue, privacy: .public) \(path, privacy: .private)")

    do {
      var request = URLRequest(
        url: try buildURL(path: path, query: query),
        cachePolicy: .reloadIgnoringLocalCacheData,
        timeoutInterval: 20
      )
      request.httpMethod = method.rawValue
      request.setValue("application/json", forHTTPHeaderField: "Accept")

      if let token = try await resolveAccessToken(authorization) {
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

      let elapsed = (DispatchTime.now().uptimeNanoseconds - startedAt.uptimeNanoseconds) / 1_000_000
      logger.log(
        level: response.statusCode >= 500 ? .error : .debug,
        "HTTP response: \(method.rawValue, privacy: .public) \(path, privacy: .private), status=\(response.statusCode, privacy: .public), elapsed_ms=\(elapsed, privacy: .public)"
      )

      guard (200..<300).contains(response.statusCode) else {
        return .failure(HTTPError(statusCode: response.statusCode))
      }

      return .success(data)
    } catch {
      if error is CancellationError || (error as? URLError)?.code == .cancelled {
        logger.debug(
          "HTTP request cancelled: \(method.rawValue, privacy: .public) \(path, privacy: .private)"
        )
      } else {
        let errorType = String(reflecting: type(of: error))
        let code = (error as NSError).code
        logger.error(
          "HTTP request failed: \(method.rawValue, privacy: .public) \(path, privacy: .private), error=\(errorType, privacy: .public), code=\(code, privacy: .public)"
        )
      }
      throw error
    }
  }

  private func resolveAccessToken(_ authorization: APIAuthorization) async throws -> String? {
    switch authorization {
    case .none:
      return nil
    case .bearer(let token):
      return token
    case .device:
      guard let token = try await credentialStore.load() else {
        throw APIError.missingDeviceCredentials
      }
      return token
    }
  }

  private func buildURL(path: String, query: (any Encodable)?) throws -> URL {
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

    let items = try object.keys.sorted().compactMap { key -> URLQueryItem? in
      guard let value = object[key], !(value is NSNull) else { return nil }

      if let string = value as? String {
        return URLQueryItem(name: key, value: string)
      }

      if let number = value as? NSNumber {
        // JSONSerializationではBoolと数値がどちらもNSNumberに変換される。
        let string =
          CFGetTypeID(number) == CFBooleanGetTypeID()
          ? (number.boolValue ? "true" : "false")
          : number.stringValue
        return URLQueryItem(name: key, value: string)
      }

      // 配列やネストしたオブジェクトの表現形式は現時点では定義しない。
      throw APIError.invalidQuery
    }

    return items
  }
}
