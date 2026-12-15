import { describe, expect, test } from 'vitest'

import { getResizeSteps } from '~/features/image-crop/utils/resize-steps'

const MAX_AREA = 4096 * 4096

describe('getResizeSteps', () => {
  test('半分ずつ縮め、最後は出力サイズになる', () => {
    expect(getResizeSteps({ width: 4800, height: 2520 }, { width: 1200, height: 630 }, MAX_AREA)).toEqual([
      { width: 4800, height: 2520 },
      { width: 2400, height: 1260 },
      { width: 1200, height: 630 },
    ])
  })

  test('拡大と、縮める量が 2 倍に満たないときは一度に描く', () => {
    expect(getResizeSteps({ width: 600, height: 315 }, { width: 1200, height: 630 }, MAX_AREA)).toEqual([
      { width: 1200, height: 630 },
    ])
    expect(getResizeSteps({ width: 2000, height: 1050 }, { width: 1200, height: 630 }, MAX_AREA)).toEqual([
      { width: 1200, height: 630 },
    ])
  })

  test('最初のキャンバスが面積の上限を超えないよう、縮める回数を減らす', () => {
    const steps = getResizeSteps({ width: 8000, height: 8000 }, { width: 1000, height: 1000 }, MAX_AREA)
    expect(steps[0]).toEqual({ width: 4000, height: 4000 })
    expect(steps.at(-1)).toEqual({ width: 1000, height: 1000 })
  })
})
