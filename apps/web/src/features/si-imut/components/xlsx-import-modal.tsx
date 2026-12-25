import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { type XlsxImportResult, uploadXlsxImport } from "@/features/si-imut/api"

interface XlsxImportModalProps {
  open: boolean
  onClose: () => void
  title: string
  description: string
  templateUrl: string
  importUrl: string
  note?: string
  onSuccess: () => void
}

export function XlsxImportModal({
  open,
  onClose,
  title,
  description,
  templateUrl,
  importUrl,
  note,
  onSuccess,
}: XlsxImportModalProps) {
  const [file, setFile] = React.useState<File | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [result, setResult] = React.useState<XlsxImportResult | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (!open) {
      setFile(null)
      setResult(null)
    }
  }, [open])

  if (!open) return null

  const handleImport = async () => {
    if (!file) return
    setBusy(true)
    setResult(null)
    try {
      const res = await uploadXlsxImport(importUrl, file)
      setResult(res)
      toast.success(
        `Import selesai: ${res.imported + res.updated} diproses${
          res.skipped > 0 ? `, ${res.skipped} dilewati` : ""
        }`
      )
      onSuccess()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal mengimpor file Excel")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-card border-border w-full max-w-lg rounded-[28px] border p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="bg-secondary text-primary rounded-full px-3 py-0.5 text-[11px] font-bold">
              Import Excel (.xlsx)
            </span>
            <h2 className="font-heading mt-2 text-lg font-bold">{title}</h2>
            <p className="text-muted-foreground mt-0.5 text-xs">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground rounded-full px-2 py-1 text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {/* Step 1: Download Template */}
        <div className="bg-muted/40 border-border mt-4 flex items-center justify-between gap-3 rounded-2xl border p-4">
          <div>
            <p className="text-xs font-bold">1. Unduh Template Resmi (.xlsx)</p>
            <p className="text-muted-foreground text-[11px]">
              Gunakan header kolom sesuai template agar terbaca otomatis.
            </p>
          </div>
          <a
            href={templateUrl}
            download
            className="bg-secondary text-primary hover:bg-primary hover:text-primary-foreground inline-flex h-9 shrink-0 items-center rounded-full px-4 text-xs font-semibold transition-colors"
          >
            ↓ Template .xlsx
          </a>
        </div>

        {/* Step 2: Upload File */}
        <div className="mt-3">
          <p className="mb-1.5 text-xs font-bold">2. Pilih File Excel (.xlsx)</p>
          <div
            onClick={() => inputRef.current?.click()}
            className="border-border hover:border-primary/60 bg-muted/20 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-colors"
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0] ?? null
                setFile(picked)
                setResult(null)
              }}
            />
            {file ? (
              <div>
                <p className="text-primary text-sm font-bold">{file.name}</p>
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  {(file.size / 1024).toFixed(1)} KB • Klik untuk ganti file
                </p>
              </div>
            ) : (
              <div>
                <p className="text-xs font-semibold">
                  Klik untuk memilih file .xlsx
                </p>
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  Format Microsoft Excel (.xlsx), maksimal 5 MB
                </p>
              </div>
            )}
          </div>
        </div>

        {note ? (
          <p className="mt-3 rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-800 dark:text-amber-300">
            {note}
          </p>
        ) : null}

        {/* Import Result Summary */}
        {result ? (
          <div className="bg-muted/40 border-border mt-4 rounded-2xl border p-4 text-xs">
            <div className="flex flex-wrap gap-2 font-semibold">
              {result.imported > 0 ? (
                <span className="bg-secondary text-primary rounded-full px-3 py-0.5">
                  ✓ {result.imported} Ditambahkan
                </span>
              ) : null}
              {result.updated > 0 ? (
                <span className="bg-secondary text-primary rounded-full px-3 py-0.5">
                  ✓ {result.updated} Diperbarui (Draft)
                </span>
              ) : null}
              {result.skipped > 0 ? (
                <span className="rounded-full bg-amber-500/15 px-3 py-0.5 text-amber-700 dark:text-amber-300">
                  ⚠ {result.skipped} Dilewati
                </span>
              ) : null}
            </div>
            {result.errors.length > 0 ? (
              <ul className="text-muted-foreground mt-2.5 max-h-28 space-y-1 overflow-y-auto text-[11px]">
                {result.errors.map((err, i) => (
                  <li key={i}>• {err}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" className="rounded-full" onPress={onClose}>
            Tutup
          </Button>
          <Button
            className="rounded-full px-5"
            isDisabled={busy || !file}
            onPress={handleImport}
          >
            {busy ? "Memproses..." : "Upload & Import"}
          </Button>
        </div>
      </div>
    </div>
  )
}
