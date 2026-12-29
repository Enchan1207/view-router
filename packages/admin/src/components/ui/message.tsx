import type { FC } from 'hono/jsx'

export const Message: FC<{ message: string }> = ({ message }) => (
  <p
    role="alert"
    class="rounded-md border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
  >
    {message}
  </p>
)
