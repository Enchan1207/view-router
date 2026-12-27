// デバイス認証付きリクエストの認証情報と失効処理をまとめる。
enum DeviceAPIError: Error {
  case missingCredentials
}

@MainActor
struct DeviceAPIClient {
  let api: APIClient
  let session: DeviceSession

  func request<Response: Decodable>(
    path: String,
    method: HTTPMethod,
    query: (any Encodable)? = nil,
    body: (any Encodable)? = nil,
    response: Response.Type
  ) async throws -> Result<Response, HTTPError> {
    let token = try session.credential()
    let result = try await api.request(
      path: path, method: method, authorization: .bearer(token),
      query: query, body: body, response: response
    )
    if case .failure(let error) = result, error.statusCode == 401 {
      await session.invalidate(token)
    }
    return result
  }

  func request(
    path: String,
    method: HTTPMethod,
    query: (any Encodable)? = nil,
    body: (any Encodable)? = nil
  ) async throws -> Result<Void, HTTPError> {
    let token = try session.credential()
    let result = try await api.request(
      path: path, method: method, authorization: .bearer(token),
      query: query, body: body
    )
    if case .failure(let error) = result, error.statusCode == 401 {
      await session.invalidate(token)
    }
    return result
  }
}
