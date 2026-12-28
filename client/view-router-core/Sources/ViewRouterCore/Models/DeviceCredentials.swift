public struct DeviceCredentials {
  public let deviceId: String
  public let accessToken: String

  public init(deviceId: String, accessToken: String) {
    self.deviceId = deviceId
    self.accessToken = accessToken
  }
}
