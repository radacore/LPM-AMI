import * as React from "react"
import { Link } from "@tanstack/react-router"
import { RoleAccess } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog"
import { createSpmiStandard, deleteSpmiStandard } from "@/features/si-imut/api"
import { XlsxImportModal } from "@/features/si-imut/components/xlsx-import-modal"
import {
  useInvalidateSiImut,
  useMasterBootstrapQuery,
  useSpmiStandardsQuery,
} from "@/features/si-imut/queries"
import { useSession } from "@/lib/auth-client"

export function StandardsView() {
  const { data: session } = useSession()
  const roleAccess = Number(
    (session?.user as { roleAccess?: number } | undefined)?.roleAccess ?? 10
  )
  const canManageStandards = [
    RoleAccess.ADMIN_LPM,
    RoleAccess.UPM,
    RoleAccess.GKM,
    RoleAccess.KAPRODI,
  ].includes(roleAccess as any)
  const canDeleteStandards = [
    RoleAccess.ADMIN_LPM,
    RoleAccess.UPM,
    RoleAccess.GKM,
  ].includes(roleAccess as any)

  const bootstrap = useMasterBootstrapQuery()
  const invalidate = useInvalidateSiImut()

  const [selectedUnitId, setSelectedUnitId] = React.useState("")
  const [selectedVersionId, setSelectedVersionId] = React.useState("")
  const [search, setSearch] = React.useState("")
  const [expandedId, setExpandedId] = React.useState<string | null>(null)
  const [showAddStd, setShowAddStd] = React.useState(false)
  const [stdForm, setStdForm] = React.useState({
    category_id: "",
    code: "",
    name: "",
    sort_order: 1,
  })
  const [deleteId, setDeleteId] = React.useState<string | null>(null)
  const [importStd, setImportStd] = React.useState<{
    id: string
    name: string
  } | null>(null)
  const [busy, setBusy] = React.useState(false)

  const units = bootstrap.data?.units ?? []
  const versions = bootstrap.data?.versions ?? []
  const categories = bootstrap.data?.spmi_categories ?? []

  React.useEffect(() => {
    if (!selectedUnitId && units.length === 1) setSelectedUnitId(units[0].id)
    if (!selectedVersionId && versions.length > 0)
      setSelectedVersionId(versions[0].id)
  }, [units, versions, selectedUnitId, selectedVersionId])

  const standardsQuery = useSpmiStandardsQuery({
    unit_id: selectedUnitId || undefined,
    version_id: selectedVersionId || undefined,
    search: search || undefined,
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Standar SPMI
          </h1>
          <p className="text-muted-foreground text-sm">
            Kelola standar mutu dan butir indikator multi-tahun sesuai unit kerja Anda.
          </p>
        </div>
        {canManageStandards ? (
          <Button className="rounded-full px-5" onPress={() => setShowAddStd(true)}>
            + Tambah Standar
          </Button>
        ) : null}
      </div>

      {/* Filter Bar */}
      <div className="bg-card border-border flex flex-wrap items-center gap-3 rounded-full border p-2.5 px-4 shadow-xs">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau kode standar..."
          className="bg-transparent h-8 min-w-[200px] flex-1 text-sm outline-none"
        />
        {units.length > 1 ? (
          <select
            value={selectedUnitId}
            onChange={(e) => setSelectedUnitId(e.target.value)}
            className="bg-muted h-8 rounded-full px-3 text-xs font-medium outline-none"
          >
            <option value="">Semua Unit ({units.length})</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        ) : units[0] ? (
          <span className="bg-secondary text-primary rounded-full px-3 py-1 text-xs font-semibold">
            {units[0].name}
          </span>
        ) : null}

        <select
          value={selectedVersionId}
          onChange={(e) => setSelectedVersionId(e.target.value)}
          className="bg-muted h-8 rounded-full px-3 text-xs font-medium outline-none"
        >
          <option value="">Semua Versi</option>
          {versions.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>

      {/* Standards List */}
      <div className="space-y-3">
        {(standardsQuery.data ?? []).map((std) => {
          const isOpen = expandedId === std.id
          return (
            <div
              key={std.id}
              className="bg-card border-border overflow-hidden rounded-[26px] border shadow-[0_2px_18px_rgba(15,23,20,0.04)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : std.id)}
                  className="flex flex-1 items-center gap-3.5 text-left"
                >
                  <span className="bg-secondary text-primary rounded-full px-3 py-1 text-xs font-bold">
                    {std.code}
                  </span>
                  <div>
                    <p className="font-semibold">{std.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {std.category_name} • {std.unit_name} •{" "}
                      <strong className="text-foreground">
                        {std.items_count ?? 0} Butir Indikator
                      </strong>
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  {canManageStandards ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setImportStd({ id: std.id, name: std.name })
                        }
                        className="border-border bg-card hover:border-primary/50 text-foreground inline-flex h-8 items-center rounded-full border px-3 text-xs font-semibold transition-colors"
                      >
                        ↑ Import .xlsx
                      </button>
                      <Link
                        to="/spmi/standards/$standardId/items/new"
                        params={{ standardId: std.id }}
                        className="bg-secondary text-primary hover:bg-primary hover:text-primary-foreground inline-flex h-8 items-center rounded-full px-3.5 text-xs font-semibold transition-colors"
                      >
                        + Tambah Butir
                      </Link>
                    </>
                  ) : null}
                  {canDeleteStandards ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive rounded-full"
                      onPress={() => setDeleteId(std.id)}
                    >
                      Hapus
                    </Button>
                  ) : null}
                </div>
              </div>

              {isOpen ? (
                <div className="border-border bg-muted/30 space-y-2.5 border-t p-5">
                  {(std.items ?? []).length === 0 ? (
                    <p className="text-muted-foreground text-xs">
                      Belum ada butir indikator.
                    </p>
                  ) : (
                    (std.items ?? []).map((item) => (
                      <div
                        key={item.id}
                        className="bg-card border-border rounded-2xl border p-4 text-sm"
                      >
                        <div className="flex items-start gap-3">
                          <span className="bg-muted rounded-full px-2.5 py-0.5 text-xs font-bold">
                            Butir {item.item_number}
                          </span>
                          <div className="flex-1 space-y-2">
                            <p className="font-medium">{item.statement}</p>
                            {item.yearly_targets.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {item.yearly_targets.map((yt) => (
                                  <span
                                    key={yt.year}
                                    className="bg-secondary text-primary rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                  >
                                    {yt.year}: {yt.target}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {/* Centered Small Modal for Add Standard (only 3 inputs!) */}
      {showAddStd ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setShowAddStd(false)}
        >
          <div
            className="bg-card border-border w-full max-w-md rounded-[28px] border p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold">Tambah Standar SPMI</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                if (!stdForm.name.trim() || !stdForm.code.trim()) {
                  toast.error("Kode dan Nama Standar wajib diisi")
                  return
                }
                setBusy(true)
                try {
                  await createSpmiStandard({
                    unit_id: selectedUnitId || units[0]?.id,
                    version_id: selectedVersionId || versions[0]?.id,
                    category_id: stdForm.category_id || categories[0]?.id,
                    code: stdForm.code,
                    name: stdForm.name,
                    sort_order: stdForm.sort_order,
                  })
                  toast.success("Standar SPMI berhasil ditambahkan")
                  setShowAddStd(false)
                  setStdForm({ category_id: "", code: "", name: "", sort_order: 1 })
                  invalidate(["si-imut", "standards"])
                } finally {
                  setBusy(false)
                }
              }}
              className="mt-4 space-y-3.5"
            >
              <div>
                <label className="text-xs font-semibold">Kategori SPMI *</label>
                <select
                  value={stdForm.category_id}
                  onChange={(e) =>
                    setStdForm((f) => ({ ...f, category_id: e.target.value }))
                  }
                  className="border-input bg-muted/40 mt-1 h-10 w-full rounded-xl border px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Kode Standar *</label>
                <input
                  type="text"
                  value={stdForm.code}
                  onChange={(e) =>
                    setStdForm((f) => ({ ...f, code: e.target.value }))
                  }
                  placeholder="LPM.091056/SLPD"
                  className="border-input bg-muted/40 mt-1 h-10 w-full rounded-xl border px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Nama Standar *</label>
                <input
                  type="text"
                  value={stdForm.name}
                  onChange={(e) =>
                    setStdForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="Standar Luaran Pendidikan"
                  className="border-input bg-muted/40 mt-1 h-10 w-full rounded-xl border px-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onPress={() => setShowAddStd(false)}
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

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteId)}
        title="Hapus Standar SPMI"
        description="Standar ini akan diarsipkan dari daftar aktif. Lanjutkan?"
        onClose={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return
          await deleteSpmiStandard(deleteId)
          toast.success("Standar dihapus")
          setDeleteId(null)
          invalidate(["si-imut", "standards"])
        }}
      />

      <XlsxImportModal
        open={Boolean(importStd)}
        onClose={() => setImportStd(null)}
        title={`Import Butir — ${importStd?.name ?? ""}`}
        description="Tambahkan puluhan hingga ratusan butir pernyataan standar SPMI sekaligus dari Excel."
        templateUrl="/internal/import/templates/spmi-items"
        importUrl={`/internal/import/spmi-items/${importStd?.id ?? ""}`}
        onSuccess={() => invalidate(["si-imut", "standards"])}
      />
    </div>
  )
}
