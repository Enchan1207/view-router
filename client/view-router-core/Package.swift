// swift-tools-version: 6.2
import PackageDescription

let package = Package(
  name: "view-router-core",
  platforms: [.iOS(.v18)],
  products: [
    .library(name: "ViewRouterCore", targets: ["ViewRouterCore"])
  ],
  targets: [
    .target(
      name: "ViewRouterCore",
      swiftSettings: [
        .defaultIsolation(MainActor.self),
        .enableUpcomingFeature("DisableOutwardActorInference"),
        .enableUpcomingFeature("GlobalActorIsolatedTypesUsability"),
        .enableUpcomingFeature("InferIsolatedConformances"),
        .enableUpcomingFeature("InferSendableFromCaptures"),
        .enableUpcomingFeature("MemberImportVisibility"),
        .enableUpcomingFeature("NonisolatedNonsendingByDefault")
      ]
    )
  ],
  swiftLanguageModes: [.v5]
)
