import { Hono } from 'hono'

import { HomeView } from './view'

const app = new Hono().get('/', (c) =>
  c.render(<HomeView />, { title: 'ホーム' }),
)

export default app
