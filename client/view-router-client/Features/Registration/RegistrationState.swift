enum RegistrationState {
    case idle
    case starting
    case waiting(PendingRegistration)
    case completing
    case invalid
    case startFailed
    case completionFailed(PendingRegistration)
    case storageFailed(DeviceCredentials)
}
