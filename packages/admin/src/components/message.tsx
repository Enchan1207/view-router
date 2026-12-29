import type { FC } from 'hono/jsx'

export const Message: FC<{ message: string }> = ({ message }) => (
  <p role="alert">{message}</p>
)
