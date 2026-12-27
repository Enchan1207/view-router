//
//  PushNotificationService.swift
//  view-router-client
//
//  Created by enchantcode on 2026/12/07.
//

import UIKit
import UserNotifications

@MainActor
final class PushNotificationService {
  func requestAuthorization() async throws -> Bool {
    try await UNUserNotificationCenter.current()
      .requestAuthorization(options: [.alert, .badge, .sound])
  }

  func register() {
    UIApplication.shared.registerForRemoteNotifications()
  }

  func didRegister(deviceToken: Data) {
    // TODO: routerの端末登録APIへ送信
  }

  func didFailToRegister(error: Error) {
    // TODO: 通知登録フローの失敗処理
  }
}
