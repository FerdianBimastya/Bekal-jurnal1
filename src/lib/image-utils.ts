/**
 * Image processing utilities for Jurnalmee photo memories.
 * Optimizes camera captures and file uploads to prevent exceeding browser localStorage limits.
 */

export function isCameraSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function"
  )
}

/**
 * Resizes and compresses an uploaded image File into a lightweight JPEG data URL.
 * Typical output size: 80KB - 220KB (safe for localStorage).
 */
export function compressImageFile(
  file: File,
  maxWidth = 1280,
  maxHeight = 960,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      return reject(new Error("File yang dipilih bukan berkas gambar."))
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."))
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      if (!dataUrl) return reject(new Error("Data URL kosong."))

      const img = new Image()
      img.onerror = () => reject(new Error("Gagal memuat gambar."))
      img.onload = () => {
        try {
          const { width, height } = calculateAspectRatioDimensions(
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            maxWidth,
            maxHeight
          )

          const canvas = document.createElement("canvas")
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext("2d")
          if (!ctx) return reject(new Error("Canvas context tidak tersedia."))

          ctx.drawImage(img, 0, 0, width, height)
          const compressedDataUrl = canvas.toDataURL("image/jpeg", quality)
          resolve(compressedDataUrl)
        } catch (err) {
          reject(err)
        }
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}

/**
 * Captures a video frame from an HTMLVideoElement and returns a compressed JPEG data URL.
 */
export function captureVideoFrame(
  video: HTMLVideoElement,
  mirror = false,
  maxWidth = 1280,
  maxHeight = 960,
  quality = 0.85
): string {
  const videoWidth = video.videoWidth || 640
  const videoHeight = video.videoHeight || 480

  const { width, height } = calculateAspectRatioDimensions(
    videoWidth,
    videoHeight,
    maxWidth,
    maxHeight
  )

  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas context tidak tersedia.")

  if (mirror) {
    ctx.translate(width, 0)
    ctx.scale(-1, 1)
  }

  ctx.drawImage(video, 0, 0, width, height)
  return canvas.toDataURL("image/jpeg", quality)
}

function calculateAspectRatioDimensions(
  srcWidth: number,
  srcHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  let width = srcWidth
  let height = srcHeight

  if (width > maxWidth || height > maxHeight) {
    const widthRatio = maxWidth / width
    const heightRatio = maxHeight / height
    const ratio = Math.min(widthRatio, heightRatio)
    width = Math.round(width * ratio)
    height = Math.round(height * ratio)
  }

  return {
    width: Math.max(width, 1),
    height: Math.max(height, 1),
  }
}
