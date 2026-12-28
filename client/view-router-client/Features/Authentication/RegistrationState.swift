import ViewRouterCore

enum RegistrationRecovery {
  case completeRegistration(PendingRegistration)
  case saveCredentials(DeviceCredentials)
}

enum RegistrationState {
  case idle
  case starting
  case waiting(PendingRegistration)
  case completing
  case invalid
  case startFailed
  case failed(RegistrationRecovery)
}
