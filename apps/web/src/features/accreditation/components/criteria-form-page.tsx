import * as React from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { ACCREDITATION_CRITERIA_GROUPS } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { createAccreditationCriteria } from "@/features/si-imut/api"
import {
  useAccreditationCategoriesQuery,
  useInvalidateSiImut,
} from "@/features/si-imut/queries"

export function CriteriaFormPage({ categoryId }: { categoryId: string }) {
  const navigate = useNavigate()
  const invalidate = useInvalidateSiImut()
  const catsQuery = useAccreditationCategoriesQuery()
  const category = (catsQuery.data ?? []).find((c) => c.id === categoryId)

  const [form, setForm] = React.useState({
    criteria_group: ACCREDITATION_CRITERIA_GROUPS[2] as string,
    item_code: "",
    sub_element: "",
    weight: 2,
    description: "",
    score_4_desc: "",
    score_3_desc: "",
    score_2_desc: "",
    score_1_desc: "",
  })
  const [busy, setBusy] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.item_code.trim() || !form.description.trim()) {
      toast.error("Kode butir dan deskripsi wajib diisi")
      return
    }
    setBusy(true)
    try {
      await createAccreditationCriteria(categoryId, form)
      toast.success("Kriteria akreditasi berhasil ditambahkan!")
      invalidate(["si-imut", "accred"])
      navigate({ to: "/accreditation/instruments" })
    } catch (err: any) {
      toast.error(err?.message || "Gagal menambah kriteria")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link
          to="/accreditation/instruments"
          className="text-muted-foreground hover:text-primary text-xs font-semibold"
        >
          ← Kembali ke Instrumen Akreditasi
        </Link>
        <h1 className="font-heading mt-1 text-2xl font-bold tracking-tight">
          Tambah Kriteria & Rubrik Penilaian
        </h1>
        <p className="text-muted-foreground text-sm">
          Instrumen: {category ? `${category.code} — ${category.name}` : "..."}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-card border-border space-y-5 rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)]"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold">Kelompok Kriteria *</label>
            <select
              value={form.criteria_group}
              onChange={(e) =>
                setForm((f) => ({ ...f, criteria_group: e.target.value }))
              }
              className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-3.5 text-sm"
            >
              {ACCREDITATION_CRITERIA_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Bobot *</label>
            <input
              type="number"
              step="0.5"
              value={form.weight}
              onChange={(e) =>
                setForm((f) => ({ ...f, weight: Number(e.target.value) }))
              }
              className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-4 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold">Kode Butir *</label>
            <input
              type="text"
              value={form.item_code}
              onChange={(e) =>
                setForm((f) => ({ ...f, item_code: e.target.value }))
              }
              placeholder="Contoh: C1.2"
              className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-4 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Sub Elemen</label>
            <input
              type="text"
              value={form.sub_element}
              onChange={(e) =>
                setForm((f) => ({ ...f, sub_element: e.target.value }))
              }
              placeholder="Contoh: Kesesuaian VMTS"
              className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-4 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold">Deskripsi Kriteria *</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
            className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-4 text-sm outline-none"
          />
        </div>

        <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Indikator Sesuai (Poin 4)
            </label>
            <textarea
              rows={2}
              value={form.score_4_desc}
              onChange={(e) =>
                setForm((f) => ({ ...f, score_4_desc: e.target.value }))
              }
              className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-3 text-sm outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              Indikator Observasi (Poin 3)
            </label>
            <textarea
              rows={2}
              value={form.score_3_desc}
              onChange={(e) =>
                setForm((f) => ({ ...f, score_3_desc: e.target.value }))
              }
              className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-3 text-sm outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-orange-700 dark:text-orange-400">
              Indikator KTs Minor (Poin 2)
            </label>
            <textarea
              rows={2}
              value={form.score_2_desc}
              onChange={(e) =>
                setForm((f) => ({ ...f, score_2_desc: e.target.value }))
              }
              className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-3 text-sm outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-rose-700 dark:text-rose-400">
              Indikator KTs Mayor (Poin 1)
            </label>
            <textarea
              rows={2}
              value={form.score_1_desc}
              onChange={(e) =>
                setForm((f) => ({ ...f, score_1_desc: e.target.value }))
              }
              className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-3 text-sm outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full px-5"
            onPress={() => navigate({ to: "/accreditation/instruments" })}
          >
            Batal
          </Button>
          <Button type="submit" className="rounded-full px-6" isDisabled={busy}>
            {busy ? "Menyimpan..." : "Simpan Kriteria"}
          </Button>
        </div>
      </form>
    </div>
  )
}
