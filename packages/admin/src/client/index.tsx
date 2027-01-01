import { mountRegistrationList } from './features/devices/registrations/list'
import { mountHomeCards } from './features/home'
import { mountTransactionFilter } from './features/transactions/list'

export { mount } from './mount'

mountTransactionFilter()

mountRegistrationList()

mountHomeCards()
