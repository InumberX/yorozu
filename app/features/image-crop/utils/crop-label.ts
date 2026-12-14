import { type TFunction } from 'i18next'

import type { CropOutputFormat, Rotation, Size } from '~/features/image-crop/types'

export const CROP_FORMAT_LABELS: Record<CropOutputFormat, string> = {
  png: 'PNG',
  jpeg: 'JPEG',
  webp: 'WebP',
  avif: 'AVIF',
}

const EXTENSIONS: Record<CropOutputFormat, string> = {
  png: 'png',
  jpeg: 'jpg',
  webp: 'webp',
  avif: 'avif',
}

// ファイル名に使えない文字（Windows・macOS で禁じられているものと制御文字）
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARACTERS = /[\\/:*?"<>|\u0000-\u001f]/g

// 書き出すファイルの名前。「<元の名前>-<幅>x<高さ>.<拡張子>」（例: hero-photo-01-1200x630.webp）。
// 元の拡張子は外して付け直す（hero.png.webp のように重ならないように）。
export const toCropFileName = (sourceName: string, size: Size, format: CropOutputFormat): string => {
  const dotIndex = sourceName.lastIndexOf('.')
  const base = (dotIndex > 0 ? sourceName.slice(0, dotIndex) : sourceName).replace(UNSAFE_CHARACTERS, '_').trim()
  return `${base || 'image'}-${size.width}x${size.height}.${EXTENSIONS[format]}`
}

// 書き出しの設定の要約（例: 1200 × 630 px / WebP / 品質 85）。PNG では品質を出さない
export const toCropSummary = (
  t: TFunction<'pages/YZ40_100'>,
  { size, format, quality }: { size: Size; format: CropOutputFormat; quality: number }
): string => {
  const values = { width: size.width, height: size.height, format: CROP_FORMAT_LABELS[format] }
  return format === 'png' ? t('export.summary', values) : t('export.summaryQuality', { ...values, quality })
}

// 回転・反転している状態（例: 回転 90° / 反転 左右・上下。）。どちらもしていなければ空
export const toTransformNote = (
  t: TFunction<'pages/YZ40_100'>,
  { rotation, flipHorizontal, flipVertical }: { rotation: Rotation; flipHorizontal: boolean; flipVertical: boolean }
): string => {
  const directions = [
    flipHorizontal ? t('crop.state.horizontal') : '',
    flipVertical ? t('crop.state.vertical') : '',
  ].filter(Boolean)
  const parts = [
    rotation !== 0 ? t('crop.state.rotated', { degree: rotation }) : '',
    directions.length > 0
      ? t('crop.state.flipped', { direction: directions.join(t('crop.state.directionSeparator')) })
      : '',
  ].filter(Boolean)
  return parts.length > 0 ? `${parts.join(t('crop.state.separator'))}${t('crop.state.end')}` : ''
}
