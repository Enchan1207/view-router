import { describe, expect, test, vi } from 'vitest'

import { createListTransactionsWorkflow } from './workflow'

describe('利用記録一覧ワークフロー', () => {
  test('開始日が終了日より後なら取得せずに拒否する', async () => {
    const list = vi.fn()
    const result = await createListTransactionsWorkflow({ list })({
      input: { from: '2026-12-02', to: '2026-12-01', limit: 20 },
    })
    expect(result).toEqual({ ok: false, reason: 'invalid_range' })
    expect(list).not.toHaveBeenCalled()
  })
})
