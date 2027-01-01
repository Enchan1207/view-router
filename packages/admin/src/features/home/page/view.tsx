import type { FC } from 'hono/jsx'
import { CardLoading, HomeCard } from 'src/components/home/card'

export const HomeView: FC = () => (
  <>
    <p class="mb-6 text-base-content/70">
      登録リクエストやデバイス、最近の取引を確認できます。
    </p>
    <noscript>
      <p class="mb-6">
        概要の表示には JavaScript
        が必要です。各管理画面へのリンクをご利用ください。
      </p>
    </noscript>
    <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-6">
      <HomeCard
        title="承認待ちの登録リクエスト"
        href="/devices"
        linkLabel="登録リクエストを確認"
        contentId="home-registrations"
      >
        <CardLoading />
      </HomeCard>
      <HomeCard
        title="デバイスの状況"
        href="/devices"
        linkLabel="デバイスを管理"
        contentId="home-devices"
      >
        <CardLoading />
      </HomeCard>
      <HomeCard
        title="最近の取引"
        href="/transactions"
        linkLabel="すべての取引を見る"
        contentId="home-transactions"
      >
        <CardLoading />
      </HomeCard>
    </div>
  </>
)
