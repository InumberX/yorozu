// 用途のプリセットと比率。名前は locales の pages/YZ40_100.json（presets / presetsShort）にある。
// 各サービスの推奨サイズは変わるため、公開前と定期的に最新の値を確かめる（docs/tools/crop/requirements.md）。
export const CROP_PRESETS = [
  { id: 'ogp', width: 1200, height: 630 },
  { id: 'xpost', width: 1600, height: 900 },
  { id: 'xhead', width: 1500, height: 500 },
  { id: 'igpost', width: 1080, height: 1440 },
  { id: 'igstory', width: 1080, height: 1920 },
  { id: 'yt', width: 3840, height: 2160 },
  { id: 'icon', width: 512, height: 512 },
] as const

export type CropPresetId = (typeof CROP_PRESETS)[number]['id']

// free は比率を固定しない。custom は横・縦を入力する
export const CROP_RATIOS = [
  { id: 'free' },
  { id: '1:1', width: 1, height: 1 },
  { id: '4:3', width: 4, height: 3 },
  { id: '3:2', width: 3, height: 2 },
  { id: '16:9', width: 16, height: 9 },
  { id: '9:16', width: 9, height: 16 },
  { id: '4:5', width: 4, height: 5 },
  { id: 'custom' },
] as const

export type CropRatioId = (typeof CROP_RATIOS)[number]['id']

export const DEFAULT_CUSTOM_RATIO = { width: 21, height: 9 }

export const getCropPreset = (id: CropPresetId) => CROP_PRESETS.find((preset) => preset.id === id) ?? CROP_PRESETS[0]
