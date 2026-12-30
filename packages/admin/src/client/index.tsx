import type { Child } from 'hono/jsx/dom'
import { render } from 'hono/jsx/dom'

export const mount = (selector: string, component: Child) => {
  const root = document.querySelector(selector)
  if (root instanceof HTMLElement) {
    render(component, root)
  }
}
