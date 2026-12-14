import { useCallback, useEffect, useRef, useState } from 'react'

import { CROP_ACCEPT, MAX_FILE_SIZE, PREVIEW_MAX_SIDE } from '~/features/image-crop/consts'
import type { Size } from '~/features/image-crop/types'
import { isAcceptedFile } from '~/utils/file'

export type CropImageError = 'type' | 'size' | 'decode'

export type CropImage = {
  file: File
  // EXIF の向きを反映した大きさ
  size: Size
  // 長い辺を PREVIEW_MAX_SIDE までに縮めた画像。プレビューと見本に描く
  preview: ImageBitmap
}

// 読み込んだ画像を 1 枚持つ。プレビューは縮めた bitmap で描き、元の大きさの画像は持ち続けない。
// <img> に元のファイルを渡すと、大きい画像を元の大きさのまま展開して持ち、GIF は動いてしまう。
// createImageBitmap はデコードをメインスレッドの外で行うので、画面は止まらない。
export const useCropImage = () => {
  const [image, setImage] = useState<CropImage | null>(null)
  const [error, setError] = useState<CropImageError | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const imageRef = useRef<CropImage | null>(null)
  // 読み込みが重なったとき、古い方の結果を捨てる目印
  const loadRef = useRef(0)

  const replace = useCallback((next: CropImage | null) => {
    imageRef.current?.preview.close()
    imageRef.current = next
    setImage(next)
  }, [])

  useEffect(() => {
    return () => {
      loadRef.current = loadRef.current + 1
      imageRef.current?.preview.close()
      imageRef.current = null
    }
  }, [])

  // 読み込めたら、その画像を返す（読めなかったとき・後から別の画像を読み込んだときは null）
  const load = useCallback(
    async (file: File): Promise<CropImage | null> => {
      loadRef.current = loadRef.current + 1
      const current = loadRef.current

      if (!isAcceptedFile(file, CROP_ACCEPT)) {
        setError('type')
        return null
      }
      if (file.size > MAX_FILE_SIZE) {
        setError('size')
        return null
      }

      setIsLoading(true)
      try {
        // GIF アニメーションは最初のコマになる（書き出しも同じ）
        const original = await createImageBitmap(file, { imageOrientation: 'from-image' })
        const size = { width: original.width, height: original.height }
        const scale = Math.min(1, PREVIEW_MAX_SIDE / Math.max(size.width, size.height))
        const preview = await createImageBitmap(original, {
          resizeWidth: Math.max(1, Math.round(size.width * scale)),
          resizeHeight: Math.max(1, Math.round(size.height * scale)),
          resizeQuality: 'high',
        }).finally(() => original.close())

        if (loadRef.current !== current) {
          preview.close()
          return null
        }
        const next = { file, size, preview }
        setError(null)
        replace(next)
        return next
      } catch {
        if (loadRef.current === current) {
          setError('decode')
        }
        return null
      } finally {
        if (loadRef.current === current) {
          setIsLoading(false)
        }
      }
    },
    [replace]
  )

  const clear = useCallback(() => {
    loadRef.current = loadRef.current + 1
    setError(null)
    setIsLoading(false)
    replace(null)
  }, [replace])

  return { image, error, isLoading, load, clear }
}
