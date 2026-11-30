import * as React from "react"
import {
  CalendarDays,
  Camera,
  Download,
  ExternalLink,
  Eye,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Maximize2,
  Search,
  Sparkles,
  X,
} from "lucide-react"
import type { DailyJournalDetail } from "@/types/journal"
import { formatHumanDate } from "@/lib/journal-storage"

interface ArchiveMemoriesSectionProps {
  details: Record<string, DailyJournalDetail>
  accentColor: string
  onSelectDate: (dateKey: string) => void
}

type ViewMode = "polaroid" | "grid" | "timeline"
type TimeFilter = "all" | "this-month"

export const ArchiveMemoriesSection: React.FC<ArchiveMemoriesSectionProps> = ({
  details,
  accentColor,
  onSelectDate,
}) => {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [viewMode, setViewMode] = React.useState<ViewMode>("polaroid")
  const [timeFilter, setTimeFilter] = React.useState<TimeFilter>("all")
  const [selectedPhotoModal, setSelectedPhotoModal] = React.useState<{
    url: string
    caption?: string
    dateKey: string
  } | null>(null)

  // Extract all entries that have photos (supports multi-photo per day!)
  const photoEntries = React.useMemo(() => {
    const list: Array<{
      id: string
      dateKey: string
      photoUrl: string
      caption: string
      title: string
    }> = []

    Object.values(details).forEach((d) => {
      if (d.photos && d.photos.length > 0) {
        d.photos.forEach((p, idx) => {
          list.push({
            id: p.id || `${d.dateKey}-${idx}`,
            dateKey: d.dateKey,
            photoUrl: p.url,
            caption: p.caption || d.photoCaption || d.title || `Kenangan foto ${idx + 1}`,
            title: d.title || "Kenangan",
          })
        })
      } else if (d.photoUrl && d.photoUrl.trim().length > 0) {
        list.push({
          id: `${d.dateKey}-cover`,
          dateKey: d.dateKey,
          photoUrl: d.photoUrl,
          caption: d.photoCaption || d.title || "Momen foto hari ini",
          title: d.title || "Kenangan",
        })
      }
    })

    return list.sort((a, b) => b.dateKey.localeCompare(a.dateKey))
  }, [details])

  const now = new Date()
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`

  // Filter photos based on search and time filter
  const filteredPhotos = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim()

    return photoEntries.filter((item) => {
      // Time filter
      if (timeFilter === "this-month" && !item.dateKey.startsWith(currentMonthPrefix)) {
        return false
      }

      // Search query
      if (!q) return true
      const matchesDate =
        item.dateKey.includes(q) ||
        formatHumanDate(item.dateKey).toLowerCase().includes(q)
      const matchesCaption = item.caption.toLowerCase().includes(q)
      const matchesTitle = item.title.toLowerCase().includes(q)

      return matchesDate || matchesCaption || matchesTitle
    })
  }, [photoEntries, timeFilter, currentMonthPrefix, searchQuery])

  // Group photos by Month & Year for timeline
  const groupedByMonth = React.useMemo(() => {
    const groups: { monthLabel: string; items: typeof filteredPhotos }[] = []
    filteredPhotos.forEach((item) => {
      const parts = item.dateKey.split("-")
      if (parts.length < 2) return
      const date = new Date(Number(parts[0]), Number(parts[1]) - 1, 1)
      const monthLabel = new Intl.DateTimeFormat("id-ID", {
        month: "long",
        year: "numeric",
      }).format(date)

      const lastGroup = groups[groups.length - 1]
      if (lastGroup && lastGroup.monthLabel === monthLabel) {
        lastGroup.items.push(item)
      } else {
        groups.push({ monthLabel, items: [item] })
      }
    })
    return groups
  }, [filteredPhotos])

  const handleDownload = (photoUrl: string, dateKey: string) => {
    try {
      const a = document.createElement("a")
      a.href = photoUrl
      a.download = `kenangan-${dateKey}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } catch {
      window.open(photoUrl, "_blank")
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 animate-in fade-in duration-300">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/70 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-xs"
              style={{ backgroundColor: accentColor }}
            >
              <Camera className="h-4 w-4" />
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              Album Kenangan Foto
            </h2>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
              {photoEntries.length} Foto
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Galeri visual momen berharga yang kamu potret dan abadikan dari hari ke hari.
          </p>
        </div>

        {/* Search Box */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari foto berdasarkan catatan / tanggal..."
            className="w-full rounded-2xl border border-border bg-card py-2 pl-9 pr-8 text-xs font-medium placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none shadow-2xs transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Chips & View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Time Filters */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTimeFilter("all")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
              timeFilter === "all"
                ? "bg-foreground text-background shadow-xs"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <Sparkles className="h-3 w-3 text-amber-500" />
            <span>Semua Foto</span>
            <span className="rounded-full bg-background/20 px-1.5 py-0.2 text-[10px]">
              {photoEntries.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTimeFilter("this-month")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
              timeFilter === "this-month"
                ? "bg-foreground text-background shadow-xs"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarDays className="h-3 w-3" />
            <span>Bulan Ini</span>
          </button>
        </div>

        {/* View Switcher: Polaroid, Grid, Timeline */}
        <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/50 p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setViewMode("polaroid")}
            title="Tampilan Polaroid Klasik"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
              viewMode === "polaroid"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Polaroid</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("grid")}
            title="Tampilan Grid Galeri Modern"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
              viewMode === "grid"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Galeri</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("timeline")}
            title="Tampilan Linimasa Waktu"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
              viewMode === "timeline"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Linimasa</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filteredPhotos.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/60 p-10 sm:p-14 text-center space-y-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto">
            <Camera className="h-8 w-8" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-foreground">
            {searchQuery
              ? "Tidak ada foto kenangan yang cocok dengan pencarianmu."
              : "Belum ada foto kenangan yang tersimpan."}
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Abadikan momen berhargamu setiap hari menggunakan fitur <strong>Potret Kamera</strong> atau <strong>Unggah Foto</strong> pada bagian Foto Kenangan di menu Jurnal.
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
            >
              Reset Pencarian
            </button>
          )}
        </div>
      ) : viewMode === "polaroid" ? (
        /* ================= 1. POLAROID ALBUM VIEW ================= */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 pt-2">
          {filteredPhotos.map((item) => (
            <div
              key={item.dateKey}
              className="group relative flex flex-col justify-between rounded-3xl bg-card border border-border/90 p-4 pb-4.5 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1.5"
            >
              {/* Tape Stamp with Date */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-100/95 dark:bg-amber-950/90 border border-amber-300/80 dark:border-amber-800/60 px-3.5 py-0.5 rounded-xs text-[10px] font-bold text-amber-900 dark:text-amber-200 shadow-2xs rotate-[-1deg] z-10">
                {formatHumanDate(item.dateKey)}
              </div>

              {/* Photo Frame Container */}
              <div className="mt-2.5 relative overflow-hidden rounded-2xl bg-neutral-950 aspect-4/3 group/photo shadow-inner">
                <img
                  src={item.photoUrl}
                  alt={item.caption}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  onError={(e) => {
                    ;(e.currentTarget as HTMLImageElement).src =
                      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80"
                  }}
                />

                {/* Hover overlay with Zoom & Download actions */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-end justify-between p-3 text-white">
                  <span className="text-[11px] font-medium text-white/90 line-clamp-1">
                    {formatHumanDate(item.dateKey)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownload(item.photoUrl, item.dateKey)}
                      title="Unduh foto"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 hover:bg-white/40 text-white backdrop-blur-md transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPhotoModal({
                          url: item.photoUrl,
                          caption: item.caption,
                          dateKey: item.dateKey,
                        })
                      }
                      title="Perbesar foto"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 hover:bg-white/40 text-white backdrop-blur-md transition-colors"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Handwritten Note Style Caption */}
              <div className="mt-3.5 space-y-2 flex-1 flex flex-col justify-between">
                <p
                  className="font-caveat text-lg sm:text-xl text-foreground leading-snug line-clamp-2 min-h-[2.8rem] font-medium"
                  title={item.caption}
                >
                  &ldquo;{item.caption}&rdquo;
                </p>

                <div className="flex items-center justify-between pt-2.5 border-t border-border/60 text-xs">
                  <span className="text-muted-foreground text-[11px]">
                    📸 Kenangan Visual
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectDate(item.dateKey)}
                    className="inline-flex items-center gap-1 font-bold text-primary hover:underline transition-all group-hover:translate-x-0.5"
                  >
                    <span>Buka Hari Ini</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : viewMode === "grid" ? (
        /* ================= 2. CLEAN GALLERY GRID VIEW ================= */
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
          {filteredPhotos.map((item) => (
            <div
              key={item.dateKey}
              onClick={() =>
                setSelectedPhotoModal({
                  url: item.photoUrl,
                  caption: item.caption,
                  dateKey: item.dateKey,
                })
              }
              className="group relative cursor-pointer overflow-hidden rounded-2xl bg-neutral-950 aspect-square border border-border/80 shadow-xs hover:shadow-lg transition-all"
            >
              <img
                src={item.photoUrl}
                alt={item.caption}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108"
              />

              {/* Subtle top date badge */}
              <div className="absolute top-2 left-2 z-10">
                <span className="rounded-full bg-black/60 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                  {item.dateKey}
                </span>
              </div>

              {/* Bottom gradient with caption */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3 text-white">
                <p className="font-caveat text-base sm:text-lg line-clamp-2 leading-tight">
                  &ldquo;{item.caption}&rdquo;
                </p>
                <span className="text-[10px] text-white/80 mt-1 font-medium">
                  {formatHumanDate(item.dateKey)}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* ================= 3. PHOTO TIMELINE VIEW ================= */
        <div className="space-y-7 pl-2 sm:pl-4 pt-1">
          {groupedByMonth.map((group) => (
            <div key={group.monthLabel} className="space-y-4">
              {/* Month Ribbon */}
              <div className="sticky top-16 z-10 flex items-center gap-2">
                <span
                  className="rounded-full px-3.5 py-1 text-xs font-bold text-white shadow-xs"
                  style={{ backgroundColor: accentColor }}
                >
                  {group.monthLabel}
                </span>
                <span className="h-px flex-1 bg-border/80" />
              </div>

              {/* Photos inside this month */}
              <div className="relative pl-6 sm:pl-8 space-y-4 before:absolute before:left-2 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-border/80">
                {group.items.map((item) => (
                  <div
                    key={item.dateKey}
                    className="group relative rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-xs transition-all hover:border-primary/60 hover:shadow-md flex flex-col sm:flex-row items-center gap-4"
                  >
                    {/* Node Dot */}
                    <span
                      className="absolute -left-[27px] sm:-left-[35px] top-6 h-3.5 w-3.5 rounded-full border-2 border-background bg-foreground shadow-xs transition-transform group-hover:scale-125"
                      style={{ backgroundColor: accentColor }}
                    />

                    {/* Photo Thumbnail */}
                    <div
                      onClick={() =>
                        setSelectedPhotoModal({
                          url: item.photoUrl,
                          caption: item.caption,
                          dateKey: item.dateKey,
                        })
                      }
                      className="cursor-pointer relative h-36 w-full sm:w-48 shrink-0 overflow-hidden rounded-xl bg-neutral-900 border border-border/80 group/thumb"
                    >
                      <img
                        src={item.photoUrl}
                        alt={item.caption}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover/thumb:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <Eye className="h-5 w-5" />
                      </div>
                    </div>

                    {/* Photo Info */}
                    <div className="flex-1 space-y-2 min-w-0 w-full">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">
                          {formatHumanDate(item.dateKey)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectDate(item.dateKey)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                        >
                          <span>Buka di Kalender</span>
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </div>

                      <p className="font-caveat text-lg sm:text-xl text-foreground font-medium leading-snug">
                        &ldquo;{item.caption}&rdquo;
                      </p>

                      <p className="text-[11px] text-muted-foreground">
                        Diabadikan pada tanggal {item.dateKey}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox / Zoom Photo Modal */}
      {selectedPhotoModal && (
        <div
          onClick={() => setSelectedPhotoModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full overflow-hidden rounded-3xl bg-neutral-950 border border-white/15 shadow-2xl text-white"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-black/40">
              <span className="text-xs font-bold text-neutral-200">
                {formatHumanDate(selectedPhotoModal.dateKey)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPhotoModal(null)}
                className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Photo View */}
            <div className="relative max-h-[72vh] flex items-center justify-center bg-black">
              <img
                src={selectedPhotoModal.url}
                alt={selectedPhotoModal.caption || "Foto kenangan"}
                className="max-h-[72vh] w-full object-contain"
              />
            </div>

            {/* Bottom Caption & Action */}
            <div className="p-4 bg-neutral-900 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="font-caveat text-lg sm:text-xl text-neutral-100 font-medium">
                &ldquo;{selectedPhotoModal.caption || "Momen foto hari ini"}&rdquo;
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleDownload(
                      selectedPhotoModal.url,
                      selectedPhotoModal.dateKey
                    )
                  }
                  className="rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-all"
                >
                  Unduh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetDate = selectedPhotoModal.dateKey
                    setSelectedPhotoModal(null)
                    onSelectDate(targetDate)
                  }}
                  className="rounded-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-transform active:scale-95"
                  style={{ backgroundColor: accentColor }}
                >
                  Buka di Kalender
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
