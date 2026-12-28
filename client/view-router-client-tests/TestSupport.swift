import Foundation
import OSLog
import ViewRouterCore
import XCTest

let testLogger = Logger(subsystem: "tests", category: "client-models")

enum TestFailure: Error { case unavailable }

// Explicitly release suspended requests to test interleavings without timing-dependent sleeps.
@MainActor
final class SuspendedRequest<Value> {
  let started = XCTestExpectation(description: "Request started")
  private var continuation: CheckedContinuation<Value, Error>?

  func wait() async throws -> Value {
    try await withCheckedThrowingContinuation {
      continuation = $0
      started.fulfill()
    }
  }

  func resolve(_ result: Result<Value, Error>) {
    continuation?.resume(with: result)
    continuation = nil
  }
}

@MainActor
final class TransactionStoreStub: TransactionStore {
  var cursors: [String?] = []
  var response: (String?) async throws -> TransactionPage = { _ in
    throw TestFailure.unavailable
  }

  func get(id: String) async throws -> Transaction { throw TestFailure.unavailable }

  func list(cursor: String?) async throws -> TransactionPage {
    cursors.append(cursor)
    return try await response(cursor)
  }
}

actor CredentialStoreStub: CredentialStore {
  private var token: String?
  private let loadFails: Bool
  private let saveFails: Bool
  private let deleteFails: Bool
  private(set) var deleteCount = 0

  init(
    token: String? = nil, loadFails: Bool = false,
    saveFails: Bool = false, deleteFails: Bool = false
  ) {
    self.token = token
    self.loadFails = loadFails
    self.saveFails = saveFails
    self.deleteFails = deleteFails
  }

  func load() async throws -> String? {
    if loadFails { throw TestFailure.unavailable }
    return token
  }

  func save(accessToken: String) async throws {
    if saveFails { throw TestFailure.unavailable }
    token = accessToken
  }

  func delete() async throws {
    deleteCount += 1
    if deleteFails { throw TestFailure.unavailable }
    token = nil
  }
}

@MainActor
final class DeviceStoreStub: DeviceStore {
  var getCount = 0
  var response: () async throws -> Device = {
    Device(id: "device", createdAt: .distantPast, apnsTokenRegistered: false)
  }

  func get() async throws -> Device {
    getCount += 1
    return try await response()
  }

  func putAPNsToken(apnsToken: String) async throws {}
}

@MainActor
final class RegistrationStoreStub: RegistrationStore {
  var registration = PendingRegistration(
    token: "registration", code: "123456", expiresAt: .distantFuture)
  var startFails = false
  var status: (String) async throws -> RegistrationStatus = { _ in .approved }
  var completion: (String) async throws -> DeviceCredentials = { _ in
    DeviceCredentials(deviceId: "device", accessToken: "access-token")
  }
  var startCount = 0
  var completedTokens: [String] = []

  func start() async throws -> PendingRegistration {
    startCount += 1
    if startFails { throw TestFailure.unavailable }
    return registration
  }

  func get(token: String) async throws -> RegistrationStatus { try await status(token) }

  func complete(token: String) async throws -> DeviceCredentials {
    completedTokens.append(token)
    return try await completion(token)
  }
}
