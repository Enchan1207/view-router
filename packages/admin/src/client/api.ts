import { hc } from 'hono/client'
// oxlint-disable-next-line view-router/allowed-imports -- Hono RPCの型契約を共有するため
import type { AppType } from 'src/index'

export const api = hc<AppType>('/')
