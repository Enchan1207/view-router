import Foundation

public struct PendingRegistration {
  public let token: String
  public let code: String
  public let expiresAt: Date

  public init(token: String, code: String, expiresAt: Date) {
    self.token = token
    self.code = code
    self.expiresAt = expiresAt
  }
}
