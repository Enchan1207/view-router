import Foundation

public struct Device {
  public let id: String
  public let createdAt: Date
  public let apnsTokenRegistered: Bool

  public init(id: String, createdAt: Date, apnsTokenRegistered: Bool) {
    self.id = id
    self.createdAt = createdAt
    self.apnsTokenRegistered = apnsTokenRegistered
  }
}
