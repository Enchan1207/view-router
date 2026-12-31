import { mount } from 'src/client/mount'
import { Message } from 'src/components/ui/message'

import type { ListRegistrationsResponse } from './view'
import { RegistrationSection } from './view'

export const mountRegistrationList = () => {
  const root = document.querySelector('#registration-list')
  if (!(root instanceof HTMLElement)) {
    return
  }

  const initial = root.dataset['initial']
  if (initial === undefined) {
    mount(
      '#registration-list',
      <Message message="登録リクエスト一覧を取得できませんでした" />,
    )
    return
  }

  try {
    const initialData = JSON.parse(initial) as ListRegistrationsResponse
    mount(
      '#registration-list',
      <RegistrationSection initialData={initialData} />,
    )
  } catch {
    mount(
      '#registration-list',
      <Message message="登録リクエスト一覧を取得できませんでした" />,
    )
  }
}
