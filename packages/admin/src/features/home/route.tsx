import { dayjs } from '@view-router/foundation/date'
import { Hono } from 'hono'
import { d1Database } from 'src/middlewares/db'
import { consoleLogger } from 'src/middlewares/logger'

import {
  listRecentTransactions,
  summarizeDevices,
  summarizeRegistrations,
} from './repository'
import { HomeView } from './view'

const summaries = new Hono()
  .use(consoleLogger)
  .use(d1Database)
  .onError((error, c) => {
    c.get('logger').error('ホーム画面の概要を取得できませんでした', { error })
    return c.json({ message: 'Internal Server Error' }, 500)
  })
  .get('/registrations', async (c) =>
    c.json(await summarizeRegistrations(c.get('db'))(dayjs().timestamp())),
  )
  .get('/devices', async (c) => c.json(await summarizeDevices(c.get('db'))()))
  .get('/transactions', async (c) =>
    c.json(await listRecentTransactions(c.get('db'))()),
  )

const app = new Hono()
  .get('/', (c) => c.render(<HomeView />, { title: 'ホーム' }))
  .route('/home', summaries)

export default app
