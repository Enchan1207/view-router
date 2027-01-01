import type { FC, PropsWithChildren } from 'hono/jsx'

export const HomeCard: FC<
  PropsWithChildren<{
    title: string
    href: string
    linkLabel: string
    contentId: string
  }>
> = ({ title, href, linkLabel, contentId, children }) => (
  <section
    class="card min-w-0 border border-base-300 bg-base-100 shadow-sm"
    aria-labelledby={`${contentId}-title`}
  >
    <div class="border-b border-base-300 px-5 py-4">
      <h2 id={`${contentId}-title`} class="text-lg font-semibold">
        {title}
      </h2>
    </div>
    <div id={contentId} class="flex flex-1 flex-col p-5">
      {children}
    </div>
    <div class="border-t border-base-300 px-5 py-4">
      <a href={href} class="link link-primary link-hover">
        {linkLabel}
      </a>
    </div>
  </section>
)

export const CardLoading: FC = () => (
  <p role="status" class="flex items-center gap-2 text-sm text-base-content/70">
    <span class="loading loading-spinner loading-sm" aria-hidden="true" />
    読み込んでいます…
  </p>
)
