import * as React from "react"
import { ROLE_ACCESS_LABELS } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { updateProfile } from "@/features/si-imut/api"
import {
  useInvalidateSiImut,
  useProfileQuery,
} from "@/features/si-imut/queries"

export function ProfileView() {
  const profileQuery = useProfileQuery()
  const invalidate = useInvalidateSiImut()
  const p = profileQuery.data

  const [name, setName] = React.useState("")
  const [gender, setGender] = React.useState<"L" | "P" | "">("")
  const [phone, setPhone] = React.useState("")
  const [address, setAddress] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    if (p) {
      setName(p.name)
      setGender(p.gender ?? "")
      setPhone(p.phone ?? "")
      setAddress(p.address ?? "")
    }
  }, [p])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await updateProfile({
        name,
        gender: gender || null,
        phone: phone || null,
        address: address || null,
        password: password || undefined,
      })
      toast.success("Profil berhasil diperbarui")
      setPassword("")
      invalidate(["si-imut", "profile"])
    } catch (err: any) {
      toast.error(err?.message || "Gagal memperbarui profil")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profil Akun</h1>
        <p className="text-muted-foreground text-sm">
          Kelola data akun, kontak, dan kata sandi Anda.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="bg-card border-border rounded-2xl border p-6">
          <div className="bg-primary/15 text-primary flex size-14 items-center justify-center rounded-2xl text-lg font-bold">
            {(p?.name ?? "U").slice(0, 2).toUpperCase()}
          </div>
          <h2 className="mt-4 text-lg font-bold">{p?.name ?? "..."}</h2>
          <p className="text-muted-foreground text-xs">{p?.email}</p>

          <div className="mt-5 space-y-2.5 border-t border-border pt-4 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Nomor Identitas</span>
              <span className="font-mono font-semibold">
                {p?.identity_number ?? "-"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Role Akses</span>
              <span className="font-semibold">
                {p ? (ROLE_ACCESS_LABELS[p.role_access] ?? "User") : "-"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Unit Kerja</span>
              <span className="font-semibold">{p?.unit_name ?? "-"}</span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-card border-border space-y-4 rounded-2xl border p-6 lg:col-span-2"
        >
          <h3 className="text-base font-semibold">Perbarui Informasi</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Nama Lengkap *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="border-input bg-background mt-1 h-10 w-full rounded-xl border px-3 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Jenis Kelamin</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "L" | "P" | "")}
                className="border-input bg-background mt-1 h-10 w-full rounded-xl border px-3 text-sm"
              >
                <option value="">Belum dipilih</option>
                <option value="L">Laki-Laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium">No. HP / WhatsApp</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="border-input bg-background mt-1 h-10 w-full rounded-xl border px-3 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium">
                Password Baru (opsional, min. 8 karakter)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kosongkan jika tidak mengubah"
                className="border-input bg-background mt-1 h-10 w-full rounded-xl border px-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium">Alamat</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="border-input bg-background mt-1 w-full rounded-xl border p-3 text-sm"
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" isDisabled={busy}>
              {busy ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
