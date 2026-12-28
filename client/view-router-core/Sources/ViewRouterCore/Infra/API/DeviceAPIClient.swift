public enum DeviceAPIError: Error {
  case missingCredentials
}

@MainActor
public struct DeviceAPIClient {
  private let api: APIClient
  private let credential: @MainActor () async throws -> String
  private let onUnauthorized: @MainActor (String) async -> Void

  public init(
    api: APIClient,
    credential: @escaping @MainActor () async throws -> String,
    onUnauthorized: @escaping @MainActor (String) async -> Void
  ) {
    self.api = api
    self.credential = credential
    self.onUnauthorized = onUnauthorized
  }

  public func request<Response: Decodable>(
    path: String,
    method: HTTPMethod,
    query: (any Encodable)? = nil,
    body: (any Encodable)? = nil,
    response: Response.Type
  ) async throws -> Result<Response, HTTPError> {
    let token = try await credential()
    let result = try await api.request(
      path: path, method: method, authorization: .bearer(token),
      query: query, body: body, response: response
    )
    if case .failure(let error) = result, error.statusCode == 401 {
      await onUnauthorized(token)
    }
    return result
  }

  public func request(
    path: String,
    method: HTTPMethod,
    query: (any Encodable)? = nil,
    body: (any Encodable)? = nil
  ) async throws -> Result<Void, HTTPError> {
    let token = try await credential()
    let result = try await api.request(
      path: path, method: method, authorization: .bearer(token),
      query: query, body: body
    )
    if case .failure(let error) = result, error.statusCode == 401 {
      await onUnauthorized(token)
    }
    return result
  }
}
