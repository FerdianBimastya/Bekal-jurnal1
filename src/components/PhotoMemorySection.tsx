import * as React from "react"
import {
  AlertCircle,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  Maximize2,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  SwitchCamera,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { formatHumanDate, PRESET_PHOTOS } from "@/lib/journal-storage"
import {
  captureVideoFrame,
  compressImageFile,
  isCameraSupported,
} from "@/lib/image-utils"
import type { PhotoItem } from "@/types/journal"

interface PhotoMemorySectionProps {
  dateKey: string
  photos?: PhotoItem[]
  photoUrl?: string
  photoCaption?: string
  accentColor: string
  onUpdatePhotos?: (photos: PhotoItem[]) => void
  onUpdatePhoto?: (photoUrl: string, caption: string) => void
}

type ActivePanel = "none" | "camera" | "url" | "presets"

export const PhotoMemorySection: React.FC<PhotoMemorySectionProps> = ({
  dateKey,
  photos,
  photoUrl,
  photoCaption,
  accentColor,
  onUpdatePhotos,
  onUpdatePhoto,
}) => {
  // Normalize photo collection: merge photos array and legacy photoUrl
  const normalizedPhotos: PhotoItem[] = React.useMemo(() => {
    if (photos && photos.length > 0) {
      return photos
    }
    if (photoUrl && photoUrl.trim().length > 0) {
      return [
        {
          id: `legacy-${dateKey}`,
          url: photoUrl,
          caption: photoCaption || "Kenangan hari ini",
          createdAt: new Date().toISOString(),
        },
      ]
    }
    // Fallback to default preset
    return [
      {
        id: `preset-default-${dateKey}`,
        url: PRESET_PHOTOS[0].url,
        caption: PRESET_PHOTOS[0].caption,
        createdAt: new Date().toISOString(),
      },
    ]
  }, [photos, photoUrl, photoCaption, dateKey])

  const [activePhotoIndex, setActivePhotoIndex] = React.useState<number>(0)
  const [activePanel, setActivePanel] = React.useState<ActivePanel>("none")
  const [customUrl, setCustomUrl] = React.useState("")
  const [savedFeedback, setSavedFeedback] = React.useState(false)
  const [feedbackMessage, setFeedbackMessage] = React.useState("Tersimpan")
  const [isProcessing, setIsProcessing] = React.useState(false)
  const [isDragOver, setIsDragOver] = React.useState(false)
  const [isLightboxOpen, setIsLightboxOpen] = React.useState(false)

  // Camera state
  const [cameraFacing, setCameraFacing] = React.useState<"user" | "environment">("user")
  const [cameraLoading, setCameraLoading] = React.useState(false)
  const [cameraError, setCameraError] = React.useState<string | null>(null)
  const [capturedPreview, setCapturedPreview] = React.useState<string | null>(null)
  const [shutterFlash, setShutterFlash] = React.useState(false)

  const videoRef = React.useRef<HTMLVideoElement>(null)
  const streamRef = React.useRef<MediaStream | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // Ensure active index is within bounds when photos change
  React.useEffect(() => {
    if (activePhotoIndex >= normalizedPhotos.length) {
      setActivePhotoIndex(Math.max(0, normalizedPhotos.length - 1))
    }
  }, [normalizedPhotos.length, activePhotoIndex])

  // Current active photo
  const currentPhotoItem = normalizedPhotos[activePhotoIndex] || normalizedPhotos[0]
  const [captionInput, setCaptionInput] = React.useState(currentPhotoItem?.caption || "")

  // Sync caption input when active photo changes
  React.useEffect(() => {
    setCaptionInput(currentPhotoItem?.caption || "")
  }, [currentPhotoItem?.id, currentPhotoItem?.caption])

  // Propagate updates to parent
  const commitPhotosUpdate = React.useCallback(
    (newPhotos: PhotoItem[], feedback = "Tersimpan ✨") => {
      if (onUpdatePhotos) {
        onUpdatePhotos(newPhotos)
      } else if (onUpdatePhoto) {
        const first = newPhotos[0]
        onUpdatePhoto(first?.url || "", first?.caption || "")
      }
      setFeedbackMessage(feedback)
      setSavedFeedback(true)
      window.setTimeout(() => setSavedFeedback(false), 2400)
    },
    [onUpdatePhotos, onUpdatePhoto]
  )

  // Stop camera stream safely
  const stopCameraStream = React.useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  // Start camera stream
  const startCameraStream = React.useCallback(
    async (facing: "user" | "environment") => {
      stopCameraStream()
      setCameraError(null)
      setCameraLoading(true)

      if (!isCameraSupported()) {
        setCameraLoading(false)
        setCameraError(
          "Peramban ini tidak mendukung akses kamera langsung atau koneksi tidak aman (HTTPS/localhost)."
        )
        return
      }

      try {
        const constraints: MediaStreamConstraints = {
          audio: false,
          video: {
            facingMode: facing,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        }

        const stream = await navigator.mediaDevices.getUserMedia(constraints)
        streamRef.current = stream

        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch((err) => {
              console.warn("Gagal memutar video kamera:", err)
            })
            setCameraLoading(false)
          }
        }
      } catch (err: unknown) {
        console.error("Gagal memulai kamera:", err)
        setCameraLoading(false)
        setCameraError(
          "Tidak dapat mengakses kamera. Pastikan izin kamera telah diberikan di peramban Anda."
        )
      }
    },
    [stopCameraStream]
  )

  React.useEffect(() => {
    return () => {
      stopCameraStream()
    }
  }, [stopCameraStream])

  // Camera panel controls
  const handleOpenPotret = () => {
    setCapturedPreview(null)
    setActivePanel("camera")
    startCameraStream(cameraFacing)
  }

  const handleClosePotret = () => {
    stopCameraStream()
    setCapturedPreview(null)
    setCameraError(null)
    setActivePanel("none")
  }

  const handleFlipCamera = () => {
    const nextFacing = cameraFacing === "user" ? "environment" : "user"
    setCameraFacing(nextFacing)
    startCameraStream(nextFacing)
  }

  const handleShutterSnap = () => {
    if (!videoRef.current) return

    setShutterFlash(true)
    setTimeout(() => setShutterFlash(false), 200)

    try {
      const snapDataUrl = captureVideoFrame(
        videoRef.current,
        cameraFacing === "user",
        1280,
        960,
        0.88
      )

      if (snapDataUrl) {
        setCapturedPreview(snapDataUrl)
        stopCameraStream()
      }
    } catch (err) {
      console.error("Gagal menjepret gambar:", err)
    }
  }

  const handleRetakeSnap = () => {
    setCapturedPreview(null)
    startCameraStream(cameraFacing)
  }

  const handleConfirmCapturedPhoto = () => {
    if (!capturedPreview) return

    const newPhoto: PhotoItem = {
      id: `photo-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      url: capturedPreview,
      caption: `Momen dipotret ${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`,
      createdAt: new Date().toISOString(),
    }

    const updated = [...normalizedPhotos, newPhoto]
    commitPhotosUpdate(updated, "Foto baru ditambahkan! 📸")
    setActivePhotoIndex(updated.length - 1)
    handleClosePotret()
  }

  // Multi-file upload processing
  const processFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((file) => file.type.startsWith("image/"))
    if (imageFiles.length === 0) return

    setIsProcessing(true)
    try {
      const newItems: PhotoItem[] = []

      for (let i = 0; i < imageFiles.length; i++) {
        const file = imageFiles[i]
        const compressedBase64 = await compressImageFile(file, 1280, 960, 0.85)

        newItems.push({
          id: `photo-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 7)}`,
          url: compressedBase64,
          caption: file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
          createdAt: new Date().toISOString(),
        })
      }

      const updated = [...normalizedPhotos, ...newItems]
      commitPhotosUpdate(updated, `${newItems.length} foto berhasil ditambahkan! ✨`)
      setActivePhotoIndex(updated.length - 1)
    } catch (err) {
      console.error("Gagal mengompresi gambar:", err)
    } finally {
      setIsProcessing(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files)
    }
  }

  // Presets handling
  const handleSelectPreset = (url: string, caption: string) => {
    const newPhoto: PhotoItem = {
      id: `preset-${Date.now()}`,
      url,
      caption,
      createdAt: new Date().toISOString(),
    }
    const updated = [...normalizedPhotos, newPhoto]
    commitPhotosUpdate(updated, "Foto inspiratif ditambahkan!")
    setActivePhotoIndex(updated.length - 1)
    setActivePanel("none")
  }

  // Custom URL handling
  const handleCustomUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customUrl.trim()) return

    const newPhoto: PhotoItem = {
      id: `url-${Date.now()}`,
      url: customUrl.trim(),
      caption: "Foto dari tautan web",
      createdAt: new Date().toISOString(),
    }
    const updated = [...normalizedPhotos, newPhoto]
    commitPhotosUpdate(updated, "Foto URL ditambahkan!")
    setActivePhotoIndex(updated.length - 1)
    setCustomUrl("")
    setActivePanel("none")
  }

  // Caption update for active photo
  const handleCaptionBlur = () => {
    if (!currentPhotoItem) return
    if (captionInput.trim() !== (currentPhotoItem.caption || "")) {
      const updated = normalizedPhotos.map((item, idx) =>
        idx === activePhotoIndex ? { ...item, caption: captionInput.trim() } : item
      )
      commitPhotosUpdate(updated, "Keterangan foto diperbarui")
    }
  }

  // Delete active photo
  const handleDeletePhoto = (indexToDelete: number, e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (normalizedPhotos.length <= 1) {
      // If only 1 photo remains, reset to a default preset
      const resetList = [
        {
          id: `preset-${Date.now()}`,
          url: PRESET_PHOTOS[0].url,
          caption: "Momen kenangan",
          createdAt: new Date().toISOString(),
        },
      ]
      commitPhotosUpdate(resetList, "Foto dihapus & direset")
      setActivePhotoIndex(0)
      return
    }

    const updated = normalizedPhotos.filter((_, idx) => idx !== indexToDelete)
    commitPhotosUpdate(updated, "Foto berhasil dihapus")
    if (activePhotoIndex >= updated.length) {
      setActivePhotoIndex(Math.max(0, updated.length - 1))
    }
  }

  // Set as primary/cover photo (move to index 0)
  const handleSetAsCover = (index: number, e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (index === 0) return
    const target = normalizedPhotos[index]
    const withoutTarget = normalizedPhotos.filter((_, idx) => idx !== index)
    const updated = [target, ...withoutTarget]
    commitPhotosUpdate(updated, "Ditetapkan sebagai foto sampul utama ⭐")
    setActivePhotoIndex(0)
  }

  // Download active photo
  const handleDownloadPhoto = () => {
    if (!currentPhotoItem?.url) return
    const a = document.createElement("a")
    a.href = currentPhotoItem.url
    a.download = `logharian-${dateKey}-foto-${activePhotoIndex + 1}.jpg`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm transition-all ${
        isDragOver ? "ring-2 ring-primary ring-offset-2 border-primary/80 bg-primary/5" : ""
      }`}
    >
      {/* Hidden File Input for uploading MULTIPLE images */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileUpload}
        className="hidden"
        aria-label="Unggah foto dari perangkat (bisa beberapa foto sekaligus)"
      />

      {/* Drag & Drop Visual Overlay */}
      {isDragOver && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center rounded-3xl bg-primary/10 backdrop-blur-xs border-2 border-dashed border-primary">
          <Upload className="h-10 w-10 text-primary animate-bounce mb-2" />
          <p className="text-sm font-bold text-foreground">
            Lepaskan beberapa foto di sini
          </p>
          <p className="text-xs text-muted-foreground">
            Semua gambar akan otomatis dioptimasi dan masuk ke galeri hari ini
          </p>
        </div>
      )}

      {/* Header with Photo Counter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm transition-transform hover:scale-105 shrink-0"
            style={{ backgroundColor: accentColor }}
          >
            <Camera className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold tracking-tight text-foreground">
                Foto Kenangan Hari Ini
              </h3>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-primary">
                {formatHumanDate(dateKey)}
              </span>
              <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-muted-foreground">
                {normalizedPhotos.length} Foto
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Bisa simpan beberapa foto sekaligus dari kamera atau galeri HP Anda
            </p>
          </div>
        </div>

        {/* Action Status / Feedback */}
        <div className="flex items-center gap-2">
          {isProcessing && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground animate-pulse">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Mengoptimalkan foto...
            </span>
          )}

          {savedFeedback && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 animate-in fade-in zoom-in-95 duration-200">
              <Check className="h-3.5 w-3.5" />
              {feedbackMessage}
            </span>
          )}
        </div>
      </div>

      {/* Main View Area: Camera Mode OR Photo Showcase */}
      {activePanel === "camera" ? (
        /* CAMERA VIEWFINDER & CAPTURE VIEW */
        <div className="mt-4 overflow-hidden rounded-2xl border border-border/90 bg-neutral-950 text-white shadow-md">
          {/* Top Camera Status Bar */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-black/60 backdrop-blur-sm border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
              <span className="text-xs font-bold text-white tracking-wide">
                {capturedPreview ? "Pratinjau Hasil Potret" : "Kamera Aktif"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {!capturedPreview && (
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  title="Putar Kamera (Depan / Belakang)"
                  className="rounded-full bg-white/10 p-1.5 text-white/90 hover:bg-white/20 hover:text-white transition-all active:scale-95"
                >
                  <SwitchCamera className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleClosePotret}
                title="Tutup Kamera"
                className="rounded-full bg-white/10 p-1.5 text-white/90 hover:bg-white/20 hover:text-white transition-all active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Camera Viewport / Video or Snapped Photo */}
          <div className="relative flex min-h-[300px] sm:min-h-[360px] items-center justify-center bg-black overflow-hidden">
            {/* Shutter Flash Animation */}
            {shutterFlash && (
              <div className="absolute inset-0 z-30 bg-white transition-opacity duration-150 animate-in fade-in" />
            )}

            {cameraError ? (
              <div className="p-6 text-center max-w-md mx-auto space-y-3">
                <AlertCircle className="h-8 w-8 text-rose-500 mx-auto" />
                <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed font-medium">
                  {cameraError}
                </p>
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => startCameraStream(cameraFacing)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition-all"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Coba Lagi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleClosePotret()
                      fileInputRef.current?.click()
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-all"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Unggah File Saja
                  </button>
                </div>
              </div>
            ) : capturedPreview ? (
              /* Snapped Preview */
              <div className="relative w-full h-[300px] sm:h-[380px]">
                <img
                  src={capturedPreview}
                  alt="Hasil potret kenangan"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4">
                  <p className="text-xs text-neutral-200 font-medium">
                    ✨ Potret siap ditambahkan ke koleksi kenangan hari ini.
                  </p>
                </div>
              </div>
            ) : (
              /* Live Camera Stream */
              <div className="relative w-full h-[300px] sm:h-[380px] flex items-center justify-center">
                {cameraLoading && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/70 backdrop-blur-xs">
                    <Loader2 className="h-8 w-8 animate-spin text-white mb-2" />
                    <span className="text-xs font-medium text-neutral-300">
                      Menghubungkan ke kamera...
                    </span>
                  </div>
                )}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    cameraFacing === "user" ? "-scale-x-100" : ""
                  }`}
                />

                {/* Camera Viewfinder Reticle */}
                <div className="pointer-events-none absolute inset-6 sm:inset-10 border-2 border-white/25 rounded-2xl flex flex-col justify-between p-3">
                  <div className="flex justify-between">
                    <span className="border-t-2 border-l-2 border-white/80 w-4 h-4 rounded-tl" />
                    <span className="border-t-2 border-r-2 border-white/80 w-4 h-4 rounded-tr" />
                  </div>
                  <div className="flex justify-between">
                    <span className="border-b-2 border-l-2 border-white/80 w-4 h-4 rounded-bl" />
                    <span className="border-b-2 border-r-2 border-white/80 w-4 h-4 rounded-br" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Camera Bottom Controls */}
          <div className="p-4 bg-neutral-900/90 border-t border-white/10 flex items-center justify-center gap-4">
            {capturedPreview ? (
              <div className="flex items-center gap-3 w-full justify-between max-w-sm">
                <button
                  type="button"
                  onClick={handleRetakeSnap}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:bg-white/25 hover:text-white transition-all active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" />
                  Foto Ulang
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCapturedPhoto}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-md transition-all hover:brightness-110 active:scale-95"
                  style={{ backgroundColor: accentColor }}
                >
                  <Check className="h-4 w-4" />
                  Tambahkan Foto Ini
                </button>
              </div>
            ) : !cameraError ? (
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={handleClosePotret}
                  className="text-xs font-semibold text-neutral-400 hover:text-white px-2 py-1 transition-colors"
                >
                  Batal
                </button>

                {/* Big Shutter Button */}
                <button
                  type="button"
                  onClick={handleShutterSnap}
                  disabled={cameraLoading}
                  aria-label="Jepret foto"
                  className="group relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/20 p-1 shadow-lg transition-all hover:scale-105 active:scale-90 disabled:opacity-50 cursor-pointer"
                >
                  <div
                    className="h-full w-full rounded-full transition-transform group-hover:scale-95"
                    style={{ backgroundColor: accentColor }}
                  />
                  <Camera className="absolute h-6 w-6 text-white group-hover:scale-110 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={handleFlipCamera}
                  title="Putar Kamera Depan / Belakang"
                  className="text-xs font-semibold text-neutral-400 hover:text-white px-2 py-1 transition-colors flex items-center gap-1"
                >
                  <SwitchCamera className="h-3.5 w-3.5" />
                  Balik
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        /* STANDARD PHOTO SHOWCASE & MULTI-PHOTO THUMBNAILS */
        <div className="mt-4 space-y-3.5">
          {/* Main Featured Photo Box */}
          <div className="group relative overflow-hidden rounded-2xl border border-border/80 bg-muted/40 shadow-xs">
            <img
              src={currentPhotoItem.url}
              alt={currentPhotoItem.caption || "Foto kenangan"}
              className="h-64 sm:h-92 w-full object-cover transition-transform duration-700 group-hover:scale-101 cursor-pointer"
              onClick={() => setIsLightboxOpen(true)}
              onError={(e) => {
                ;(e.currentTarget as HTMLImageElement).src = PRESET_PHOTOS[0].url
              }}
            />

            {/* Top Bar on Photo: Index Badge & Quick Actions */}
            <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
              {/* Photo Index Indicator */}
              <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white backdrop-blur-md shadow-sm pointer-events-auto">
                {activePhotoIndex + 1} / {normalizedPhotos.length}
                {activePhotoIndex === 0 && (
                  <span className="ml-1.5 text-amber-300 font-medium">★ Sampul</span>
                )}
              </span>

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5 pointer-events-auto opacity-90 transition-opacity group-hover:opacity-100">
                {activePhotoIndex !== 0 && (
                  <button
                    type="button"
                    onClick={(e) => handleSetAsCover(activePhotoIndex, e)}
                    title="Jadikan Foto Sampul Utama"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-amber-300 backdrop-blur-md hover:bg-black/80 transition-all active:scale-95 shadow-sm"
                  >
                    <Star className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(true)}
                  title="Perbesar Foto (Full View)"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md hover:bg-black/80 transition-all active:scale-95 shadow-sm"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPhoto}
                  title="Unduh foto kenangan"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md hover:bg-black/80 transition-all active:scale-95 shadow-sm"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => handleDeletePhoto(activePhotoIndex, e)}
                  title="Hapus foto ini"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-red-400 hover:text-red-300 hover:bg-red-600/80 backdrop-blur-md transition-all active:scale-95 shadow-sm"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Next / Previous arrows if more than 1 photo */}
            {normalizedPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setActivePhotoIndex(
                      (prev) => (prev - 1 + normalizedPhotos.length) % normalizedPhotos.length
                    )
                  }}
                  title="Foto Sebelumnya"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md hover:bg-black/80 transition-all active:scale-95 opacity-0 group-hover:opacity-100"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setActivePhotoIndex((prev) => (prev + 1) % normalizedPhotos.length)
                  }}
                  title="Foto Berikutnya"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md hover:bg-black/80 transition-all active:scale-95 opacity-0 group-hover:opacity-100"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            {/* Bottom Gradient with Editable Caption */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3.5 sm:p-4 text-white">
              <div className="flex items-center gap-2">
                <span className="text-xs select-none">📸</span>
                <input
                  type="text"
                  value={captionInput}
                  onChange={(e) => setCaptionInput(e.target.value)}
                  onBlur={handleCaptionBlur}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur()
                    }
                  }}
                  placeholder="Tulis deskripsi / cerita tentang momen foto ini..."
                  className="w-full bg-transparent text-xs sm:text-sm font-medium text-white placeholder:text-white/60 focus:outline-none focus:ring-0 border-b border-transparent focus:border-white/50 pb-0.5 transition-colors"
                  title="Klik untuk mengubah catatan foto ini"
                />
              </div>
            </div>
          </div>

          {/* MULTI-PHOTO THUMBNAIL STRIP (Always visible) */}
          <div className="rounded-2xl border border-border/80 bg-muted/20 p-2.5 sm:p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground px-1">
              <span className="flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-primary" />
                Galeri Foto Hari Ini ({normalizedPhotos.length})
              </span>
              <span className="text-[11px] text-muted-foreground/70">
                Pilih thumbnail untuk melihat atau edit
              </span>
            </div>

            <div className="flex items-center gap-2.5 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
              {normalizedPhotos.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="relative group/thumb shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`relative h-16 w-20 sm:h-20 sm:w-24 overflow-hidden rounded-xl border-2 transition-all block ${
                      activePhotoIndex === idx
                        ? "border-primary ring-2 ring-primary/30 scale-102 shadow-sm"
                        : "border-transparent opacity-75 hover:opacity-100 hover:scale-101"
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={item.caption || `Foto ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute top-1 left-1 rounded bg-amber-500/90 px-1 py-0.2 text-[8px] font-bold text-white shadow-2xs">
                        ★
                      </span>
                    )}
                  </button>

                  {/* Thumbnail Delete Quick Button */}
                  <button
                    type="button"
                    onClick={(e) => handleDeletePhoto(idx, e)}
                    title="Hapus foto ini"
                    className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover/thumb:opacity-100 transition-opacity shadow-sm hover:scale-110 active:scale-90"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}

              {/* Add New Photo Button right in thumbnail strip */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Tambah Foto Lagi dari Galeri"
                className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-xl border-2 border-dashed border-border hover:border-primary/80 bg-card hover:bg-primary/5 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-primary transition-all active:scale-95"
              >
                <Plus className="h-5 w-5" />
                <span className="text-[10px] font-bold">Tambah</span>
              </button>
            </div>
          </div>

          {/* Action Toolbar: Potret Langsung, Unggah Beberapa Foto, Tautan URL, Pilihan Momen */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {/* 1. Potret Langsung (Camera) */}
              <button
                type="button"
                onClick={handleOpenPotret}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-all hover:brightness-110 active:scale-95 cursor-pointer"
                style={{ backgroundColor: accentColor }}
              >
                <Camera className="h-4 w-4" />
                <span>Potret Kamera</span>
              </button>

              {/* 2. Unggah Beberapa File Sekaligus */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-all active:scale-95 shadow-2xs cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Unggah Foto (Bisa Banyak)</span>
              </button>

              {/* 3. Pilihan Momen (Presets) Toggle */}
              <button
                type="button"
                onClick={() =>
                  setActivePanel(activePanel === "presets" ? "none" : "presets")
                }
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:scale-95 shadow-2xs cursor-pointer ${
                  activePanel === "presets"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span>Pilihan Momen</span>
              </button>

              {/* 4. Gunakan URL Web */}
              <button
                type="button"
                onClick={() =>
                  setActivePanel(activePanel === "url" ? "none" : "url")
                }
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:scale-95 shadow-2xs cursor-pointer ${
                  activePanel === "url"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <LinkIcon className="h-3.5 w-3.5" />
                <span>URL Foto</span>
              </button>
            </div>

            <p className="text-[11px] text-muted-foreground hidden sm:block">
              Tarik & lepaskan file gambar langsung ke sini
            </p>
          </div>

          {/* Subpanel: Presets Carousel */}
          {activePanel === "presets" && (
            <div className="rounded-2xl border border-border/80 bg-muted/30 p-3 animate-in fade-in zoom-in-98 duration-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  Koleksi Foto Inspiratif (Klik untuk menambahkan ke galeri):
                </span>
                <button
                  type="button"
                  onClick={() => setActivePanel("none")}
                  className="text-[11px] text-muted-foreground hover:text-foreground"
                >
                  Tutup
                </button>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {PRESET_PHOTOS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPreset(p.url, p.caption)}
                    className="group relative h-14 w-20 sm:h-16 sm:w-24 shrink-0 overflow-hidden rounded-xl border-2 border-transparent hover:border-primary/80 opacity-80 hover:opacity-100 hover:scale-102 transition-all cursor-pointer"
                    title={p.caption}
                  >
                    <img
                      src={p.url}
                      alt={p.caption}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="text-[10px] text-white font-bold">+ Tambah</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Subpanel: Custom Photo URL Input Form */}
          {activePanel === "url" && (
            <form
              onSubmit={handleCustomUrlSubmit}
              className="flex items-center gap-2 rounded-2xl border border-border bg-muted/40 p-2.5 animate-in fade-in zoom-in-98 duration-200"
            >
              <ImageIcon className="h-4 w-4 text-muted-foreground ml-1.5 shrink-0" />
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="Tempel tautan foto langsung (URL https://...)"
                className="w-full bg-transparent text-xs placeholder:text-muted-foreground/60 focus:outline-none"
                required
              />
              <button
                type="submit"
                className="rounded-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-xs shrink-0 transition-transform active:scale-95 cursor-pointer"
                style={{ backgroundColor: accentColor }}
              >
                Tambah
              </button>
              <button
                type="button"
                onClick={() => setActivePanel("none")}
                className="rounded-xl border border-border px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted shrink-0 cursor-pointer"
              >
                Batal
              </button>
            </form>
          )}
        </div>
      )}

      {/* Lightbox Modal (Fullscreen Zoom View) */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-3 sm:p-6 animate-in fade-in duration-200"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 transition-all cursor-pointer"
            title="Tutup (Esc)"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Prev/Next in Lightbox */}
          {normalizedPhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setActivePhotoIndex(
                    (prev) => (prev - 1 + normalizedPhotos.length) % normalizedPhotos.length
                  )
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 transition-all cursor-pointer"
                title="Foto Sebelumnya"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setActivePhotoIndex((prev) => (prev + 1) % normalizedPhotos.length)
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 transition-all cursor-pointer"
                title="Foto Berikutnya"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            className="max-h-[85vh] max-w-4xl w-full flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={currentPhotoItem.url}
              alt={currentPhotoItem.caption || "Foto kenangan"}
              className="max-h-[75vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl"
            />
            <div className="mt-3 text-center px-4">
              <p className="text-sm font-semibold text-white">
                {currentPhotoItem.caption || "Momen kenangan"}
              </p>
              <p className="text-xs text-neutral-400 mt-0.5">
                {formatHumanDate(dateKey)} • Foto {activePhotoIndex + 1} dari {normalizedPhotos.length}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
