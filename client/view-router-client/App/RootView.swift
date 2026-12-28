import OSLog
import SwiftUI
import ViewRouterCore

struct RootView: View {
  @Environment(SessionModel.self) private var session
  let registrationStore: any RegistrationStore
  let registrationLogger: Logger
  let transactionStore: any TransactionStore
  let deviceStore: any DeviceStore
  let pushNotificationService: PushNotificationService

  var body: some View {
    ZStack {
      switch session.state {
      case .checking:
        ProgressView("端末登録を確認しています")

      case .unregistered:
        RegistrationView(
          model: RegistrationModel(
            registrationStore: registrationStore,
            establishSession: session.establish,
            logger: registrationLogger
          ))

      case .registered:
        TransactionListView(model: TransactionListModel(store: transactionStore))
          .task {
            await pushNotificationService.register(deviceStore: deviceStore)
          }

      case .unavailable:
        ContentUnavailableView {
          Label("端末登録を確認できません", systemImage: "exclamationmark.triangle")
        } description: {
          Text("通信環境などを確認して再試行してください。")
        } actions: {
          Button("再試行") {
            Task {
              await session.restore()
            }
          }
          .buttonStyle(.borderedProminent)
        }
      }
    }
    .task {
      await session.restore()
    }
  }
}
