import { describe, expect, test } from 'vitest'

import { getStageLabelShift } from '~/features/image-crop/utils/stage-label'

describe('stage-label', () => {
  test('領域に収まるラベルはずらさない', () => {
    expect(getStageLabelShift({ start: 20, width: 160, stageWidth: 300 })).toBe(0)
    expect(getStageLabelShift({ start: 140, width: 160, stageWidth: 300 })).toBe(0)
  })

  test('右端で切れるラベルは、切れない位置まで左へずらす', () => {
    // 320px 幅で Instagram ストーリーを選んだとき: ずらす前のラベルが 90〜257px、領域が 252px まで
    expect(getStageLabelShift({ start: 90, width: 167, stageWidth: 252 })).toBe(-5)
  })

  test('領域の左端より外から始まるラベルは、右へはずらさない', () => {
    // 枠が領域の左端にあり、ラベルを枠の線の外側にそろえて 1px 左に置いたとき
    expect(getStageLabelShift({ start: -1, width: 160, stageWidth: 300 })).toBe(0)
  })

  test('領域より広いラベルは、左端より先へはずらさない', () => {
    expect(getStageLabelShift({ start: 50, width: 400, stageWidth: 300 })).toBe(-50)
  })
})
