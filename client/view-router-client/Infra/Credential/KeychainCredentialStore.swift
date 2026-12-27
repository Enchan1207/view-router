import Foundation
import OSLog
import Security

struct KeychainError: Error {
  let status: OSStatus
}

struct KeychainCredentialStore: CredentialStore {
  let service: String
  private let logger: Logger

  init(service: String, logger: Logger) {
    self.service = service
    self.logger = logger
  }

  private var query: [String: Any] {
    [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: "device-access-token",
    ]
  }

  func load() throws -> String? {
    var query = self.query
    query[kSecReturnData as String] = true
    query[kSecMatchLimit as String] = kSecMatchLimitOne

    var result: CFTypeRef?

    let status = SecItemCopyMatching(query as CFDictionary, &result)
    if status == errSecItemNotFound {
      return nil
    }

    guard status == errSecSuccess else {
      logger.error("Keychain load failed: status=\(status, privacy: .public)")
      throw KeychainError(status: status)
    }

    guard let data = result as? Data,
      let token = String(data: data, encoding: .utf8),
      !token.isEmpty
    else {
      logger.error("Keychain credential decode failed: status=\(errSecDecode, privacy: .public)")
      throw KeychainError(status: errSecDecode)
    }

    return token
  }

  func save(accessToken: String) throws {
    let attributes: [String: Any] = [
      kSecValueData as String: Data(accessToken.utf8),
      kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
    ]

    var status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)

    if status == errSecItemNotFound {
      let item = query.merging(attributes) { _, new in new }
      status = SecItemAdd(item as CFDictionary, nil)
    }

    guard status == errSecSuccess else {
      logger.error("Keychain save failed: status=\(status, privacy: .public)")
      throw KeychainError(status: status)
    }
  }

  func delete() throws {
    let status = SecItemDelete(query as CFDictionary)

    guard status == errSecSuccess || status == errSecItemNotFound else {
      logger.error("Keychain delete failed: status=\(status, privacy: .public)")
      throw KeychainError(status: status)
    }
  }
}
