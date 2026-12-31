import { api } from 'src/client/api'
import { mount } from 'src/client/mount'
import { Message } from 'src/components/ui/message'

import { RegistrationSection } from './view'

export const mountRegistrationList = () => {
  const selector = '#registration-list'
  const root = document.querySelector(selector)
  if (!(root instanceof HTMLElement)) {
    return
  }

  const showError = () => {
    mount(
      selector,
      <Message message="登録リクエスト一覧を取得できませんでした" />,
    )
  }

  const load = async () => {
    const response = await api.devices.registrations.$get({ query: {} })
    if (response.status !== 200) {
      showError()
      return
    }

    const initialData = await response.json()
    mount(selector, <RegistrationSection initialData={initialData} />)
  }

  load().catch(showError)
}
