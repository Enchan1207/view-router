import Foundation

public enum ClientConfiguration {
  public static let apiBaseURL = URL(string: "https://api.view-router.enchan.me")!

  public static var credentialAccessGroup: String {
    guard let group = Bundle.main.object(forInfoDictionaryKey: "CredentialAccessGroup") as? String,
      !group.isEmpty, !group.contains("$(")
    else {
      preconditionFailure("CredentialAccessGroup must be configured in Info.plist")
    }
    return group
  }
}
