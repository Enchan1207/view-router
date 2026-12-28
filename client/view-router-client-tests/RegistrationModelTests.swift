import Foundation
import ViewRouterCore
import XCTest

@MainActor
final class RegistrationModelTests: XCTestCase {
  func testStartWaitsForApprovalAndIgnoresDuplicateStart() async {
    let store = RegistrationStoreStub()
    let model = RegistrationModel(
      registrationStore: store, establishSession: { _ in }, logger: testLogger)
    XCTAssertNil(model.pollingToken)
    await model.start()
    await model.start()
    guard case .waiting(let registration) = model.state else { return XCTFail("Expected waiting") }
    XCTAssertEqual(registration.code, "123456")
    XCTAssertEqual(model.pollingToken, "registration")
    XCTAssertEqual(store.startCount, 1)
    model.cancel()
    guard case .idle = model.state else { return XCTFail("Expected idle") }
    XCTAssertNil(model.pollingToken)
  }

  func testFailedStartCanRetry() async {
    let store = RegistrationStoreStub()
    store.startFails = true
    let model = RegistrationModel(
      registrationStore: store, establishSession: { _ in }, logger: testLogger)
    await model.start()
    guard case .startFailed = model.state else { return XCTFail("Expected start failure") }
    store.startFails = false
    await model.start()
    XCTAssertEqual(model.pollingToken, "registration")
    XCTAssertEqual(store.startCount, 2)
  }

  func testApprovalCompletesRegistrationAndEstablishesSession() async {
    let store = RegistrationStoreStub()
    let established = expectation(description: "Session established")
    var received: DeviceCredentials?
    let model = RegistrationModel(
      registrationStore: store,
      establishSession: {
        received = $0
        established.fulfill()
      }, logger: testLogger)
    await model.start()
    await model.poll()
    await fulfillment(of: [established], timeout: 1)
    XCTAssertEqual(store.completedTokens, ["registration"])
    XCTAssertEqual(received?.deviceId, "device")
    XCTAssertEqual(received?.accessToken, "access-token")
    XCTAssertNil(model.pollingToken)
  }

  func testInvalidRegistrationStopsPollingWithoutCompleting() async {
    let store = RegistrationStoreStub()
    store.status = { _ in throw RegistrationStoreError.invalidRegistration }
    let model = RegistrationModel(
      registrationStore: store, establishSession: { _ in XCTFail("Must not establish") },
      logger: testLogger)
    await model.start()
    await model.poll()
    guard case .invalid = model.state else { return XCTFail("Expected invalid registration") }
    XCTAssertNil(model.pollingToken)
    XCTAssertFalse(model.pollingUnavailable)
    XCTAssertTrue(store.completedTokens.isEmpty)
    await model.start()
    XCTAssertEqual(model.pollingToken, "registration")
  }

  func testExpiredRegistrationBecomesInvalidWhenPollingUnavailable() async {
    let store = RegistrationStoreStub()
    store.registration = PendingRegistration(
      token: "expired", code: "123456", expiresAt: .distantPast)
    store.status = { _ in throw TestFailure.unavailable }
    let model = RegistrationModel(
      registrationStore: store, establishSession: { _ in }, logger: testLogger)
    await model.start()
    await model.poll()
    guard case .invalid = model.state else { return XCTFail("Expected expiry") }
    XCTAssertFalse(model.pollingUnavailable)
    XCTAssertTrue(store.completedTokens.isEmpty)
  }

  func testCancellationIgnoresLateApproval() async {
    let store = RegistrationStoreStub()
    let request = SuspendedRequest<RegistrationStatus>()
    store.status = { _ in try await request.wait() }
    let model = RegistrationModel(
      registrationStore: store, establishSession: { _ in XCTFail("Must not establish") },
      logger: testLogger)
    await model.start()
    let poll = Task { await model.poll() }
    await fulfillment(of: [request.started], timeout: 1)
    model.cancel()
    request.resolve(.success(.approved))
    await poll.value
    guard case .idle = model.state else { return XCTFail("Expected idle") }
    XCTAssertTrue(store.completedTokens.isEmpty)
  }

  func testCancelledPollingTaskIgnoresLateApproval() async {
    let store = RegistrationStoreStub()
    let request = SuspendedRequest<RegistrationStatus>()
    store.status = { _ in try await request.wait() }
    let model = RegistrationModel(
      registrationStore: store, establishSession: { _ in }, logger: testLogger)
    await model.start()
    let poll = Task { await model.poll() }
    await fulfillment(of: [request.started], timeout: 1)
    poll.cancel()
    request.resolve(.success(.approved))
    await poll.value
    XCTAssertEqual(model.pollingToken, "registration")
    XCTAssertFalse(model.pollingUnavailable)
    XCTAssertTrue(store.completedTokens.isEmpty)
  }

