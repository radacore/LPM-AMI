import * as React from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { createSpmiItem } from "@/features/si-imut/api"
import {
  useInvalidateSiImut,
  useSpmiStandardsQuery,
} from "@/features/si-imut/queries"

export function SpmiItemFormPage({ standardId }: { standardId: string }) {
  const navigate = useNavigate()
  const invalidate = useInvalidateSiImut()
  const standardsQuery = useSpmiStandardsQuery()
  const standard = (standardsQuery.data ?? []).find((s) => s.id === standardId)

  const [itemNumber, setItemNumber] = React.useState(1)
  const [statement, setStatement] = React.useState("")
  const [strategy, setStrategy] = React.useState("")
  const [workPlan, setWorkPlan] = React.useState("")
  const [targets, setTargets] = React.useState([
    { year: "2023-2024", label: "Baseline", target: "30%" },
    { year: "2024-2025", label: "", target: "50%" },
    { year: "2025-2026", label: "", target: "80%" },
    { year: "2026-2027", label: "", target: "100%" },
  ])
  const [busy, setBusy] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!statement.trim()) {
      toast.error("Pernyataan standar wajib diisi")
      return
    }
    setBusy(true)
    try {
      await createSpmiItem(standardId, {
        item_number: itemNumber,
        statement,
        strategy: strategy || undefined,
        work_plan: workPlan || undefined,
        yearly_targets: targets.filter((t) => t.year.trim() && t.target.trim()),
      })
      toast.success("Butir indikator standar berhasil ditambahkan!")
      invalidate(["si-imut", "standards"])
      navigate({ to: "/spmi/standards" })
    } catch (err: any) {
      toast.error(err?.message || "Gagal menyimpan butir indikator")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          to="/spmi/standards"
          className="text-muted-foreground hover:text-primary text-xs font-semibold"
        >
          ← Kembali ke Standar SPMI
        </Link>
        <h1 className="font-heading mt-1 text-2xl font-bold tracking-tight">
          Tambah Butir Indikator SPMI
        </h1>
        <p className="text-muted-foreground text-sm">
          {standard ? `${standard.code} — ${standard.name}` : "Formulir lengkap pernyataan standar & target multi-tahun"}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-card border-border space-y-5 rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)]"
      >
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="text-xs font-semibold">Nomor Butir *</label>
            <input
              type="number"
              min={1}
              value={itemNumber}
              onChange={(e) => setItemNumber(Number(e.target.value))}
              className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-4 text-sm"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="text-xs font-semibold">Rencana Kerja</label>
            <input
              type="text"
              value={workPlan}
              onChange={(e) => setWorkPlan(e.target.value)}
              placeholder="Contoh: Monitoring berkala tiap akhir semester"
              className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-4 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold">Pernyataan Standar *</label>
          <textarea
            rows={4}
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
            placeholder="Tuliskan pernyataan standar mutu secara jelas dan terukur..."
            className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-4 text-sm outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-semibold">Strategi Pencapaian</label>
          <textarea
            rows={3}
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            placeholder="Jelaskan strategi untuk mencapai standar ini..."
            className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-4 text-sm outline-none"
          />
        </div>

        <div className="border-t border-border pt-4">
          <div className="mb-3 flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Indikator Kinerja Multi-Tahun
            </label>
            <button
              type="button"
              onClick={() =>
                setTargets((prev) => [
                  ...prev,
                  { year: "2027-2028", label: "", target: "100%" },
                ])
              }
              className="text-primary text-xs font-semibold hover:underline"
            >
              + Tambah Tahun
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {targets.map((t, idx) => (
              <div
                key={idx}
                className="bg-muted/40 flex items-center gap-2 rounded-2xl p-2.5"
              >
                <input
                  type="text"
                  value={t.year}
                  onChange={(e) =>
                    setTargets((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, year: e.target.value } : x
                      )
                    )
                  }
                  placeholder="2025-2026"
                  className="border-input bg-card h-9 w-28 rounded-xl border px-2.5 text-xs"
                />
                <input
                  type="text"
                  value={t.target}
                  onChange={(e) =>
                    setTargets((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, target: e.target.value } : x
                      )
                    )
                  }
                  placeholder="Target (80%)"
                  className="border-input bg-card h-9 flex-1 rounded-xl border px-2.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full px-5"
            onPress={() => navigate({ to: "/spmi/standards" })}
          >
            Batal
          </Button>
          <Button type="submit" className="rounded-full px-6" isDisabled={busy}>
            {busy ? "Menyimpan..." : "Simpan Butir Standar"}
          </Button>
        </div>
      </form>
    </div>
  )
}
