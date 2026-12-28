import SwiftUI
import ViewRouterCore

struct TransactionListView: View {
  @Environment(\.scenePhase) private var scenePhase
  @State private var model: TransactionListModel

  init(model: TransactionListModel) {
    _model = State(initialValue: model)
  }

  private var sections: [(date: Date, items: [ViewRouterCore.Transaction])] {
    let grouped = Dictionary(grouping: model.items) {
      Calendar.current.startOfDay(for: $0.usedAt)
    }
    return grouped.keys.sorted(by: >).map { (date: $0, items: grouped[$0] ?? []) }
  }

  var body: some View {
    NavigationStack {
      Group {
        if !model.hasLoaded && !model.refreshFailed {
          ProgressView("利用履歴を読み込んでいます")
        } else if !model.hasLoaded {
          ContentUnavailableView {
            Label("利用履歴を取得できません", systemImage: "exclamationmark.triangle")
          } description: {
            Text("通信環境などを確認して再試行してください。")
          } actions: {
            Button("再試行") {
              Task { await model.refresh() }
            }
            .buttonStyle(.borderedProminent)
          }
        } else {
          history
        }
      }
      .navigationTitle("利用履歴")
    }
    .task(id: scenePhase) {
      guard scenePhase == .active else { return }
      await model.refresh()
    }
  }

  private var history: some View {
    List {
      if model.refreshFailed {
        Section {
          Label("更新できませんでした。もう一度お試しください。", systemImage: "exclamationmark.triangle")
            .foregroundStyle(.secondary)
        }
      }

      if model.items.isEmpty {
        ContentUnavailableView("利用履歴はありません", systemImage: "tray")
          .listRowBackground(Color.clear)
      } else {
        ForEach(sections, id: \.date) { section in
          Section {
            ForEach(section.items) { transaction in
              HStack {
                VStack(alignment: .leading, spacing: 4) {
                  Text(transaction.merchantName)
                  Text(transaction.usedAt, format: .dateTime.hour().minute())
                    .font(.caption)
                    .foregroundStyle(.secondary)
                }
                Spacer()
                Text(transaction.amount, format: .currency(code: "JPY"))
                  .monospacedDigit()
              }
              .task(id: transaction.id) {
                guard transaction.id == model.items.last?.id, !model.loadMoreFailed else { return }
                await model.loadMore()
              }
            }
          } header: {
            Text(section.date, format: .dateTime.year().month().day().weekday())
          }
        }
      }

      if model.isLoadingMore {
        HStack {
          Spacer()
          ProgressView()
          Spacer()
        }
      } else if model.nextCursor != nil {
        Button(model.loadMoreFailed ? "続きを再読み込み" : "続きを読み込む") {
          Task { await model.loadMore() }
        }
      }
    }
    .refreshable { await model.refresh() }
  }
}
