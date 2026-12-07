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
        let token = deviceToken
            .map { String(format: "%02x", $0) }
            .joined()

        // TODO: routerの端末登録APIへ送信
        print(token)
    }

    func didFailToRegister(error: Error) {
        print("APNs registration failed: \(error)")
    }
}
