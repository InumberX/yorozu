// ファイルの入力で共通に使う処理。

// 拡張子と、それが表す種類（MIME）。ファイルの種類がわからないときに、拡張子から求めるために使う。
// 読み込める形式を足したら、ここにも足す。
const FILE_EXTENSION_TYPES: Record<string, string> = {
  avif: 'image/avif',
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  mov: 'video/quicktime',
  mp4: 'video/mp4',
  png: 'image/png',
  webp: 'image/webp',
}

// ブラウザが種類を判断できなかったときの値。OS によっては、正しい .mov などでもこうなる。
const UNKNOWN_FILE_TYPES = ['', 'application/octet-stream']

// ファイルの種類（MIME）を返す。ブラウザが判断できなかったときは、拡張子から求める。
// 拡張子からも求められないときは空文字を返す。
export const getFileType = (file: File): string => {
  const fileType = file.type.toLowerCase()
  if (!UNKNOWN_FILE_TYPES.includes(fileType)) {
    return fileType
  }

  const name = file.name.toLowerCase()
  const dotIndex = name.lastIndexOf('.')
  const extension = dotIndex === -1 ? '' : name.slice(dotIndex + 1)
  return Object.hasOwn(FILE_EXTENSION_TYPES, extension) ? FILE_EXTENSION_TYPES[extension] : ''
}

// ファイルの種類が、一覧のどれかに当たるかを判定する。種類が空のファイルは拡張子で判断する。
export const isFileTypeOf = (file: File, types: readonly string[]): boolean => types.includes(getFileType(file))

// 種類の一覧から、input の accept の値を作る。種類に対応する拡張子も並べる。
// 種類を判断できないファイルでも「ファイルを選択」のダイアログで選べるようにするため。
export const toAcceptAttribute = (types: readonly string[]): string => {
  const extensions = Object.entries(FILE_EXTENSION_TYPES)
    .filter(([, type]) => types.includes(type))
    .map(([extension]) => `.${extension}`)

  return [...types, ...extensions].join(',')
}

// `accept` 属性（`image/png,.jpg,image/*` など）にファイルが合うかを判定する。
// `accept` は「ファイルを選択」のダイアログにしか効かないため、ドロップされたファイルはこれで確かめる。
export const isAcceptedFile = (file: File, accept?: string): boolean => {
  const patterns = (accept ?? '')
    .split(',')
    .map((pattern) => pattern.trim().toLowerCase())
    .filter(Boolean)

  if (patterns.length === 0) {
    return true
  }

  const fileName = file.name.toLowerCase()
  const fileType = getFileType(file)

  return patterns.some((pattern) => {
    if (pattern.startsWith('.')) {
      return fileName.endsWith(pattern)
    }

    if (pattern.endsWith('/*')) {
      return fileType !== '' && fileType.startsWith(pattern.slice(0, -1))
    }

    return fileType === pattern
  })
}

// 同じファイルを二重に読み込まないための判定。名前・大きさ・更新日時がそろえば同じものと見なす。
export const isSameFile = (a: File, b: File): boolean =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified

// 今のファイルの一覧に、新しく選んだファイルを足す。すでにあるものは足さない。
export const mergeFiles = (current: File[], added: File[]): File[] => {
  const result = [...current]

  for (const file of added) {
    if (!result.some((item) => isSameFile(item, file))) {
      result.push(file)
    }
  }

  return result
}

// ファイルの入力（input[type="file"]）の中身を、渡したファイルの一覧に置き換える。
// 入力の FileList は直接作れないため DataTransfer を経由する（Conform も内部で同じ方法を使う）。
// 置き換えられなかったとき（DataTransfer のない環境）は false を返す。
export const setInputFiles = (input: HTMLInputElement, files: File[]): boolean => {
  if (typeof DataTransfer === 'undefined') {
    return false
  }

  try {
    const dataTransfer = new DataTransfer()
    for (const file of files) {
      dataTransfer.items.add(file)
    }
    input.files = dataTransfer.files
    return true
  } catch {
    return false
  }
}

const FILE_SIZE_UNITS = ['B', 'KB', 'MB', 'GB'] as const

// ファイルの大きさを、読みやすい単位で表す（例: 4.2MB）。
export const formatFileSize = (bytes: number): string => {
  let size = bytes
  let unitIndex = 0

  while (size >= 1024 && unitIndex < FILE_SIZE_UNITS.length - 1) {
    size = size / 1024
    unitIndex = unitIndex + 1
  }

  const rounded = unitIndex === 0 || size >= 100 ? Math.round(size) : Math.round(size * 10) / 10

  return `${rounded}${FILE_SIZE_UNITS[unitIndex]}`
}
