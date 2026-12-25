import * as React from "react"
import { Link } from "@tanstack/react-router"
import { AMI_FINDING_LABELS, RoleAccess } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { saveObserverNotes, submitAllAmiLed } from "@/features/si-imut/api"
import { XlsxImportModal } from "@/features/si-imut/components/xlsx-import-modal"
import {
  useAmiEvaluationsQuery,
  useAmiSchedulesQuery,
  useInvalidateSiImut,
} from "@/features/si-imut/queries"
import { useSession } from "@/lib/auth-client"

type AmiStage = "LED" | "AUDIT" | "RTM_RTL" | "PENINGKATAN"

const FINDING_BADGE: Record<string, string> = {
  SESUAI: "bg-secondary text-primary",
  OBSERVASI: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  KTS_MINOR: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  KTS_MAYOR: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
}

export function AmiView() {
  const { data: session } = useSession()
  const roleAccess = Number(
    (session?.user as { roleAccess?: number } | undefined)?.roleAccess ?? 10
  )
  const isObserver = roleAccess === RoleAccess.OBSERVER
  const canSubmitLed =
    roleAccess === RoleAccess.GKM || roleAccess === RoleAccess.KAPRODI

  const schedulesQuery = useAmiSchedulesQuery()
  const invalidate = useInvalidateSiImut()
  const schedules = schedulesQuery.data ?? []

  const [selectedScheduleId, setSelectedScheduleId] = React.useState("")
  const [stage, setStage] = React.useState<AmiStage>("LED")
  const [search, setSearch] = React.useState("")
  const [obsNotes, setObsNotes] = React.useState("")
  const [showImportLed, setShowImportLed] = React.useState(false)
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    if (!selectedScheduleId && schedules.length > 0) {
      setSelectedScheduleId(schedules[0].id)
      setObsNotes(schedules[0].observer_notes ?? "")
    }
  }, [schedules, selectedScheduleId])

  const selectedSchedule = schedules.find((s) => s.id === selectedScheduleId)
  const evalsQuery = useAmiEvaluationsQuery(selectedScheduleId || null)
  const evaluations = evalsQuery.data ?? []

  const visibleRows = React.useMemo(() => {
    let rows = evaluations
    if (stage === "RTM_RTL") {
      rows = rows.filter(
        (e) =>
          e.finding_type === "OBSERVASI" ||
          e.finding_type === "KTS_MINOR" ||
          e.finding_type === "KTS_MAYOR"
      )
    } else if (stage === "PENINGKATAN") {
      rows = rows.filter((e) => e.finding_type === "SESUAI")
    }
    if (search.trim()) {
      const kw = search.toLowerCase()
      rows = rows.filter(
        (e) =>
          e.standard_name.toLowerCase().includes(kw) ||
          e.statement.toLowerCase().includes(kw)
      )
    }
    return rows
  }, [evaluations, stage, search])

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Audit Mutu Internal (AMI)
          </h1>
          <p className="text-muted-foreground text-sm">
            Pilih siklus & klik indikator untuk membuka halaman formulir penuh (LED, Penilaian Audit, RTM/RTL, & Peningkatan).
          </p>
        </div>

        {selectedSchedule && canSubmitLed && stage === "LED" ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              className="rounded-full px-4"
              onPress={() => setShowImportLed(true)}
            >
              ↑ Import Draf LED (.xlsx)
            </Button>
            <Button
              className="rounded-full px-5"
              isDisabled={busy}
              onPress={async () => {
                setBusy(true)
                try {
                  await submitAllAmiLed(selectedSchedule.id)
                  toast.success("Seluruh LED berhasil disubmit sekaligus!")
                  invalidate(["si-imut", "ami"])
                } finally {
                  setBusy(false)
                }
              }}
            >
              Submit Semua LED
            </Button>
          </div>
        ) : null}
      </div>

      {/* Schedule Selector Pills */}
      <div className="flex flex-wrap gap-2.5">
        {schedules.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setSelectedScheduleId(s.id)
              setObsNotes(s.observer_notes ?? "")
            }}
            className={`rounded-full border px-5 py-2.5 text-left transition-all ${
              selectedScheduleId === s.id
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "border-border bg-card text-muted-foreground hover:border-primary/40"
            }`}
          >
            <span className="text-xs font-bold">{s.unit_name}</span>
            <span className="ml-2 text-[11px] opacity-85">
              {s.cycle_label} • {s.audit_date}
            </span>
          </button>
        ))}
      </div>

      {/* Selected Schedule Summary Card */}
      {selectedSchedule ? (
        <div className="bg-card border-border rounded-[28px] border p-5 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-xs">
              {selectedSchedule.assignments.map((a) => (
                <span
                  key={a.id}
                  className="bg-muted rounded-full px-3 py-1 font-medium"
                >
                  <strong>{a.role.replace("_", " ")}:</strong> {a.user_name}
                </span>
              ))}
            </div>
            <div className="flex gap-3 text-xs">
              {selectedSchedule.sk_auditor_url ? (
                <a
                  href={selectedSchedule.sk_auditor_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary font-semibold hover:underline"
                >
                  SK Auditor ↗
                </a>
              ) : null}
              {selectedSchedule.kode_etik_url ? (
                <a
                  href={selectedSchedule.kode_etik_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary font-semibold hover:underline"
                >
                  Kode Etik ↗
                </a>
              ) : null}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="bg-muted/50 rounded-2xl p-3.5">
              <p className="text-muted-foreground text-[11px]">Total Indikator</p>
              <p className="font-heading mt-0.5 text-2xl font-bold">
                {selectedSchedule.stats?.total ?? 0}
              </p>
            </div>
            <div className="bg-secondary rounded-2xl p-3.5">
              <p className="text-primary text-[11px] font-medium">Sesuai (S)</p>
              <p className="font-heading text-primary mt-0.5 text-2xl font-bold">
                {selectedSchedule.stats?.sesuai ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-amber-500/10 p-3.5">
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                Observasi (OB)
              </p>
              <p className="font-heading mt-0.5 text-2xl font-bold text-amber-700 dark:text-amber-300">
                {selectedSchedule.stats?.observasi ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-orange-500/10 p-3.5">
              <p className="text-[11px] font-medium text-orange-700 dark:text-orange-300">
                KTs Minor
              </p>
              <p className="font-heading mt-0.5 text-2xl font-bold text-orange-700 dark:text-orange-300">
                {selectedSchedule.stats?.kts_minor ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-rose-500/10 p-3.5">
              <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                KTs Mayor
              </p>
              <p className="font-heading mt-0.5 text-2xl font-bold text-rose-700 dark:text-rose-300">
                {selectedSchedule.stats?.kts_mayor ?? 0}
              </p>
            </div>
          </div>

          {isObserver ? (
            <div className="mt-4 flex gap-2 border-t border-border pt-4">
              <input
                type="text"
                value={obsNotes}
                onChange={(e) => setObsNotes(e.target.value)}
                placeholder="Tulis catatan observer pelaksanaan audit..."
                className="border-input bg-muted/40 h-10 flex-1 rounded-full border px-4 text-sm"
              />
              <Button
                className="rounded-full px-5"
                onPress={async () => {
                  await saveObserverNotes(selectedSchedule.id, obsNotes)
                  toast.success("Catatan observer tersimpan")
                  invalidate(["si-imut", "ami"])
                }}
              >
                Simpan Catatan
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Filter Pills & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="bg-card border-border inline-flex flex-wrap rounded-full border p-1 shadow-xs">
          {(
            [
              ["LED", "1. Evaluasi Diri (LED)"],
              ["AUDIT", "2. Penilaian Audit"],
              ["RTM_RTL", "3. RTM / RTL & TL"],
              ["PENINGKATAN", "4. Peningkatan"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStage(key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                stage === key
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari standar atau pernyataan..."
          className="border-input bg-card h-10 min-w-[240px] rounded-full border px-4 text-sm outline-none"
        />
      </div>

      {/* Indicators Table */}
      <div className="bg-card border-border overflow-hidden rounded-[28px] border shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/40 text-muted-foreground text-xs uppercase">
              <tr>
                <th className="px-5 py-3.5">Standar & Butir</th>
                <th className="px-4 py-3.5">Status LED</th>
                <th className="px-4 py-3.5">Temuan AMI</th>
                <th className="px-4 py-3.5">RTL / PIC / TL</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="text-muted-foreground px-5 py-10 text-center text-xs"
                  >
                    Tidak ada indikator pada tahap ini.
                  </td>
                </tr>
              ) : (
                visibleRows.map((ev) => (
                  <tr key={ev.id} className="hover:bg-muted/20">
                    <td className="max-w-md px-5 py-4">
                      <p className="text-xs font-bold text-primary">
                        {ev.standard_name} — Butir {ev.item_number}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-foreground">
                        {ev.statement}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs">
                      <span
                        className={`rounded-full px-3 py-1 font-semibold ${
                          ev.led_status === "SUBMITTED"
                            ? "bg-secondary text-primary"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {ev.led_status === "SUBMITTED" ? "Submitted" : "Draft"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs">
                      {ev.finding_type ? (
                        <span
                          className={`rounded-full px-3 py-1 font-semibold ${FINDING_BADGE[ev.finding_type]}`}
                        >
                          {AMI_FINDING_LABELS[ev.finding_type]}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Belum diaudit</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs">
                      {ev.rtl ? (
                        <div>
                          <p className="font-semibold">
                            PIC: {ev.rtl.pic_position_name}
                          </p>
                          <span className="text-muted-foreground text-[11px]">
                            {ev.rtl.verification_status}
                          </span>
                        </div>
                      ) : ev.improvement ? (
                        <span className="text-primary font-semibold">
                          ✓ Peningkatan Terencana
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to="/ami/$scheduleId/$evaluationId"
                        params={{
                          scheduleId: selectedScheduleId,
                          evaluationId: ev.id,
                        }}
                        className="bg-secondary text-primary hover:bg-primary hover:text-primary-foreground inline-flex h-8 items-center rounded-full px-4 text-xs font-semibold transition-colors"
                      >
                        Buka Form →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSchedule ? (
        <XlsxImportModal
          open={showImportLed}
          onClose={() => setShowImportLed(false)}
          title={`Import Draf LED — ${selectedSchedule.unit_name}`}
          description="Unduh template berisi daftar indikator jadwal ini, isi Target Capaian, Narasi Realisasi, & Persen Realisasi secara offline di Excel, lalu unggah kembali."
          templateUrl={`/internal/import/templates/ami-led/${selectedSchedule.id}`}
          importUrl={`/internal/import/ami-led/${selectedSchedule.id}`}
          note="Catatan: Seluruh baris yang diimpor akan disimpan sebagai DRAFT (indikator yang sudah SUBMITTED tidak akan ditimpa). Lampirkan dokumen bukti di aplikasi lalu klik Submit Final."
          onSuccess={() => invalidate(["si-imut", "ami"])}
        />
      ) : null}
    </div>
  )
}
