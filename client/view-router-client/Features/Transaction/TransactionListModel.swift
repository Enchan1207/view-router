import Foundation
import Observation
import ViewRouterCore

@MainActor
@Observable
final class TransactionListModel {
  private(set) var items: [Transaction] = []
  private(set) var hasLoaded = false
  private(set) var isRefreshing = false
  private(set) var isLoadingMore = false
  private(set) var refreshFailed = false
  private(set) var loadMoreFailed = false
  private(set) var nextCursor: String?

  private let store: any TransactionStore
  private var generation = 0

  init(store: any TransactionStore) {
    self.store = store
  }

  func refresh() async {
    guard !isRefreshing else { return }
    generation += 1
    let currentGeneration = generation
    isRefreshing = true
    isLoadingMore = false
    refreshFailed = false
    loadMoreFailed = false
    defer { isRefreshing = false }

    do {
      let page = try await store.list(cursor: nil)
      try Task.checkCancellation()
      guard currentGeneration == generation else { return }
      items = page.items
      nextCursor = page.nextCursor
      hasLoaded = true
    } catch {
      guard !Task.isCancelled, currentGeneration == generation else { return }
      refreshFailed = true
    }
  }

  func loadMore() async {
    guard hasLoaded, !isRefreshing, !isLoadingMore, let cursor = nextCursor else { return }
    let currentGeneration = generation
    isLoadingMore = true
    loadMoreFailed = false
    defer {
      if currentGeneration == generation { isLoadingMore = false }
    }

    do {
      let page = try await store.list(cursor: cursor)
      try Task.checkCancellation()
      guard currentGeneration == generation else { return }
      let existingIDs = Set(items.map(\.id))
      items.append(contentsOf: page.items.filter { !existingIDs.contains($0.id) })
      nextCursor = page.nextCursor
    } catch {
      guard !Task.isCancelled, currentGeneration == generation else { return }
      loadMoreFailed = true
    }
  }
}
