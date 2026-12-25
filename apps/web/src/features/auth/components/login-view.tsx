import * as React from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import { Shield01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"

import { resolveIdentity } from "@/features/si-imut/api"
import { getSession, signIn } from "@/lib/auth-client"

const DEMO_ACCOUNTS = [
  { label: "GKM Prodi", id: "050297", note: "Rahmat Dani S (Ilkom)" },
  { label: "Kaprodi", id: "050100", note: "Kaprodi Ilkom" },
  { label: "Admin LPM", id: "010001", note: "Universitas" },
  { label: "UPM Fakultas", id: "020001", note: "FIKOM" },
  { label: "Auditor AMI", id: "070001", note: "Alfyan Rahim" },
  { label: "Observer", id: "080001", note: "Andi Rosdiana" },
  { label: "Asesor", id: "090001", note: "LAM-INFOKOM" },
  { label: "Pimpinan/PIC", id: "030001", note: "Dekan FIKOM" },
  { label: "Mahasiswa", id: "22055201001", note: "Responden Survei" },
  { label: "Super Admin", id: "000001", note: "Full Access" },
]

export function LoginView() {
  const navigate = useNavigate()
  const [identifier, setIdentifier] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!identifier.trim() || !password.trim() || isSubmitting) return

    setError(null)
    setIsSubmitting(true)
    try {
      let loginEmail = identifier.trim()
      if (!loginEmail.includes("@")) {
        const resolved = await resolveIdentity(loginEmail)
        loginEmail = resolved.email
      }

      const result = await signIn.email({
        email: loginEmail,
        password,
      })

      if (result.error) {
        setError(result.error.message || "Nomor Identitas / Password tidak sesuai")
        return
      }

      await getSession({ query: { disableCookieCache: true } })
      navigate({ to: "/dashboard" })
    } catch (err: any) {
      setError(err?.message || "Gagal masuk. Periksa koneksi atau kredensial Anda.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="bg-background text-foreground flex min-h-svh w-full items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="bg-card border-border rounded-[32px] border p-8 shadow-[0_8px_32px_rgba(15,23,20,0.06)]">
          <div className="flex flex-col items-center text-center">
            <div className="bg-primary text-primary-foreground flex size-13 items-center justify-center rounded-full shadow-md">
              <HugeiconsIcon icon={Shield01Icon} className="size-6" />
            </div>
            <h1 className="font-heading mt-4 text-2xl font-bold tracking-tight">
              Qalibra
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Sistem Informasi Penjaminan Mutu Internal
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-7 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold" htmlFor="login-identifier">
                Nomor Identitas (NIM / NIDN) atau Email
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Contoh: 050297 atau gkm.ilkom@unimerz.ac.id"
                className="border-input bg-muted/40 placeholder:text-muted-foreground focus:border-primary focus:bg-card h-11 rounded-2xl border px-4 text-sm outline-none transition-colors"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="border-input bg-muted/40 placeholder:text-muted-foreground focus:border-primary focus:bg-card h-11 rounded-2xl border px-4 text-sm outline-none transition-colors"
              />
            </div>

            {error ? (
              <div className="bg-destructive/10 text-destructive rounded-2xl px-4 py-2.5 text-xs font-medium">
                {error}
              </div>
            ) : null}

            <Button
              type="submit"
              size="lg"
              className="mt-1 h-11 w-full rounded-full font-semibold"
              isDisabled={isSubmitting}
            >
              {isSubmitting ? "Memverifikasi..." : "Masuk ke Qalibra"}
            </Button>

            <div className="text-center">
              <Link
                to="/"
                className="text-muted-foreground hover:text-primary text-xs font-medium"
              >
                ← Kembali ke Beranda Publik
              </Link>
            </div>
          </form>
        </div>

        {/* Quick Demo Role Switcher */}
        <div className="bg-card border-border rounded-[24px] border p-4 shadow-xs">
          <p className="text-muted-foreground mb-2.5 text-[11px] font-semibold uppercase tracking-wider">
            Uji Cepat Multi-Role (Password: 12345678)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  setIdentifier(acc.id)
                  setPassword("12345678")
                  setError(null)
                }}
                title={`${acc.label} — ${acc.note} (${acc.id})`}
                className="bg-muted hover:bg-secondary hover:text-primary rounded-full px-3 py-1 text-xs font-medium transition-colors"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
