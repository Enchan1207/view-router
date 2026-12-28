enum DeviceAPIError: Error {
  case missingCredentials
}

@MainActor
struct DeviceAPIClient {
  let api: APIClient
  let credential: @MainActor () async throws -> String
  let onUnauthorized: @MainActor (String) async -> Void

  func request<Response: Decodable>(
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

  func request(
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
