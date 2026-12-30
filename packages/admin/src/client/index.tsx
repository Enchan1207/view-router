import { mountRegistrationList } from './features/devices/registrations/list'
import { mountTransactionFilter } from './features/transactions/list'

export { mount } from './mount'

mountTransactionFilter()

mountRegistrationList()
