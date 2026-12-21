import { type TFunction } from 'i18next'
import { z } from 'zod'

import {
  isWithinImageSizeLimit,
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_LABEL,
  MAX_MEGAPIXELS,
  MAX_SIDE,
} from '~/features/image-convert/limits'
import { IMAGE_OUTPUT_FORMATS } from '~/features/image-convert/types'
import { getFileType, toAcceptAttribute } from '~/utils/file'

// 読み込める画像の種類。GIF / BMP は今は読み込まない。
export const IMAGE_ACCEPT_TYPES = ['image/png', 'image/jpeg'] as const
export const IMAGE_ACCEPT = toAcceptAttribute(IMAGE_ACCEPT_TYPES)

export const DEFAULT_QUALITY = 80

// getSize は、読み込んだ画像の大きさ（px）を返す。大きさは見本を作るときにわかるため、わかるまでは undefined。
// わかっていて上限を超えるものは、形式やファイルの大きさと同じく、エラーにして変換させない。
// わからないもの（このブラウザで展開できず、見本を作れなかったもの）は、Worker で確かめる。
export const createImageConvertSchema = (
  t: TFunction<'pages/YZ20_100'>,
  getSize: (file: File) => { width: number; height: number } | undefined = () => undefined
) =>
  z.object({
    files: z
      .array(
        z
          .file()
          // 種類が空のファイル（OS によっては正しい .mov でもそうなる）は、拡張子で判断する
          .refine((file) => (IMAGE_ACCEPT_TYPES as readonly string[]).includes(getFileType(file)), {
            error: t('form.files.errors.type'),
          })
          .max(MAX_FILE_SIZE, { error: t('form.files.errors.size', { size: MAX_FILE_SIZE_LABEL }) })
          .refine(
            (file) => {
              const size = getSize(file)
              return size === undefined || isWithinImageSizeLimit(size)
            },
            { error: t('form.files.errors.dimension', { side: MAX_SIDE, megapixels: MAX_MEGAPIXELS }) }
          )
      )
      .min(1, { error: t('form.files.errors.required') }),
    format: z.enum(IMAGE_OUTPUT_FORMATS),
    // ロスレスのときはスライダーが無効になり、値が送られない
    quality: z.number().int().min(1).max(100).optional(),
    lossless: z.boolean().optional(),
  })

export type ImageConvertSchema = z.infer<ReturnType<typeof createImageConvertSchema>>
