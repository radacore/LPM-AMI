import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { createCycle, createVersion } from "@/features/si-imut/api"
import {
  useInvalidateSiImut,
  useMasterBootstrapQuery,
} from "@/features/si-imut/queries"

export function CyclesView() {
  const bootstrap = useMasterBootstrapQuery()
  const invalidate = useInvalidateSiImut()

  const [yearLabel, setYearLabel] = React.useState("2026-2027")
  const [semester, setSemester] = React.useState<"GANJIL" | "GENAP">("GANJIL")
  const [skNumber, setSkNumber] = React.useState("")
  const [verCode, setVerCode] = React.useState("V3")
  const [verName, setVerName] = React.useState("")
  const [verYear, setVerYear] = React.useState(new Date().getFullYear())
  const [busy, setBusy] = React.useState(false)

  const handleAddCycle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!yearLabel.trim()) return
    setBusy(true)
    try {
      await createCycle({
        year_label: yearLabel,
        semester,
        sk_number: skNumber || undefined,
      })
      toast.success("Siklus SPMI berhasil ditambahkan")
      setSkNumber("")
      invalidate(["si-imut", "bootstrap"])
    } catch (err: any) {
      toast.error(err?.message || "Gagal menambah siklus")
    } finally {
      setBusy(false)
    }
  }

  const handleAddVersion = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!verCode.trim() || !verName.trim()) return
    setBusy(true)
    try {
      await createVersion({
        code: verCode,
        name: verName,
        effective_year: verYear,
      })
      toast.success("Versi Dokumen SPMI berhasil ditambahkan")
      setVerName("")
      invalidate(["si-imut", "bootstrap"])
    } catch (err: any) {
      toast.error(err?.message || "Gagal menambah versi")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Siklus & Versi Dokumen SPMI
        </h1>
        <p className="text-muted-foreground text-sm">
          Kelola periode tahun akademik SPMI dan versi standar mutu (khusus Admin LPM & Super Admin).
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Siklus SPMI */}
        <div className="bg-card border-border rounded-2xl border p-5">
          <h2 className="text-base font-semibold">Periode / Siklus SPMI</h2>
          <form onSubmit={handleAddCycle} noValidate className="mt-4 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={yearLabel}
              onChange={(e) => setYearLabel(e.target.value)}
              placeholder="2026-2027"
              className="border-input bg-background h-9 rounded-xl border px-3 text-sm"
            />
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value as "GANJIL" | "GENAP")}
              className="border-input bg-background h-9 rounded-xl border px-3 text-sm"
            >
              <option value="GANJIL">Ganjil</option>
              <option value="GENAP">Genap</option>
            </select>
            <input
              type="text"
              value={skNumber}
              onChange={(e) => setSkNumber(e.target.value)}
              placeholder="Nomor SK (opsional)"
              className="border-input bg-background h-9 rounded-xl border px-3 text-sm"
            />
            <div className="sm:col-span-3">
              <Button type="submit" size="sm" isDisabled={busy}>
                + Tambah Siklus
              </Button>
            </div>
          </form>

          <div className="mt-4 divide-y divide-border rounded-xl border border-border">
            {(bootstrap.data?.cycles ?? []).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold">
                    {c.year_label} — {c.semester}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    SK: {c.sk_number || "-"}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {c.is_active ? "Aktif" : "Nonaktif"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Versi Dokumen SPMI */}
        <div className="bg-card border-border rounded-2xl border p-5">
          <h2 className="text-base font-semibold">Versi Dokumen SPMI</h2>
          <form onSubmit={handleAddVersion} noValidate className="mt-4 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={verCode}
              onChange={(e) => setVerCode(e.target.value)}
              placeholder="Kode (V3)"
              className="border-input bg-background h-9 rounded-xl border px-3 text-sm"
            />
            <input
              type="text"
              value={verName}
              onChange={(e) => setVerName(e.target.value)}
              placeholder="Nama Versi"
              className="border-input bg-background h-9 rounded-xl border px-3 text-sm"
            />
            <input
              type="number"
              value={verYear}
              onChange={(e) => setVerYear(Number(e.target.value))}
              placeholder="Tahun"
              className="border-input bg-background h-9 rounded-xl border px-3 text-sm"
            />
            <div className="sm:col-span-3">
              <Button type="submit" size="sm" isDisabled={busy}>
                + Tambah Versi
              </Button>
            </div>
          </form>

          <div className="mt-4 divide-y divide-border rounded-xl border border-border">
            {(bootstrap.data?.versions ?? []).map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold">
                    {v.code} — {v.name}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Berlaku sejak: {v.effective_year || "-"}
                  </p>
                </div>
                <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                  {v.is_active ? "Aktif" : "Arsip"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
