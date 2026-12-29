import { CircleAlert } from '@lucide/hono'
import type { FC } from 'hono/jsx'

export const Message: FC<{ message: string }> = ({ message }) => (
  <p role="alert" class="alert alert-error">
    <CircleAlert size={20} />
    <span>{message}</span>
  </p>
)
