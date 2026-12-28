import Foundation
import OSLog
import ViewRouterCore
import XCTest

@MainActor
final class APITransactionStoreTests: XCTestCase {
  private let transactionID = "TRANSACTION_01ARZ3NDEKTSV4RRFFQ69G5FAV"

  private func makeStore(
    onUnauthorized: @escaping @MainActor @Sendable (String) async -> Void = { _ in }
  ) -> APITransactionStore {
    let configuration = URLSessionConfiguration.ephemeral
    configuration.protocolClasses = [TransactionURLProtocol.self]
    let api = APIClient(
      baseURL: URL(string: "https://example.invalid")!,
      logger: Logger(subsystem: "tests", category: "api"),
      session: URLSession(configuration: configuration)
    )
    return APITransactionStore(
      api: DeviceAPIClient(
        api: api, credential: { "test-token" }, onUnauthorized: onUnauthorized
      ))
  }

  func testGetUsesAuthenticationAndDecodesTransaction() async throws {
    let id = transactionID
    TransactionURLProtocol.handler = { request in
      XCTAssertEqual(request.url?.path, "/transactions/\(id)")
      XCTAssertEqual(request.httpMethod, "GET")
      XCTAssertEqual(request.value(forHTTPHeaderField: "Authorization"), "Bearer test-token")
      return (
        200,
        Data(
          """
          {"id":"\(id)","used_at":1700000000000,"amount":1234,
           "merchant_name":"テスト店舗","created_at":1700000001000}
          """.utf8)
      )
    }
    let transaction = try await makeStore().get(id: id)
    XCTAssertEqual(transaction.id, id)
    XCTAssertEqual(transaction.usedAt.timeIntervalSince1970, 1_700_000_000)
    XCTAssertEqual(transaction.amount, 1234)
    XCTAssertEqual(transaction.merchantName, "テスト店舗")
  }

  func testNotFoundPropagatesHTTPError() async {
    TransactionURLProtocol.handler = { _ in (404, Data()) }
    do {
      _ = try await makeStore().get(id: transactionID)
      XCTFail("Not found must fail")
    } catch {
      XCTAssertEqual((error as? HTTPError)?.statusCode, 404)
    }
  }

  func testUnauthorizedCallsInjectedPolicyAndPropagatesError() async {
    TransactionURLProtocol.handler = { _ in (401, Data()) }
    var rejectedToken: String?
    let store = makeStore { rejectedToken = $0 }
    do {
      _ = try await store.get(id: transactionID)
      XCTFail("Unauthorized must fail")
    } catch {
      XCTAssertEqual((error as? HTTPError)?.statusCode, 401)
      XCTAssertEqual(rejectedToken, "test-token")
    }
  }

  func testMalformedResponseFailsDecoding() async {
    TransactionURLProtocol.handler = { _ in (200, Data("{}".utf8)) }
    do {
      _ = try await makeStore().get(id: transactionID)
      XCTFail("Malformed transaction must fail")
    } catch {
      XCTAssertTrue(error is DecodingError)
    }
  }

  func testListStillDecodesSharedTransactionFields() async throws {
    let id = transactionID
    TransactionURLProtocol.handler = { request in
      XCTAssertEqual(request.url?.path, "/transactions")
      return (
        200,
        Data(
          """
          {"items":[{"id":"\(id)","used_at":1700000000000,"amount":100,
          "merchant_name":"店舗"}],"next_cursor":"next-page"}
          """.utf8)
      )
    }
    let page = try await makeStore().list(cursor: nil)
    XCTAssertEqual(page.items.first?.id, id)
    XCTAssertEqual(page.items.first?.amount, 100)
    XCTAssertEqual(page.nextCursor, "next-page")
  }
}

private class TransactionURLProtocol: URLProtocol {
  static var handler: ((URLRequest) -> (Int, Data))?

  override class func canInit(with request: URLRequest) -> Bool { true }
  override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

  override func startLoading() {
    guard let handler = Self.handler, let url = request.url else {
      client?.urlProtocol(self, didFailWithError: URLError(.badServerResponse))
      return
    }
    let (status, data) = handler(request)
    guard
      let response = HTTPURLResponse(
        url: url, statusCode: status, httpVersion: nil, headerFields: nil
      )
    else {
      client?.urlProtocol(self, didFailWithError: URLError(.badServerResponse))
      return
    }
    client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
    client?.urlProtocol(self, didLoad: data)
    client?.urlProtocolDidFinishLoading(self)
  }

  override func stopLoading() {}
}
