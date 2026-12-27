import SwiftUI

struct RootView: View {
    @Environment(SessionModel.self) private var session
    let api: APIClient

    var body: some View {
        ZStack {
            switch session.state {
            case .checking:
                ProgressView("端末登録を確認しています")

            case .unregistered:
                RegistrationView(model: RegistrationModel(
                    startRegistration: api.startRegistration,
                    getRegistration: api.getRegistration,
                    completeRegistration: api.completeRegistration,
                    establishSession: session.establish
                ))

            case .registered(let device):
                // 利用履歴画面を実装するまでの仮画面。
                VStack(spacing: 16) {
                    Image(systemName: "checkmark.circle")
                        .font(.largeTitle)
                        .foregroundStyle(.green)

                    Text("デバイス登録完了")
                        .font(.title2.bold())

                    Text(device.id)
                        .font(.footnote.monospaced())
                        .foregroundStyle(.secondary)
                        .textSelection(.enabled)
                }
                .padding()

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
