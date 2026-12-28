const MAX_SIDE_PX = 2000
const JPEG_QUALITY = 0.85

/**
 * Shrink a receipt photo before upload. Phone cameras easily exceed the 5MB
 * limit, and 2000px is plenty to read a receipt. Falls back to the original
 * file when the browser can't decode it (e.g. HEIC outside Safari).
 */
export async function shrinkReceiptImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))
    return blob ? new File([blob], 'struk.jpg', { type: 'image/jpeg' }) : file
  } catch {
    return file
  }
}
