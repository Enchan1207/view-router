export type Logger = {
  debug: (message: string, options?: Record<string, unknown>) => void
  info: (message: string, options?: Record<string, unknown>) => void
  warn: (message: string, options?: Record<string, unknown>) => void
  error: (
    message: string,
    options?: Record<string, unknown> & { error: unknown },
  ) => void
}
