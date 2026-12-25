import * as React from "react"
import { Link } from "@tanstack/react-router"
import { RoleAccess } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { createAccreditationCategory } from "@/features/si-imut/api"
import { XlsxImportModal } from "@/features/si-imut/components/xlsx-import-modal"
import {
  useAccreditationCategoriesQuery,
  useAccreditationCriteriaQuery,
  useInvalidateSiImut,
} from "@/features/si-imut/queries"
import { useSession } from "@/lib/auth-client"

export function InstrumentsView() {
  const { data: session } = useSession()
  const roleAccess = Number(
    (session?.user as { roleAccess?: number } | undefined)?.roleAccess ?? 10
  )
  const canManage = roleAccess === RoleAccess.ADMIN_LPM

  const catsQuery = useAccreditationCategoriesQuery()
  const invalidate = useInvalidateSiImut()
  const categories = catsQuery.data ?? []

  const [selectedCatId, setSelectedCatId] = React.useState("")
  React.useEffect(() => {
    if (!selectedCatId && categories.length > 0) {
      setSelectedCatId(categories[0].id)
    }
  }, [categories, selectedCatId])

  const criteriaQuery = useAccreditationCriteriaQuery(selectedCatId || null)

  // Centered small modal for adding Category (3 fields)
  const [showAddCat, setShowAddCat] = React.useState(false)
  const [catCode, setCatCode] = React.useState("")
  const [catName, setCatName] = React.useState("")
  const [catAgency, setCatAgency] = React.useState("LAM-INFOKOM")
  const [showImport, setShowImport] = React.useState(false)
  const [busy, setBusy] = React.useState(false)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Instrumen & Kriteria Akreditasi
          </h1>
          <p className="text-muted-foreground text-sm">
            Kelola instrumen BAN-PT / LAM beserta bobot dan rubrik penilaian poin 1–4.
          </p>
        </div>
        {canManage ? (
          <Button
            className="rounded-full px-5"
            onPress={() => setShowAddCat(true)}
          >
            + Tambah Kategori
          </Button>
        ) : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Categories */}
        <div className="bg-card border-border space-y-1.5 rounded-[28px] border p-4 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-4">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCatId(c.id)}
              className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-xs transition-all ${
                selectedCatId === c.id
                  ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="text-[11px] opacity-80">{c.code}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  selectedCatId === c.id
                    ? "bg-white/20 text-white"
                    : "bg-muted text-foreground"
                }`}
              >
                {c.criteria_count ?? 0}
              </span>
            </button>
          ))}
        </div>

        {/* Right: Criteria */}
        <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <h2 className="text-base font-bold">Daftar Kriteria & Bobot</h2>
            {canManage && selectedCatId ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full px-4"
                  onPress={() => setShowImport(true)}
                >
                  ↑ Import .xlsx
                </Button>
                <Link
                  to="/accreditation/instruments/$categoryId/new"
                  params={{ categoryId: selectedCatId }}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold transition-colors"
                >
                  + Tambah Kriteria
                </Link>
              </div>
            ) : null}
          </div>

          <div className="mt-4 space-y-3">
            {(criteriaQuery.data ?? []).length === 0 ? (
              <p className="text-muted-foreground py-10 text-center text-xs">
                Belum ada butir kriteria pada instrumen ini.
              </p>
            ) : (
              (criteriaQuery.data ?? []).map((cr) => (
                <div
                  key={cr.id}
                  className="border-border rounded-2xl border p-4 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="bg-secondary text-primary rounded-full px-3 py-0.5 text-xs font-bold">
                      {cr.item_code} • {cr.criteria_group}
                    </span>
                    <span className="bg-muted rounded-full px-3 py-0.5 text-xs font-semibold">
                      Bobot: {cr.weight}
                    </span>
                  </div>
                  <p className="mt-2 font-medium">{cr.description}</p>
                  {cr.score_4_desc ? (
                    <p className="text-muted-foreground mt-1.5 text-xs">
                      <strong>Rubrik Poin 4:</strong> {cr.score_4_desc}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Centered Small Modal: Tambah Kategori (3 fields) */}
      {showAddCat ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setShowAddCat(false)}
        >
          <div
            className="bg-card border-border w-full max-w-md rounded-[28px] border p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold">Tambah Kategori Akreditasi</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                if (!catCode.trim() || !catName.trim()) return
                setBusy(true)
                try {
                  await createAccreditationCategory({
                    code: catCode,
                    name: catName,
                    agency: catAgency,
                  })
                  toast.success("Kategori akreditasi ditambahkan")
                  setCatCode("")
                  setCatName("")
                  setShowAddCat(false)
                  invalidate(["si-imut", "accred"])
                } finally {
                  setBusy(false)
                }
              }}
              className="mt-4 space-y-3.5"
            >
              <div>
                <label className="text-xs font-semibold">Kode Instrumen *</label>
                <input
                  type="text"
                  value={catCode}
                  onChange={(e) => setCatCode(e.target.value)}
                  placeholder="Contoh: 02 LAM-INFOKOM"
                  className="border-input bg-muted/40 mt-1 h-10 w-full rounded-xl border px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Nama Kategori *</label>
                <input
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="IAPS Magister LAM-INFOKOM"
                  className="border-input bg-muted/40 mt-1 h-10 w-full rounded-xl border px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Lembaga *</label>
                <input
                  type="text"
                  value={catAgency}
                  onChange={(e) => setCatAgency(e.target.value)}
                  className="border-input bg-muted/40 mt-1 h-10 w-full rounded-xl border px-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onPress={() => setShowAddCat(false)}
                >
                  Batal
                </Button>
                <Button type="submit" className="rounded-full" isDisabled={busy}>
                  Simpan
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <XlsxImportModal
        open={showImport}
        onClose={() => setShowImport(false)}
        title="Import Kriteria Akreditasi (.xlsx)"
        description="Unggah daftar kriteria, bobot, dan rubrik penilaian skor 1–4 sekaligus."
        templateUrl="/internal/import/templates/accreditation-criteria"
        importUrl={`/internal/import/accreditation-criteria/${selectedCatId}`}
        onSuccess={() => invalidate(["si-imut", "accreditation"])}
      />
    </div>
  )
}
