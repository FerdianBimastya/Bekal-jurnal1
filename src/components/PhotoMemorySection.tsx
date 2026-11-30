import * as React from "react"
import {
  AlertCircle,
  Camera,
  Check,
  Download,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  RotateCcw,
  Sparkles,
  SwitchCamera,
  Upload,
  X,
} from "lucide-react"
import { formatHumanDate, PRESET_PHOTOS } from "@/lib/journal-storage"
import {
  captureVideoFrame,
  compressImageFile,
  isCameraSupported,
} from "@/lib/image-utils"

interface PhotoMemorySectionProps {
  dateKey: string
  photoUrl?: string
  photoCaption?: string
  accentColor: string
  onUpdatePhoto: (photoUrl: string, caption: string) => void
}

type ActivePanel = "none" | "camera" | "url" | "presets"

export const PhotoMemorySection: React.FC<PhotoMemorySectionProps> = ({
  dateKey,
  photoUrl,
  photoCaption,
  accentColor,
  onUpdatePhoto,
}) => {
  const currentPhoto = photoUrl || PRESET_PHOTOS[0].url
  const [caption, setCaption] = React.useState(
    photoCaption || PRESET_PHOTOS[0].caption
  )
  const [activePanel, setActivePanel] = React.useState<ActivePanel>("none")
  const [customUrl, setCustomUrl] = React.useState("")
  const [savedFeedback, setSavedFeedback] = React.useState(false)
  const [feedbackMessage, setFeedbackMessage] = React.useState("Tersimpan")
  const [isProcessing, setIsProcessing] = React.useState(false)
  const [isDragOver, setIsDragOver] = React.useState(false)

  // Camera state
  const [cameraFacing, setCameraFacing] = React.useState<"user" | "environment">(
    "user"
  )
  const [cameraLoading, setCameraLoading] = React.useState(false)
  const [cameraError, setCameraError] = React.useState<string | null>(null)
  const [capturedPreview, setCapturedPreview] = React.useState<string | null>(
    null
  )
  const [shutterFlash, setShutterFlash] = React.useState(false)

  const videoRef = React.useRef<HTMLVideoElement>(null)
  const streamRef = React.useRef<MediaStream | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // Sync state when props change
  React.useEffect(() => {
    setCaption(photoCaption || PRESET_PHOTOS[0].caption)
  }, [dateKey, photoCaption])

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
            height: { ideal: 960 },
          },
        }

        const stream = await navigator.mediaDevices.getUserMedia(constraints)
        streamRef.current = stream

        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }
        setCameraLoading(false)
      } catch (err: unknown) {
        console.error("Camera access error:", err)
        stopCameraStream()
        setCameraLoading(false)

        const error = err as Error
        if (
          error.name === "NotAllowedError" ||
          error.name === "PermissionDeniedError"
        ) {
          setCameraError(
            "Izin akses kamera tidak diberikan. Silakan izinkan kamera di browser atau gunakan tombol Unggah Foto."
          )
        } else if (
          error.name === "NotFoundError" ||
          error.name === "DevicesNotFoundError"
        ) {
          setCameraError("Perangkat kamera tidak ditemukan pada sistem Anda.")
        } else {
          setCameraError(
            "Gagal membuka kamera. Pastikan kamera tidak sedang dipakai oleh aplikasi lain."
          )
        }
      }
    },
    [stopCameraStream]
  )

  // Clean up camera stream on unmount
  React.useEffect(() => {
    return () => {
      stopCameraStream()
    }
  }, [stopCameraStream])

  // Handle panel switching to camera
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
    try {
      setShutterFlash(true)
      setTimeout(() => setShutterFlash(false), 180)

      const mirror = cameraFacing === "user"
      const dataUrl = captureVideoFrame(videoRef.current, mirror)
      setCapturedPreview(dataUrl)
      stopCameraStream()
    } catch (err) {
      console.error("Snap error:", err)
      setCameraError("Gagal mengambil foto dari kamera.")
    }
  }

  const handleRetakeSnap = () => {
    setCapturedPreview(null)
    startCameraStream(cameraFacing)
  }

  const handleConfirmCapturedPhoto = () => {
    if (!capturedPreview) return
    const finalCaption =
      caption || `Potret kenangan - ${formatHumanDate(dateKey)}`
    onUpdatePhoto(capturedPreview, finalCaption)
    triggerFeedback("Potret berhasil disimpan!")
    handleClosePotret()
  }

  // Handle File Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    await processUploadedFile(files[0])
    e.target.value = ""
  }

  const processUploadedFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Harap pilih berkas foto/gambar (JPG, PNG, WebP, dll.)")
      return
    }

    try {
      setIsProcessing(true)
      const compressedDataUrl = await compressImageFile(file)
      const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, "")
      const updatedCaption =
        caption && caption !== PRESET_PHOTOS[0].caption
          ? caption
          : `Foto ${fileNameWithoutExt}`

      onUpdatePhoto(compressedDataUrl, updatedCaption)
      setCaption(updatedCaption)
      triggerFeedback("Foto berhasil diunggah!")
    } catch (err) {
      console.error("Upload error:", err)
      alert("Gagal memproses gambar. Silakan coba berkas gambar lainnya.")
    } finally {
      setIsProcessing(false)
    }
  }

  // Drag & drop handlers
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

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processUploadedFile(e.dataTransfer.files[0])
    }
  }

  // Handle Unsplash presets
  const handleSelectPreset = (url: string, defaultCaption: string) => {
    onUpdatePhoto(url, caption || defaultCaption)
    triggerFeedback("Preset foto terpasang!")
  }

  // Handle Caption edit
  const handleCaptionBlur = () => {
    if (caption !== photoCaption) {
      onUpdatePhoto(currentPhoto, caption)
      triggerFeedback("Catatan disimpan!")
    }
  }

  // Handle Custom URL
  const handleCustomUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customUrl.trim()) return
    onUpdatePhoto(customUrl.trim(), caption || "Momen foto hari ini")
    setCustomUrl("")
    setActivePanel("none")
    triggerFeedback("Tautan foto diterapkan!")
  }

  // Download photo to disk
  const handleDownloadPhoto = () => {
    try {
      const a = document.createElement("a")
      a.href = currentPhoto
      a.download = `jurnalmee-kenangan-${dateKey}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } catch (err) {
      console.error("Download error:", err)
      window.open(currentPhoto, "_blank")
    }
  }

  const triggerFeedback = (msg = "Tersimpan") => {
    setFeedbackMessage(msg)
    setSavedFeedback(true)
    setTimeout(() => setSavedFeedback(false), 2400)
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
      {/* Hidden File Input for uploading */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
        aria-label="Unggah foto dari perangkat"
      />

      {/* Drag & Drop Visual Overlay */}
      {isDragOver && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center rounded-3xl bg-primary/10 backdrop-blur-xs border-2 border-dashed border-primary">
          <Upload className="h-10 w-10 text-primary animate-bounce mb-2" />
          <p className="text-sm font-bold text-foreground">
            Lepaskan gambar di sini
          </p>
          <p className="text-xs text-muted-foreground">
            Gambar otomatis dioptimasi untuk kenangan hari ini
          </p>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm transition-transform hover:scale-105"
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
            </div>
            <p className="text-[11px] text-muted-foreground">
              Potret langsung dari kamera atau unggah foto momen berharga hari ini
            </p>
          </div>
        </div>

        {/* Action Status / Feedback */}
        <div className="flex items-center gap-2">
          {isProcessing && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground animate-pulse">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Mengoptimalkan...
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
                    ✨ Potret siap disimpan sebagai kenangan hari ini.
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

                {/* Camera Viewfinder Reticle / Corner Brackets */}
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
              /* Options when photo is snapped */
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
                  Gunakan Foto Ini
                </button>
              </div>
            ) : !cameraError ? (
              /* Shutter Trigger */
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
                  className="group relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/20 p-1 shadow-lg transition-all hover:scale-105 active:scale-90 disabled:opacity-50"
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
        /* STANDARD PHOTO SHOWCASE VIEW */
        <div className="mt-4 space-y-3">
          <div className="group relative overflow-hidden rounded-2xl border border-border/80 bg-muted/40 shadow-xs">
            <img
              src={currentPhoto}
              alt={caption || "Foto kenangan"}
              className="h-60 sm:h-80 w-full object-cover transition-transform duration-700 group-hover:scale-101"
              onError={(e) => {
                ;(e.currentTarget as HTMLImageElement).src = PRESET_PHOTOS[0].url
              }}
            />

            {/* Quick action buttons floating on the top right of the photo */}
            <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-90 transition-opacity group-hover:opacity-100">
              <button
                type="button"
                onClick={handleDownloadPhoto}
                title="Unduh foto kenangan"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md hover:bg-black/80 transition-all active:scale-95 shadow-sm"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Bottom Gradient with Editable Caption */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3.5 sm:p-4 text-white">
              <div className="flex items-center gap-2">
                <span className="text-xs select-none">📸</span>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  onBlur={handleCaptionBlur}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur()
                    }
                  }}
                  placeholder="Tulis deskripsi / cerita tentang momen foto ini..."
                  className="w-full bg-transparent text-xs sm:text-sm font-medium text-white placeholder:text-white/60 focus:outline-none focus:ring-0 border-b border-transparent focus:border-white/50 pb-0.5 transition-colors"
                  title="Klik untuk mengubah catatan foto"
                />
              </div>
            </div>
          </div>

          {/* Action Toolbar: Potret Langsung, Unggah File, Tautan URL, Pilihan Momen */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {/* 1. Potret Langsung (Camera) */}
              <button
                type="button"
                onClick={handleOpenPotret}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-all hover:brightness-110 active:scale-95"
                style={{ backgroundColor: accentColor }}
              >
                <Camera className="h-4 w-4" />
                <span>Potret Sekarang</span>
              </button>

              {/* 2. Unggah File (Upload) */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-all active:scale-95 shadow-2xs"
              >
                <Upload className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Unggah Foto</span>
              </button>

              {/* 3. Pilihan Momen (Presets) Toggle */}
              <button
                type="button"
                onClick={() =>
                  setActivePanel(activePanel === "presets" ? "none" : "presets")
                }
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:scale-95 shadow-2xs ${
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
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:scale-95 shadow-2xs ${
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
                  Koleksi Foto Inspiratif:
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
                    className={`group relative h-14 w-20 sm:h-16 sm:w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      currentPhoto === p.url
                        ? "border-primary scale-105 shadow-sm"
                        : "border-transparent opacity-70 hover:opacity-100 hover:scale-102"
                    }`}
                    title={p.caption}
                  >
                    <img
                      src={p.url}
                      alt={p.caption}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="text-[10px] text-white font-bold">Pilih</span>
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
                className="rounded-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-xs shrink-0 transition-transform active:scale-95"
                style={{ backgroundColor: accentColor }}
              >
                Pasang
              </button>
              <button
                type="button"
                onClick={() => setActivePanel("none")}
                className="rounded-xl border border-border px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted shrink-0"
              >
                Batal
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
