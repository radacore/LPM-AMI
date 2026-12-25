import * as React from "react"
import { ACCREDITATION_CRITERIA_GROUPS, RoleAccess } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog"
import {
  attachAccreditationPeriodDocument,
  deleteDocument,
  removeAccreditationPeriodDocument,
  uploadDocument,
} from "@/features/si-imut/api"
import {
  useAccreditationPeriodDocsQuery,
  useAccreditationPeriodsQuery,
  useDocumentsQuery,
  useInvalidateSiImut,
  useMasterBootstrapQuery,
} from "@/features/si-imut/queries"
import { useSession } from "@/lib/auth-client"

type TabMode = "BUKU_SPMI" | "DOKUMEN_INDUK" | "AKREDITASI"

export function DocumentsView() {
  const { data: session } = useSession()
  const roleAccess = Number(
    (session?.user as { roleAccess?: number } | undefined)?.roleAccess ?? 10
  )
  const canManageDocs = [
    RoleAccess.ADMIN_LPM,
    RoleAccess.UPM,
    RoleAccess.GKM,
    RoleAccess.KAPRODI,
  ].includes(roleAccess as any)

  const bootstrap = useMasterBootstrapQuery()
  const invalidate = useInvalidateSiImut()

  const [tab, setTab] = React.useState<TabMode>("BUKU_SPMI")
  const [search, setSearch] = React.useState("")
  const [showUpload, setShowUpload] = React.useState(false)
  const [showRefModal, setShowRefModal] = React.useState(false)
  const [deleteId, setDeleteId] = React.useState<string | null>(null)

  // Accreditation sub-state
  const [selectedPeriodId, setSelectedPeriodId] = React.useState<string>("")
  const [selectedCriteria, setSelectedCriteria] = React.useState<string>(
    ACCREDITATION_CRITERIA_GROUPS[0]
  )
  const [tsSlot, setTsSlot] = React.useState<number>(0)

  // Upload form state
  const [title, setTitle] = React.useState("")
  const [code, setCode] = React.useState("")
  const [categoryId, setCategoryId] = React.useState("")
  const [externalUrl, setExternalUrl] = React.useState("")
  const [pdfFile, setPdfFile] = React.useState<File | null>(null)
  const [busy, setBusy] = React.useState(false)

  const docCats = bootstrap.data?.document_categories ?? []
  const units = bootstrap.data?.units ?? []

  const docsQuery = useDocumentsQuery({
    doc_scope: tab === "AKREDITASI" ? undefined : tab,
    search: search || undefined,
    for_reference: tab === "BUKU_SPMI" || tab === "DOKUMEN_INDUK",
  })

  const refDocsQuery = useDocumentsQuery({ for_reference: true })
  const periodsQuery = useAccreditationPeriodsQuery()
  const periods = periodsQuery.data ?? []

  React.useEffect(() => {
    if (!selectedPeriodId && periods.length > 0) {
      setSelectedPeriodId(periods[0].id)
    }
  }, [periods, selectedPeriodId])

  const periodDocsQuery = useAccreditationPeriodDocsQuery(
    selectedPeriodId || null
  )

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast.error("Judul dokumen wajib diisi")
      return
    }
    if (!pdfFile && !externalUrl.trim()) {
      toast.error("Pilih file PDF atau masukkan Link Dokumen eksternal")
      return
    }

    setBusy(true)
    try {
      const fd = new FormData()
      fd.append("title", title.trim())
      fd.append("code", code.trim())
      fd.append("category_id", categoryId || docCats[0]?.id || "")
      fd.append("unit_id", units[0]?.id || "")
      fd.append(
        "doc_scope",
        tab === "AKREDITASI" ? "DOKUMEN_AKREDITASI" : tab
      )
      if (externalUrl.trim()) fd.append("external_url", externalUrl.trim())
      if (pdfFile) fd.append("file", pdfFile)

      const created = await uploadDocument(fd)

      if (tab === "AKREDITASI" && selectedPeriodId) {
        await attachAccreditationPeriodDocument(selectedPeriodId, {
          ts_slot: tsSlot,
          criteria_group: selectedCriteria,
          document_id: created.id,
          source_type: "MANUAL",
        })
        invalidate(["si-imut", "accred"])
      }

      toast.success("Dokumen berhasil diunggah & disimpan!")
      setShowUpload(false)
      setTitle("")
      setCode("")
      setExternalUrl("")
      setPdfFile(null)
      invalidate(["si-imut", "documents"])
    } catch (err: any) {
      toast.error(err?.message || "Gagal mengunggah dokumen")
    } finally {
      setBusy(false)
    }
  }

  const filteredAccredDocs = (periodDocsQuery.data ?? []).filter(
    (d) => d.criteria_group === selectedCriteria && d.ts_slot === tsSlot
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pusat Dokumen</h1>
          <p className="text-muted-foreground text-sm">
            Repositori terpadu Buku SPMI, Dokumen Induk, & Dokumen Akreditasi — mendukung unggah PDF lokal (maks 5 MB) maupun tautan Google Drive.
          </p>
        </div>
        {canManageDocs ? (
          <div className="flex gap-2">
            {tab === "AKREDITASI" && selectedPeriodId ? (
              <Button
                variant="outline"
                className="rounded-full"
                onPress={() => setShowRefModal(true)}
              >
                Tarik Referensi
              </Button>
            ) : null}
            <Button className="rounded-full px-5" onPress={() => setShowUpload(true)}>
              + {tab === "AKREDITASI" ? "Unggah Manual" : "Upload Dokumen"}
            </Button>
          </div>
        ) : null}
      </div>

      {/* Tabs */}
      <div className="bg-card border-border inline-flex rounded-2xl border p-1">
        {(
          [
            ["BUKU_SPMI", "Buku SPMI"],
            ["DOKUMEN_INDUK", "Dokumen Induk"],
            ["AKREDITASI", "Dokumen Akreditasi (TS)"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              tab === key
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab !== "AKREDITASI" ? (
        <div className="space-y-4">
          <div className="bg-card border-border rounded-2xl border p-3.5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau kode dokumen..."
              className="border-input bg-background h-9 w-full max-w-md rounded-xl border px-3 text-sm outline-none"
            />
          </div>

          <div className="bg-card border-border overflow-hidden rounded-2xl border">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Kode & Judul</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Unit Kerja</th>
                    <th className="px-4 py-3">Berkas / Link</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(docsQuery.data ?? []).length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="text-muted-foreground px-4 py-8 text-center text-xs"
                      >
                        Belum ada dokumen pada kategori ini.
                      </td>
                    </tr>
                  ) : (
                    (docsQuery.data ?? []).map((doc) => (
                      <tr key={doc.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <p className="font-semibold">{doc.title}</p>
                          {doc.code ? (
                            <p className="text-muted-foreground text-xs font-mono">
                              {doc.code}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {doc.category_name}
                        </td>
                        <td className="px-4 py-3 text-xs">{doc.unit_name}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {doc.file_path ? (
                              <a
                                href={`/internal/documents/${doc.id}/download`}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
                              >
                                PDF Lokal
                              </a>
                            ) : null}
                            {doc.external_url ? (
                              <a
                                href={doc.external_url}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-300"
                              >
                                Buka Link
                              </a>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {canManageDocs ? (
                            <button
                              type="button"
                              onClick={() => setDeleteId(doc.id)}
                              className="text-destructive text-xs font-medium hover:underline"
                            >
                              Hapus
                            </button>
                          ) : (
                            <span className="text-muted-foreground text-xs">Read-only</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Dokumen Akreditasi 13 Kriteria */
        <div className="space-y-4">
          <div className="bg-card border-border flex flex-wrap items-center gap-3 rounded-2xl border p-4">
            <select
              value={selectedPeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              className="border-input bg-background h-9 rounded-xl border px-3 text-sm font-medium"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.unit_name} — {p.category_name} (TS {p.ts_year})
                </option>
              ))}
            </select>

            <div className="flex gap-1.5">
              {[
                { slot: 0, label: "TS" },
                { slot: 1, label: "TS-1" },
                { slot: 2, label: "TS-2" },
              ].map((s) => (
                <button
                  key={s.slot}
                  type="button"
                  onClick={() => setTsSlot(s.slot)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    tsSlot === s.slot
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            {/* 13 Criteria Sidebar */}
            <div className="bg-card border-border rounded-2xl border p-3 lg:col-span-4">
              <p className="text-muted-foreground mb-2 px-2 text-[11px] font-semibold uppercase">
                13 Kriteria Akreditasi
              </p>
              <div className="space-y-1">
                {ACCREDITATION_CRITERIA_GROUPS.map((group) => {
                  const count = (periodDocsQuery.data ?? []).filter(
                    (d) => d.criteria_group === group && d.ts_slot === tsSlot
                  ).length
                  return (
                    <button
                      key={group}
                      type="button"
                      onClick={() => setSelectedCriteria(group)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                        selectedCriteria === group
                          ? "bg-primary/12 text-primary font-semibold"
                          : "hover:bg-muted text-muted-foreground"
                      }`}
                    >
                      <span className="truncate pr-2">{group}</span>
                      <span className="bg-muted text-foreground rounded-full px-2 py-0.5 text-[10px] font-bold">
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Criteria Documents */}
            <div className="bg-card border-border rounded-2xl border p-5 lg:col-span-8">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-semibold">{selectedCriteria}</h3>
                  <p className="text-muted-foreground text-xs">
                    Slot Tahun Studi: {tsSlot === 0 ? "TS" : `TS-${tsSlot}`}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {filteredAccredDocs.length === 0 ? (
                  <p className="text-muted-foreground py-8 text-center text-xs">
                    Belum ada dokumen pada kriteria ini. Gunakan tombol{" "}
                    <strong>Unggah Manual</strong> atau{" "}
                    <strong>Tarik Referensi</strong> di atas.
                  </p>
                ) : (
                  filteredAccredDocs.map((item) => (
                    <div
                      key={item.id}
                      className="border-border flex items-center justify-between gap-3 rounded-xl border p-3.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold">{item.document.title}</p>
                        <p className="text-muted-foreground text-xs">
                          {item.document.category_name} • Sumber:{" "}
                          <span className="font-semibold">
                            {item.source_type}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.document.file_path ? (
                          <a
                            href={`/internal/documents/${item.document.id}/download`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                          >
                            PDF
                          </a>
                        ) : null}
                        {item.document.external_url ? (
                          <a
                            href={item.document.external_url}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-700"
                          >
                            Link
                          </a>
                        ) : null}
                        {canManageDocs ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await removeAccreditationPeriodDocument(item.id)
                              toast.success("Tautan dokumen dihapus")
                              invalidate(["si-imut", "accred"])
                            }}
                            className="text-destructive text-xs font-medium hover:underline"
                          >
                            Lepas
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal (PDF Local + Link) */}
      {showUpload ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="bg-card border-border w-full max-w-md rounded-2xl border p-6 shadow-xl">
            <h3 className="text-base font-semibold">Upload Dokumen Baru</h3>
            <p className="text-muted-foreground text-xs">
              Unggah file PDF (tersimpan di Local Storage, maks 5 MB) dan/atau tautkan link eksternal.
            </p>
            <form onSubmit={handleUploadSubmit} noValidate className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium">Kategori Dokumen *</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="border-input bg-background mt-1 h-9 w-full rounded-xl border px-3 text-sm"
                >
                  {docCats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium">Judul / Uraian Dokumen *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: SK Kurikulum OBE 2025"
                  className="border-input bg-background mt-1 h-9 w-full rounded-xl border px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Kode Dokumen</label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Opsional"
                  className="border-input bg-background mt-1 h-9 w-full rounded-xl border px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Upload File PDF (Maks. 5 MB)</label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                  className="border-input bg-background mt-1 w-full rounded-xl border p-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Atau Link Eksternal (Google Drive)</label>
                <input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="border-input bg-background mt-1 h-9 w-full rounded-xl border px-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onPress={() => setShowUpload(false)}
                >
                  Batal
                </Button>
                <Button type="submit" isDisabled={busy}>
                  {busy ? "Menyimpan..." : "Simpan Dokumen"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Tarik Referensi Modal */}
      {showRefModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="bg-card border-border flex max-h-[80vh] w-full max-w-2xl flex-col rounded-2xl border p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold">
                  Tarik Dokumen Referensi (SPMI / Induk)
                </h3>
                <p className="text-muted-foreground text-xs">
                  Pilih dokumen untuk ditautkan ke kriteria:{" "}
                  <strong>{selectedCriteria}</strong>
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onPress={() => setShowRefModal(false)}
              >
                Tutup
              </Button>
            </div>
            <div className="mt-4 flex-1 space-y-2 overflow-y-auto">
              {(refDocsQuery.data ?? []).map((doc) => (
                <div
                  key={doc.id}
                  className="border-border flex items-center justify-between gap-3 rounded-xl border p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold">{doc.title}</p>
                    <p className="text-muted-foreground text-xs">
                      {doc.doc_scope} • {doc.unit_name}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onPress={async () => {
                      await attachAccreditationPeriodDocument(selectedPeriodId, {
                        ts_slot: tsSlot,
                        criteria_group: selectedCriteria,
                        document_id: doc.id,
                        source_type:
                          doc.doc_scope === "BUKU_SPMI"
                            ? "REFERENSI_SPMI"
                            : "REFERENSI_INDUK",
                      })
                      toast.success(`"${doc.title}" berhasil ditautkan!`)
                      setShowRefModal(false)
                      invalidate(["si-imut", "accred"])
                    }}
                  >
                    Pilih
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteId)}
        title="Hapus Dokumen"
        description="Dokumen akan dihapus dari daftar aktif. Lanjutkan?"
        onClose={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return
          await deleteDocument(deleteId)
          toast.success("Dokumen dihapus")
          setDeleteId(null)
          invalidate(["si-imut", "documents"])
        }}
      />
    </div>
  )
}
