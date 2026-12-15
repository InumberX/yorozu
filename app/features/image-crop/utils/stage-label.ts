// 枠のラベルを、プレビューの領域の左右からはみ出さないようにずらす量（画面の px。左へずらすときは負）。
// start はラベルの左端の、領域の左端からの位置。右端で切れるときは切れない位置まで左へずらし、
// 左端より先へはずらさない（ラベルが領域より広いときは、左端をそろえて右を切る）
export const getStageLabelShift = ({
  start,
  width,
  stageWidth,
}: {
  start: number
  width: number
  stageWidth: number
}): number => Math.max(Math.min(0, stageWidth - (start + width)), -start)
