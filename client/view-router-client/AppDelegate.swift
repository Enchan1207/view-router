//
//  AppDelegate.swift
//  view-router-client
//
//  Created by enchantcode on 2026/12/07.
//

import Foundation
import UIKit

final class AppDelegate: NSObject, UIApplicationDelegate {
    let pushNotificationService = PushNotificationService()

    func application(
        _ application: UIApplication,
        didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data
    ) {
        pushNotificationService.didRegister(deviceToken: deviceToken)
    }

    func application(
        _ application: UIApplication,
        didFailToRegisterForRemoteNotificationsWithError error: Error
    ) {
        pushNotificationService.didFailToRegister(error: error)
    }
}
