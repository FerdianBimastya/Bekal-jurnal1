import * as React from "react"
import {
  X,
  Mail,
  Lock,
  User as UserIcon,
  Sparkles,
  Cloud,
  CheckCircle2,
  AlertCircle,
  LogOut,
  KeyRound,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
} from "lucide-react"
import type { User } from "@supabase/supabase-js"
import {
  isSupabaseConfigured,
  getSupabaseUrl,
  getSupabaseAnonKey,
  saveSupabaseConfig,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  signOutUser,
} from "@/lib/supabase"

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  user: User | null
  onUserChange: (user: User | null) => void
  onManualSync?: () => void
  accentColor?: string
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  onUserChange,
  onManualSync,
  accentColor = "#ff3d4a",
}) => {
  const [tab, setTab] = React.useState<"login" | "register" | "config">("login")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [fullName, setFullName] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null)

  // Supabase config fields
  const [supabaseUrl, setSupabaseUrl] = React.useState(getSupabaseUrl())
  const [supabaseKey, setSupabaseKey] = React.useState(getSupabaseAnonKey())
  const isConfigured = isSupabaseConfigured()

  React.useEffect(() => {
    if (isOpen) {
      setErrorMessage(null)
      setSuccessMessage(null)
      setSupabaseUrl(getSupabaseUrl())
      setSupabaseKey(getSupabaseAnonKey())
    }
  }, [isOpen])

  if (!isOpen) return null

  // Handler Submit Login / Register
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!isConfigured) {
      setTab("config")
      setErrorMessage("Silakan lengkapi Supabase URL dan Anon Key terlebih dahulu.")
      return
    }

    setLoading(true)
    try {
      if (tab === "login") {
        const { user: loggedInUser } = await signInWithEmail(email, password)
        if (loggedInUser) {
          onUserChange(loggedInUser)
          setSuccessMessage("Berhasil masuk! Catatan akan disinkronkan ke cloud.")
          setTimeout(() => onClose(), 1200)
        }
      } else if (tab === "register") {
        const { user: newUser } = await signUpWithEmail(email, password, fullName)
        if (newUser) {
          onUserChange(newUser)
          setSuccessMessage("Pendaftaran berhasil! Akun cloud Anda telah aktif.")
          setTimeout(() => onClose(), 1200)
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Terjadi kesalahan saat otentikasi.")
    } finally {
      setLoading(false)
    }
  }

  // Handler Login Google
  const handleGoogleLogin = async () => {
    setErrorMessage(null)
    if (!isConfigured) {
      setTab("config")
      setErrorMessage("Silakan lengkapi Supabase URL dan Anon Key terlebih dahulu.")
      return
    }
    setLoading(true)
    try {
      await signInWithGoogle()
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal masuk dengan Google.")
      setLoading(false)
    }
  }

  // Handler Logout
  const handleLogout = async () => {
    setLoading(true)
    try {
      await signOutUser()
      onUserChange(null)
      setSuccessMessage("Anda telah keluar dari akun.")
      setTimeout(() => onClose(), 1000)
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal logout.")
    } finally {
      setLoading(false)
    }
  }

  // Handler Simpan Konfigurasi Supabase
  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabaseUrl.startsWith("https://")) {
      setErrorMessage("Supabase URL harus dimulai dengan https://")
      return
    }
    if (supabaseKey.length < 20) {
      setErrorMessage("Supabase Anon Key tidak valid.")
      return
    }

    saveSupabaseConfig(supabaseUrl, supabaseKey)
    setSuccessMessage("Konfigurasi Supabase berhasil disimpan!")
    setTimeout(() => {
      setTab("login")
      setSuccessMessage(null)
    }, 1200)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-background/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Tombol Tutup */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* ------------------------------------------------------------- */}
        {/* TAMPILAN JIKA USER SUDAH LOGIN                                */}
        {/* ------------------------------------------------------------- */}
        {user ? (
          <div className="space-y-5 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border shadow-sm" style={{ backgroundColor: `${accentColor}18`, borderColor: `${accentColor}40` }}>
              <UserIcon className="h-8 w-8" style={{ color: accentColor }} />
            </div>

            <div>
              <h3 className="font-serif text-xl font-bold text-foreground">
                {user.user_metadata?.full_name || "Pengguna Terdaftar"}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">{user.email}</p>
            </div>

            <div className="rounded-2xl border border-border/80 bg-muted/40 p-3.5 text-left text-xs space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                <ShieldCheck className="h-4 w-4" />
                <span>Privasi Terlindungi (Row Level Security)</span>
              </div>
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                Catatan, jurnal keuangan, dan bekal ibadah Anda tersimpan di cloud pribadi yang terenkripsi dan terikat hanya pada akun ini.
              </p>
            </div>

            {successMessage && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2">
              {onManualSync && (
                <button
                  type="button"
                  onClick={onManualSync}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white shadow-sm transition-transform active:scale-95 cursor-pointer"
                  style={{ backgroundColor: accentColor }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Sinkronkan Data Sekarang</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar dari Akun</span>
              </button>
            </div>
          </div>
        ) : (
          /* ------------------------------------------------------------- */
          /* TAMPILAN LOGIN / REGISTER / CONFIG UNTUK TAMU                 */
          /* ------------------------------------------------------------- */
          <div>
            {/* Header Dialog */}
            <div className="flex items-center gap-3 pb-4 border-b border-border/60">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-2xl border shrink-0"
                style={{
                  backgroundColor: `${accentColor}18`,
                  borderColor: `${accentColor}35`,
                  color: accentColor,
                }}
              >
                <Cloud className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold tracking-tight text-foreground">
                  Akun & Sinkronisasi Cloud
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Simpan catatan jurnal & bekal ibadah agar tidak hilang
                </p>
              </div>
            </div>

            {/* Tab Navigasi */}
            <div className="mt-4 flex rounded-xl border border-border/70 bg-muted/40 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setTab("login")
                  setErrorMessage(null)
                }}
                className={`flex-1 rounded-lg py-1.5 transition-all cursor-pointer ${
                  tab === "login"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("register")
                  setErrorMessage(null)
                }}
                className={`flex-1 rounded-lg py-1.5 transition-all cursor-pointer ${
                  tab === "register"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Daftar Baru
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("config")
                  setErrorMessage(null)
                }}
                className={`flex-1 rounded-lg py-1.5 transition-all cursor-pointer ${
                  tab === "config"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Kunci Cloud
              </button>
            </div>

            {/* Pesan Error / Sukses */}
            {errorMessage && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-500/10 p-2.5 text-xs text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}
            {successMessage && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-500/10 p-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* TAB 1 & 2: LOGIN / REGISTER */}
            {tab !== "config" ? (
              <div className="mt-4 space-y-4">
                {/* Tombol Google 1-Klik */}
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-card py-2.5 text-xs font-bold text-foreground hover:bg-muted/50 transition-all cursor-pointer active:scale-95 shadow-2xs"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Lanjutkan dengan Google</span>
                </button>

                <div className="flex items-center gap-2 text-[11px] text-muted-foreground/70">
                  <div className="h-px flex-1 bg-border" />
                  <span>atau gunakan email</span>
                  <div className="h-px flex-1 bg-border" />
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                  {tab === "register" && (
                    <div>
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                        Nama Lengkap
                      </label>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ferdian"
                          className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Kata Sandi (Password)
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl py-2.5 text-xs font-bold text-white shadow-sm transition-transform active:scale-95 cursor-pointer mt-2"
                    style={{ backgroundColor: accentColor }}
                  >
                    {loading
                      ? "Memproses..."
                      : tab === "login"
                      ? "Masuk ke Akun"
                      : "Buat Akun Sekarang"}
                  </button>
                </form>

                {/* Mode Tamu (Tanpa Login) */}
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-xs text-muted-foreground hover:text-foreground underline transition-colors cursor-pointer"
                  >
                    Lanjut sebagai Tamu (Mode Offline Lokal)
                  </button>
                </div>
              </div>
            ) : (
              /* TAB 3: KONFIGURASI SUPABASE (URL & KEY) */
              <form onSubmit={handleSaveConfig} className="mt-4 space-y-3">
                <div className="rounded-xl border border-border/80 bg-muted/40 p-2.5 text-[11px] text-muted-foreground leading-relaxed">
                  Masukkan <strong>Project URL</strong> dan <strong>Anon Key</strong> dari dashboard Supabase Anda (Settings ➡️ API).
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Supabase Project URL
                  </label>
                  <input
                    type="url"
                    required
                    value={supabaseUrl}
                    onChange={(e) => setSupabaseUrl(e.target.value)}
                    placeholder="https://xyzcompany.supabase.co"
                    className="w-full rounded-xl border border-border bg-background py-2 px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Supabase Anon Key
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={supabaseKey}
                    onChange={(e) => setSupabaseKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                    className="w-full rounded-xl border border-border bg-background py-2 px-3 text-xs font-mono text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl py-2.5 text-xs font-bold text-white shadow-sm transition-transform active:scale-95 cursor-pointer"
                  style={{ backgroundColor: accentColor }}
                >
                  Simpan Konfigurasi Cloud
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