  func testCompletionFailureRetriesCompletionWithoutStartingNewRegistration() async {
    let store = RegistrationStoreStub()
    let request = SuspendedRequest<DeviceCredentials>()
    store.completion = { _ in try await request.wait() }
    let established = expectation(description: "Session established")
    let model = RegistrationModel(
      registrationStore: store, establishSession: { _ in established.fulfill() }, logger: testLogger
    )
    await model.start()
    await model.poll()
    await fulfillment(of: [request.started], timeout: 1)
    request.resolve(.failure(TestFailure.unavailable))
    await waitForCompletionFailure(model)
    store.completion = { _ in DeviceCredentials(deviceId: "device", accessToken: "retry") }
    await model.retry()
    await fulfillment(of: [established], timeout: 1)
    XCTAssertEqual(store.completedTokens, ["registration", "registration"])
    XCTAssertEqual(store.startCount, 1)
  }

  func testCredentialSaveFailureRetriesOnlySavingReceivedCredentials() async {
    let store = RegistrationStoreStub()
    let firstAttempt = expectation(description: "First save attempted")
    var tokens: [String] = []
    let model = RegistrationModel(
      registrationStore: store,
      establishSession: {
        tokens.append($0.accessToken)
        if tokens.count == 1 {
          firstAttempt.fulfill()
          throw TestFailure.unavailable
        }
      }, logger: testLogger)
    await model.start()
    await model.poll()
    await fulfillment(of: [firstAttempt], timeout: 1)
    guard case .failed(.saveCredentials) = model.state else {
      return XCTFail("Expected save recovery")
    }
    await model.retry()
    XCTAssertEqual(tokens, ["access-token", "access-token"])
    XCTAssertEqual(store.completedTokens, ["registration"])
    XCTAssertEqual(store.startCount, 1)
  }

  func testCompletionRejectionRequiresNewRegistration() async {
    let store = RegistrationStoreStub()
    store.completion = { _ in throw RegistrationStoreError.invalidRegistration }
    let model = RegistrationModel(
      registrationStore: store, establishSession: { _ in XCTFail("Must not establish") },
      logger: testLogger)
    await model.start()
    await model.poll()
    let invalid = XCTNSPredicateExpectation(
      predicate: NSPredicate { _, _ in
        if case .invalid = model.state { return true }
        return false
      }, object: nil)
    await fulfillment(of: [invalid], timeout: 3)
    await model.retry()
    XCTAssertEqual(store.completedTokens, ["registration"])
    await model.start()
    XCTAssertEqual(store.startCount, 2)
    XCTAssertEqual(model.pollingToken, "registration")
  }

  func testApprovedRegistrationCompletesEvenWhenLocalExpiryHasPassed() async {
    let store = RegistrationStoreStub()
    store.registration = PendingRegistration(
      token: "approved", code: "123456", expiresAt: .distantPast)
    let established = expectation(description: "Session established")
    let model = RegistrationModel(
      registrationStore: store, establishSession: { _ in established.fulfill() }, logger: testLogger
    )
    await model.start()
    await model.poll()
    await fulfillment(of: [established], timeout: 1)
    XCTAssertEqual(store.completedTokens, ["approved"])
  }

  func testCompletionContinuesAfterPollingTaskIsCancelled() async {
    let store = RegistrationStoreStub()
    let request = SuspendedRequest<DeviceCredentials>()
    var completionWasCancelled = false
    store.completion = { _ in
      let credentials = try await request.wait()
      completionWasCancelled = Task.isCancelled
      return credentials
    }
    let established = expectation(description: "Session established")
    let model = RegistrationModel(
      registrationStore: store, establishSession: { _ in established.fulfill() }, logger: testLogger
    )
    await model.start()
    let poll = Task { await model.poll() }
    await fulfillment(of: [request.started], timeout: 1)
    poll.cancel()
    request.resolve(.success(DeviceCredentials(deviceId: "device", accessToken: "approved")))
    await poll.value
    await fulfillment(of: [established], timeout: 1)
    XCTAssertFalse(completionWasCancelled)
    XCTAssertEqual(store.completedTokens, ["registration"])
  }

  private func waitForCompletionFailure(_ model: RegistrationModel) async {
    let failed = XCTNSPredicateExpectation(
      predicate: NSPredicate { _, _ in
        if case .failed(.completeRegistration) = model.state { return true }
        return false
      }, object: nil)
    await fulfillment(of: [failed], timeout: 3)
  }
}
