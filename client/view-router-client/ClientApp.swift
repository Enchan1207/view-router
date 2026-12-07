//
//  ClientApp.swift
//  view-router-client
//
//  Created by enchantcode on 2026/12/07.
//

import SwiftUI

@main
struct ClientApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self)
    private var appDelegate
    
    var body: some Scene {
        WindowGroup {
            ContentView()
                .task {
                    let service = appDelegate.pushNotificationService
                    
                    service.register()
                    
                    do {
                        _ = try await service.requestAuthorization()
                    } catch {
                        print(error)
                    }
                }
        }
    }
}
