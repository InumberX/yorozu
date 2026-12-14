import type { Size } from '~/features/image-crop/types'

// 切り抜いた範囲を出力サイズにするまでの、キャンバスの大きさの並び（最後が出力サイズ）。
// 一度に大きく縮めるとギザギザやモアレが出るため、半分ずつ縮める（2 倍、4 倍…の大きさから始める）。
// 最初のキャンバスは maxArea を超えないようにする（超えるとブラウザによっては描けない）。
// 拡大と、縮める量が 2 倍に満たないときは、出力サイズへ一度に描く。
export const getResizeSteps = (crop: Size, output: Size, maxArea: number): Size[] => {
  const factor = Math.min(crop.width / output.width, crop.height / output.height)
  let halvings = factor >= 2 ? Math.floor(Math.log2(factor)) : 0
  while (halvings > 0 && output.width * output.height * 4 ** halvings > maxArea) {
    halvings = halvings - 1
  }

  const steps: Size[] = []
  for (let i = halvings; i >= 0; i = i - 1) {
    steps.push({ width: output.width * 2 ** i, height: output.height * 2 ** i })
  }
  return steps
}
