const MAX_EDGE = 1500
const QUALITY = 0.85

/**
 * Screenshots go straight from the browser to the AI. They are downscaled first so
 * uploads stay small, and they are never written to storage.
 */
export async function compressScreenshot(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('unsupported_image_type')
  if (file.size > 12 * 1024 * 1024) throw new Error('image_too_large')

  const bitmap = await loadImage(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('unsupported_image_type')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(bitmap as CanvasImageSource, 0, 0, width, height)
  if ('close' in bitmap && typeof (bitmap as ImageBitmap).close === 'function') (bitmap as ImageBitmap).close()

  return canvas.toDataURL('image/jpeg', QUALITY)
}

async function loadImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file)
    } catch {
      /* fall through to the <img> path */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'sync'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('unsupported_image_type'))
      img.src = url
    })
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}
