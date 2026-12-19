import { createId } from '~/utils/ids'
import type { Asset } from '~/types/project'

export async function readImage(file: File): Promise<Asset | null> {
  if (!file.type.startsWith('image/')) return null

  const src = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

  const dimensions = await new Promise<[number, number]>((resolve) => {
    const img = new Image()
    img.onload = () => resolve([img.naturalWidth, img.naturalHeight])
    img.onerror = () => resolve([300, 300])
    img.src = src
  })

  return {
    id: createId('asset'),
    name: file.name,
    src,
    width: dimensions[0],
    height: dimensions[1],
  }
}
