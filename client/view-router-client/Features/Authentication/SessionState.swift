import ViewRouterCore

enum SessionState {
  case checking
  case unregistered
  case registered(Device)
  case unavailable
}
