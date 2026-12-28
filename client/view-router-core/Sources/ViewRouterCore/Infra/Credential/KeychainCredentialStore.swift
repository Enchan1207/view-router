import Dispatch
import Foundation
import OSLog
import Security

public nonisolated struct KeychainError: Error {
  public let status: OSStatus
}

public nonisolated final class KeychainCredentialStore: CredentialStore, @unchecked Sendable {
  private let service: String
  private let accessGroup: String
  private let logger: Logger
  private let queue = DispatchQueue(label: "me.enchan.view-router-client.keychain")

  public init(service: String, accessGroup: String, logger: Logger) {
    self.service = service
    self.accessGroup = accessGroup
    self.logger = logger
  }

  private var query: [String: Any] {
    [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccessGroup as String: accessGroup,
      kSecAttrAccount as String: "device-access-token"
    ]
  }

  public func load() async throws -> String? {
    try await run { [self] in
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
  }

  public func save(accessToken: String) async throws {
    try await run { [self] in
      guard !accessToken.isEmpty else {
        logger.error("Keychain save failed: status=\(errSecParam, privacy: .public)")
        throw KeychainError(status: errSecParam)
      }

      let attributes: [String: Any] = [
        kSecValueData as String: Data(accessToken.utf8),
        kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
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
  }

  public func delete() async throws {
    try await run { [self] in
      let status = SecItemDelete(query as CFDictionary)

      guard status == errSecSuccess || status == errSecItemNotFound else {
        logger.error("Keychain delete failed: status=\(status, privacy: .public)")
        throw KeychainError(status: status)
      }
    }
  }

  // Securityの同期APIは専用の直列キューで実行する。
  private func run<Value: Sendable>(
    _ operation: @escaping @Sendable () throws -> Value
  ) async throws -> Value {
    try await withCheckedThrowingContinuation { continuation in
      queue.async {
        continuation.resume(with: Result { try operation() })
      }
    }
  }
}
