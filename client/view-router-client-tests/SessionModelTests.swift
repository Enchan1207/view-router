import ViewRouterCore
import XCTest

@MainActor
final class SessionModelTests: XCTestCase {
  func testNoCredentialsShowsRegistrationWithoutCallingDeviceAPI() async {
    let session = DeviceSession(credentialStore: CredentialStoreStub(), logger: testLogger)
    let store = DeviceStoreStub()
    let model = SessionModel(session: session, deviceStore: store, logger: testLogger)
    await model.restore()
    guard case .unregistered = model.state else { return XCTFail("Expected registration") }
    XCTAssertEqual(store.getCount, 0)
    XCTAssertThrowsError(try session.credential())
  }

  func testSavedCredentialsRestoreDevice() async throws {
    let session = DeviceSession(
      credentialStore: CredentialStoreStub(token: "saved"), logger: testLogger)
    let model = SessionModel(session: session, deviceStore: DeviceStoreStub(), logger: testLogger)
    await model.restore()
    guard case .registered(let device) = model.state else { return XCTFail("Expected device") }
    XCTAssertEqual(device.id, "device")
    XCTAssertEqual(try session.credential(), "saved")
  }

  func testCredentialReadFailureIsUnavailableRatherThanUnregistered() async {
    let session = DeviceSession(
      credentialStore: CredentialStoreStub(loadFails: true), logger: testLogger)
    let store = DeviceStoreStub()
    let model = SessionModel(session: session, deviceStore: store, logger: testLogger)
    await model.restore()
    guard case .unavailable = model.state else { return XCTFail("Expected unavailable") }
    XCTAssertEqual(store.getCount, 0)
  }

  func testDeviceAPIFailurePreservesCredentialsAndAllowsRetry() async throws {
    let session = DeviceSession(
      credentialStore: CredentialStoreStub(token: "saved"), logger: testLogger)
    let store = DeviceStoreStub()
    store.response = { throw TestFailure.unavailable }
    let model = SessionModel(session: session, deviceStore: store, logger: testLogger)
    await model.restore()
    guard case .unavailable = model.state else { return XCTFail("Expected unavailable") }
    XCTAssertEqual(try session.credential(), "saved")
    store.response = { Device(id: "recovered", createdAt: .distantPast, apnsTokenRegistered: true) }
    await model.restore()
    guard case .registered(let device) = model.state else { return XCTFail("Expected recovery") }
    XCTAssertEqual(device.id, "recovered")
  }

  func testEstablishSavesCredentialsAndRestoresDevice() async throws {
    let credentials = CredentialStoreStub()
    let session = DeviceSession(credentialStore: credentials, logger: testLogger)
    let model = SessionModel(session: session, deviceStore: DeviceStoreStub(), logger: testLogger)
    try await model.establish(
      credentials: DeviceCredentials(deviceId: "device", accessToken: "new"))
    let saved = try await credentials.load()
    XCTAssertEqual(saved, "new")
    XCTAssertEqual(try session.credential(), "new")
    guard case .registered = model.state else { return XCTFail("Expected device") }
  }

  func testFailedCredentialSavePropagatesWithoutCallingDeviceAPI() async {
    let session = DeviceSession(
      credentialStore: CredentialStoreStub(saveFails: true), logger: testLogger)
    let store = DeviceStoreStub()
    let model = SessionModel(session: session, deviceStore: store, logger: testLogger)
    do {
      try await model.establish(
        credentials: DeviceCredentials(deviceId: "device", accessToken: "new"))
      XCTFail("Expected save failure")
    } catch {
      XCTAssertTrue(error is TestFailure)
    }
    XCTAssertEqual(store.getCount, 0)
    XCTAssertThrowsError(try session.credential())
  }

  func testInvalidationDuringRestoreCannotBeOverwrittenByOldResponse() async throws {
    let credentials = CredentialStoreStub(token: "old")
    let session = DeviceSession(credentialStore: credentials, logger: testLogger)
    let store = DeviceStoreStub()
    let request = SuspendedRequest<Device>()
    store.response = { try await request.wait() }
    let model = SessionModel(session: session, deviceStore: store, logger: testLogger)
    let restore = Task { await model.restore() }
    await fulfillment(of: [request.started], timeout: 1)
    await model.restore()
    XCTAssertEqual(store.getCount, 1)
    await session.invalidate("old")
    request.resolve(
      .success(Device(id: "old", createdAt: .distantPast, apnsTokenRegistered: false)))
    await restore.value
    guard case .unregistered = model.state else { return XCTFail("Expected registration") }
    XCTAssertThrowsError(try session.credential())
    let saved = try await credentials.load()
    XCTAssertNil(saved)
  }

  func testRejectionOfOldTokenDoesNotRemoveNewCredentials() async throws {
    let credentials = CredentialStoreStub(token: "old")
    let session = DeviceSession(credentialStore: credentials, logger: testLogger)
    _ = try await session.load()
    try await session.save(DeviceCredentials(deviceId: "device", accessToken: "new"))
    await session.invalidate("old")
    XCTAssertEqual(try session.credential(), "new")
    let saved = try await credentials.load()
    let deletions = await credentials.deleteCount
    XCTAssertEqual(saved, "new")
    XCTAssertEqual(deletions, 0)
  }

  func testCredentialDeletionFailureShowsUnavailableAndStopsUsingRejectedToken() async throws {
    let session = DeviceSession(
      credentialStore: CredentialStoreStub(token: "rejected", deleteFails: true), logger: testLogger
    )
    _ = try await session.load()
    await session.invalidate("rejected")
    guard case .unavailable = session.state else { return XCTFail("Expected unavailable") }
    XCTAssertThrowsError(try session.credential())
  }
}
