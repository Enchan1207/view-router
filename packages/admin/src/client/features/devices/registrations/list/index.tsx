import { mount } from 'src/client/mount'

import { RegistrationSection } from './view'

export const mountRegistrationList = () => {
  mount('#registration-list', <RegistrationSection />)
}
