import Foundation

public struct APIDeviceStore: DeviceStore {
  private let api: DeviceAPIClient

  public init(api: DeviceAPIClient) {
    self.api = api
  }

  public func get() async throws -> Device {
    struct Response: Decodable {
      let id: String
      let createdAt: Date
      let apnsTokenRegistered: Bool

      enum CodingKeys: String, CodingKey {
        case id
        case createdAt = "created_at"
        case apnsTokenRegistered = "apns_token_registered"
      }
    }

    let result = try await api.request(
      path: "device",
      method: .get,
      response: Response.self
    )

    switch result {
    case .success(let response):
      return Device(
        id: response.id,
        createdAt: response.createdAt,
        apnsTokenRegistered: response.apnsTokenRegistered
      )
    case .failure(let error) where error.statusCode == 401:
      throw DeviceStoreError.unauthorized
    case .failure(let error):
      throw error
    }
  }

  public func putAPNsToken(apnsToken: String) async throws {
    struct Body: Encodable {
      let token: String
    }

    let result = try await api.request(
      path: "device/apns-token",
      method: .put,
      body: Body(token: apnsToken)
    )

    switch result {
    case .success:
      return
    case .failure(let error) where error.statusCode == 401:
      throw DeviceStoreError.unauthorized
    case .failure(let error):
      throw error
    }
  }
}
