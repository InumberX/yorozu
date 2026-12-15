// 枠のラベルを、プレビューの領域の右端で切れないよう左へずらす量（画面の px。0 か負）。
// start はラベルの左端の、領域の左端からの位置。右端で切れるときは切れない位置まで左へずらし、
// 領域の左端より先へはずらさない（ラベルが領域より広いときは、左端をそろえて右を切る）。右へはずらさない
export const getStageLabelShift = ({
  start,
  width,
  stageWidth,
}: {
  start: number
  width: number
  stageWidth: number
}): number => Math.min(0, Math.max(stageWidth - (start + width), -start))
