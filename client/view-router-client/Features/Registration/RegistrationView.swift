import Foundation
import SwiftUI

struct RegistrationView: View {
    @Environment(\.scenePhase) private var scenePhase
    @State private var model: RegistrationModel

    init(api: APIClient, session: DeviceSession) {
        _model = State(initialValue: RegistrationModel(api: api, session: session))
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                Image(systemName: "iphone")
                    .font(.system(size: 48))
                    .foregroundStyle(.tint)

                Text("デバイス登録")
                    .font(.title.bold())

                content
            }
            .frame(maxWidth: 420)
            .frame(maxWidth: .infinity)
            .padding(24)
        }
        .defaultScrollAnchor(.center)
        .task(id: scenePhase == .active ? model.pollingToken : nil) {
            guard scenePhase == .active else { return }
            await model.poll()
        }
    }

    @ViewBuilder
    private var content: some View {
        switch model.state {
        case .idle:
            Text("この端末をVIEW-routerに接続します。")
                .foregroundStyle(.secondary)
            startButton

        case .starting:
            ProgressView("登録リクエストを作成しています")

        case .waiting(let registration):
            waitingContent(registration)

        case .completing:
            ProgressView("デバイス登録を完了しています")

        case .invalid:
            Text("登録リクエストが無効になりました。新しい登録を開始してください。")
                .foregroundStyle(.secondary)
            startButton

        case .startFailed:
            Text("登録を開始できませんでした。通信環境を確認してください。")
                .foregroundStyle(.secondary)
            startButton

        case .completionFailed:
            Text("登録完了を確認できませんでした。登録状態を再確認してください。")
                .foregroundStyle(.secondary)
            Button("再確認") {
                model.retryCompletion()
            }
            .buttonStyle(.borderedProminent)
            Button("キャンセル", role: .cancel) {
                model.cancel()
            }

        case .storageFailed:
            Text("認証情報を保存できませんでした。端末のロック状態などを確認して再試行してください。")
                .foregroundStyle(.secondary)
            Button("再試行") {
                Task {
                    await model.retryStorage()
                }
            }
            .buttonStyle(.borderedProminent)
        }
    }

    private var startButton: some View {
        Button("登録を開始") {
            Task {
                await model.start()
            }
        }
        .buttonStyle(.borderedProminent)
        .controlSize(.large)
    }

    private func waitingContent(_ registration: PendingRegistration) -> some View {
        VStack(spacing: 16) {
            Text("管理者に以下の登録コードを伝えてください。")
                .foregroundStyle(.secondary)

            Text(registration.code)
                .font(.system(.largeTitle, design: .monospaced).bold())
                .textSelection(.enabled)
                .accessibilityLabel("登録コード \(registration.code)")

            TimelineView(.periodic(from: .now, by: 1)) { context in
                let remaining = max(0, Int(registration.expiresAt.timeIntervalSince(context.date)))
                let formatted = String(format: "%02d:%02d", remaining / 60, remaining % 60)
                Text("残り \(formatted)")
                    .font(.subheadline.monospacedDigit())
                    .foregroundStyle(.secondary)
            }

            ProgressView("承認を待っています")

            if model.pollingUnavailable {
                Text("照会に失敗しました。再試行中です。")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }

            Button("キャンセル", role: .cancel) {
                model.cancel()
            }
        }
        .multilineTextAlignment(.center)
    }
}
