import Foundation
import ViewRouterCore
import XCTest

@MainActor
final class TransactionListModelTests: XCTestCase {
  private func page(_ ids: [String], next: String? = nil) -> TransactionPage {
    TransactionPage(
      items: ids.map { Transaction(id: $0, usedAt: .distantPast, amount: 100, merchantName: "店舗") },
      nextCursor: next)
  }

  func testRefreshReplacesListAndPagination() async {
    let store = TransactionStoreStub()
    let model = TransactionListModel(store: store)
    XCTAssertFalse(model.hasLoaded)
    store.response = { _ in self.page(["old"], next: "old-cursor") }
    await model.refresh()
    store.response = { _ in self.page(["new"]) }
    await model.refresh()
    XCTAssertEqual(model.items.map(\.id), ["new"])
    XCTAssertNil(model.nextCursor)
    XCTAssertTrue(model.hasLoaded)
    XCTAssertFalse(model.isRefreshing)
    XCTAssertTrue(store.cursors.allSatisfy { $0 == nil })
  }

  func testFailedInitialRefreshCanBeRetriedWithEmptyResult() async {
    let store = TransactionStoreStub()
    let model = TransactionListModel(store: store)
    await model.refresh()
    XCTAssertTrue(model.refreshFailed)
    XCTAssertFalse(model.hasLoaded)
    XCTAssertFalse(model.isRefreshing)
    store.response = { _ in self.page([]) }
    await model.refresh()
    XCTAssertTrue(model.hasLoaded)
    XCTAssertFalse(model.refreshFailed)
    XCTAssertTrue(model.items.isEmpty)
  }

  func testRefreshFailurePreservesDisplayedItemsAndCursor() async {
    let store = TransactionStoreStub()
    let model = TransactionListModel(store: store)
    store.response = { _ in self.page(["existing"], next: "next") }
    await model.refresh()
    store.response = { _ in throw TestFailure.unavailable }
    await model.refresh()
    XCTAssertEqual(model.items.map(\.id), ["existing"])
    XCTAssertEqual(model.nextCursor, "next")
    XCTAssertTrue(model.hasLoaded)
    XCTAssertTrue(model.refreshFailed)
  }

  func testPaginationDeduplicatesAndStopsAtLastPage() async {
    let store = TransactionStoreStub()
    let model = TransactionListModel(store: store)
    await model.loadMore()
    XCTAssertTrue(store.cursors.isEmpty)
    store.response = { _ in self.page(["first"], next: "next") }
    await model.refresh()
    store.response = { _ in self.page(["first", "second"]) }
    await model.loadMore()
    await model.loadMore()
    XCTAssertEqual(model.items.map(\.id), ["first", "second"])
    XCTAssertEqual(store.cursors.count, 2)
    XCTAssertEqual(store.cursors.last!, "next")
    XCTAssertNil(model.nextCursor)
    XCTAssertFalse(model.isLoadingMore)
  }

  func testFailedPaginationCanRetrySameCursor() async {
    let store = TransactionStoreStub()
    let model = TransactionListModel(store: store)
    store.response = { _ in self.page(["first"], next: "next") }
    await model.refresh()
    store.response = { _ in throw TestFailure.unavailable }
    await model.loadMore()
    XCTAssertTrue(model.loadMoreFailed)
    XCTAssertFalse(model.isLoadingMore)
    XCTAssertEqual(model.items.map(\.id), ["first"])
    XCTAssertEqual(model.nextCursor, "next")
    store.response = { _ in self.page(["second"]) }
    await model.loadMore()
    XCTAssertFalse(model.loadMoreFailed)
    XCTAssertEqual(model.items.map(\.id), ["first", "second"])
    XCTAssertEqual(store.cursors.compactMap { $0 }, ["next", "next"])
  }

  func testDuplicateRefreshAndLoadMoreAreIgnoredDuringRefresh() async {
    let store = TransactionStoreStub()
    let model = TransactionListModel(store: store)
    let request = SuspendedRequest<TransactionPage>()
    store.response = { _ in try await request.wait() }
    let refresh = Task { await model.refresh() }
    await fulfillment(of: [request.started], timeout: 1)
    XCTAssertTrue(model.isRefreshing)
    await model.refresh()
    await model.loadMore()
    XCTAssertEqual(store.cursors.count, 1)
    request.resolve(.success(page(["first"])))
    await refresh.value
  }

  func testRefreshDiscardsOlderPaginationResult() async {
    let store = TransactionStoreStub()
    let model = TransactionListModel(store: store)
    store.response = { _ in self.page(["old"], next: "next") }
    await model.refresh()
    let request = SuspendedRequest<TransactionPage>()
    store.response = { _ in try await request.wait() }
    let loadMore = Task { await model.loadMore() }
    await fulfillment(of: [request.started], timeout: 1)
    await model.loadMore()
    XCTAssertEqual(store.cursors.count, 2)
    store.response = { _ in self.page(["fresh"], next: "fresh-cursor") }
    await model.refresh()
    request.resolve(.success(page(["stale"])))
    await loadMore.value
    XCTAssertEqual(model.items.map(\.id), ["fresh"])
    XCTAssertEqual(model.nextCursor, "fresh-cursor")
    XCTAssertFalse(model.isLoadingMore)
    XCTAssertFalse(model.loadMoreFailed)
  }

  func testCancelledRefreshDoesNotPublishResultsOrFailure() async {
    let store = TransactionStoreStub()
    let model = TransactionListModel(store: store)
    let request = SuspendedRequest<TransactionPage>()
    store.response = { _ in try await request.wait() }
    let refresh = Task { await model.refresh() }
    await fulfillment(of: [request.started], timeout: 1)
    refresh.cancel()
    request.resolve(.success(page(["cancelled"])))
    await refresh.value
    XCTAssertTrue(model.items.isEmpty)
    XCTAssertFalse(model.hasLoaded)
    XCTAssertFalse(model.refreshFailed)
    XCTAssertFalse(model.isRefreshing)
  }
}
