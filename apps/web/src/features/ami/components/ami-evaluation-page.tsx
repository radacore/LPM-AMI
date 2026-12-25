import * as React from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { AMI_FINDING_LABELS, RoleAccess } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import {
  saveAmiAudit,
  saveAmiImprovement,
  saveAmiLed,
  saveAmiRtl,
  uploadDocument,
  verifyAmiRtl,
} from "@/features/si-imut/api"
import {
  useAmiEvaluationsQuery,
  useAmiSchedulesQuery,
  useDocumentsQuery,
  useInvalidateSiImut,
  useMasterBootstrapQuery,
} from "@/features/si-imut/queries"
import { useSession } from "@/lib/auth-client"

type StageTab = "LED" | "AUDIT" | "RTM_RTL" | "PENINGKATAN"

export function AmiEvaluationPage({
  scheduleId,
  evaluationId,
}: {
  scheduleId: string
  evaluationId: string
}) {
  const navigate = useNavigate()
  const { data: session } = useSession()
  const roleAccess = Number(
    (session?.user as { roleAccess?: number } | undefined)?.roleAccess ?? 10
  )
  const isAuditor = roleAccess === RoleAccess.AUDITOR
  const canVerifyRtl =
    roleAccess === RoleAccess.AUDITOR || roleAccess === RoleAccess.ADMIN_LPM
  const canEditLed =
    roleAccess === RoleAccess.GKM || roleAccess === RoleAccess.KAPRODI
  const canEditRtl =
    roleAccess === RoleAccess.GKM ||
    roleAccess === RoleAccess.KAPRODI ||
    roleAccess === RoleAccess.PIMPINAN_PIC

  const schedulesQuery = useAmiSchedulesQuery()
  const evalsQuery = useAmiEvaluationsQuery(scheduleId)
  const bootstrap = useMasterBootstrapQuery()
  const refDocsQuery = useDocumentsQuery({ for_reference: true })
  const invalidate = useInvalidateSiImut()

  const schedule = (schedulesQuery.data ?? []).find((s) => s.id === scheduleId)
  const evaluation = (evalsQuery.data ?? []).find((e) => e.id === evaluationId)
  const positions = bootstrap.data?.positions ?? []

  const [tab, setTab] = React.useState<StageTab>(isAuditor ? "AUDIT" : "LED")
  const [busy, setBusy] = React.useState(false)

  // Small centered modals for attaching proof documents
  const [docModalMode, setDocModalMode] = React.useState<
    null | { target: "LED" | "RTL"; mode: "UPLOAD" | "PICK" }
  >(null)
  const [quickTitle, setQuickTitle] = React.useState("")
  const [quickUrl, setQuickUrl] = React.useState("")
  const [quickPdf, setQuickPdf] = React.useState<File | null>(null)

  // LED state
  const [ledTarget, setLedTarget] = React.useState("")
  const [ledNarrative, setLedNarrative] = React.useState("")
  const [ledPercent, setLedPercent] = React.useState("")
  const [ledDocIds, setLedDocIds] = React.useState<string[]>([])

  // Audit state
  const [auditFinding, setAuditFinding] = React.useState<
    "SESUAI" | "OBSERVASI" | "KTS_MINOR" | "KTS_MAYOR"
  >("SESUAI")
  const [auditChecklist, setAuditChecklist] = React.useState("")
  const [auditObs, setAuditObs] = React.useState("")
  const [auditDesc, setAuditDesc] = React.useState("")
  const [auditRoot, setAuditRoot] = React.useState("")
  const [auditRec, setAuditRec] = React.useState("")
  const [auditOpp, setAuditOpp] = React.useState("")

  // RTL state
  const [rtlPlan, setRtlPlan] = React.useState("")
  const [rtlPicId, setRtlPicId] = React.useState("")
  const [rtlPlannedDate, setRtlPlannedDate] = React.useState("2026-06-30")
  const [rtlExecResult, setRtlExecResult] = React.useState("")
  const [rtlExecDate, setRtlExecDate] = React.useState("")
  const [rtlDocIds, setRtlDocIds] = React.useState<string[]>([])
  const [verifierNotes, setVerifierNotes] = React.useState("")

  // Improvement state
  const [impPlan, setImpPlan] = React.useState("")
  const [impPicId, setImpPicId] = React.useState("")
  const [impDate, setImpDate] = React.useState("2026-08-30")

  React.useEffect(() => {
    if (!evaluation) return
    setLedTarget(evaluation.target_achievement ?? "")
    setLedNarrative(evaluation.realization_narrative ?? "")
    setLedPercent(
      evaluation.realization_percent !== null
        ? String(evaluation.realization_percent)
        : ""
    )
    setLedDocIds(evaluation.documents.map((d) => d.id))

    setAuditFinding(evaluation.finding_type ?? "SESUAI")
    setAuditChecklist(evaluation.checklist_notes ?? "")
    setAuditObs(evaluation.observation_notes ?? "")
    setAuditDesc(evaluation.finding_description ?? "")
    setAuditRoot(evaluation.root_cause ?? "")
    setAuditRec(evaluation.recommendation ?? "")
    setAuditOpp(evaluation.improvement_opportunity ?? "")

    setRtlPlan(evaluation.rtl?.action_plan ?? "")
    setRtlPicId(evaluation.rtl?.pic_position_id ?? positions[0]?.id ?? "")
    setRtlPlannedDate(evaluation.rtl?.planned_date ?? "2026-06-30")
    setRtlExecResult(evaluation.rtl?.execution_result ?? "")
    setRtlExecDate(evaluation.rtl?.executed_date ?? "")
    setRtlDocIds(evaluation.rtl?.documents.map((d) => d.id) ?? [])
    setVerifierNotes(evaluation.rtl?.verifier_notes ?? "")

    setImpPlan(evaluation.improvement?.improvement_plan ?? "")
    setImpPicId(evaluation.improvement?.pic_position_id ?? positions[0]?.id ?? "")
    setImpDate(evaluation.improvement?.planned_date ?? "2026-08-30")
  }, [evaluation, positions])

  if (evalsQuery.isPending) {
    return (
      <div className="bg-card border-border rounded-[28px] border p-10 text-center text-sm text-muted-foreground">
        Memuat detail indikator AMI...
      </div>
    )
  }

  if (!evaluation) {
    return (
      <div className="bg-card border-border rounded-[28px] border p-10 text-center">
        <p className="text-sm font-semibold">Indikator AMI tidak ditemukan.</p>
        <Link
          to="/ami"
          className="text-primary mt-2 inline-block text-xs font-semibold hover:underline"
        >
          ← Kembali ke Workspace AMI
        </Link>
      </div>
    )
  }

  const allDocs = refDocsQuery.data ?? []
  const getDocById = (id: string) =>
    allDocs.find((d) => d.id === id) ??
    evaluation.documents.find((d) => d.id === id) ??
    evaluation.rtl?.documents.find((d) => d.id === id)

  const handleQuickUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!docModalMode) return
    if (!quickTitle.trim() || (!quickPdf && !quickUrl.trim())) {
      toast.error("Isi judul dan pilih PDF atau masukkan link Google Drive")
      return
    }
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append("title", quickTitle.trim())
      fd.append("category_id", bootstrap.data?.document_categories[0]?.id ?? "")
      fd.append("unit_id", schedule?.unit_id ?? "")
      fd.append(
        "doc_scope",
        docModalMode.target === "LED" ? "BUKTI_AMI_LED" : "BUKTI_AMI_RTL"
      )
      if (quickUrl.trim()) fd.append("external_url", quickUrl.trim())
      if (quickPdf) fd.append("file", quickPdf)

      const created = await uploadDocument(fd)
      if (docModalMode.target === "LED") {
        setLedDocIds((p) => Array.from(new Set([...p, created.id])))
      } else {
        setRtlDocIds((p) => Array.from(new Set([...p, created.id])))
      }
      toast.success("Bukti berhasil diunggah & dilampirkan")
      setQuickTitle("")
      setQuickUrl("")
      setQuickPdf(null)
      setDocModalMode(null)
      invalidate(["si-imut", "documents"])
    } catch (err: any) {
      toast.error(err?.message || "Gagal mengunggah dokumen")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/ami"
            className="text-muted-foreground hover:text-primary text-xs font-semibold"
          >
            ← Kembali ke Workspace AMI
          </Link>
          <h1 className="font-heading mt-1 text-2xl font-bold tracking-tight">
            {evaluation.standard_name} — Butir {evaluation.item_number}
          </h1>
          <p className="text-muted-foreground text-xs">
            {schedule?.unit_name} • Siklus {schedule?.cycle_label} • Kode{" "}
            {evaluation.standard_code}
          </p>
        </div>

        {/* Stage Switcher Pills */}
        <div className="bg-card border-border inline-flex flex-wrap rounded-full border p-1 shadow-xs">
          {(
            [
              ["LED", "1. Evaluasi Diri"],
              ["AUDIT", "2. Penilaian Audit"],
              ["RTM_RTL", "3. RTM / RTL & TL"],
              ["PENINGKATAN", "4. Peningkatan"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                tab === key
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Spacious Layout */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Primary Form (8 cols) */}
        <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-8">
          {tab === "LED" ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-bold">Form Evaluasi Diri (LED)</h2>
                <p className="text-muted-foreground text-xs">
                  GKM atau Kaprodi dapat menyimpan draf atau langsung Submit Final.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold">Target Capaian *</label>
                  <input
                    type="text"
                    disabled={!canEditLed}
                    value={ledTarget}
                    onChange={(e) => setLedTarget(e.target.value)}
                    placeholder="Contoh: 50% lulusan tepat waktu"
                    className="border-input bg-muted/40 focus:bg-card focus:border-primary mt-1.5 h-11 w-full rounded-2xl border px-4 text-sm outline-none disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Persentase Realisasi (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={!canEditLed}
                    value={ledPercent}
                    onChange={(e) => setLedPercent(e.target.value)}
                    placeholder="0 - 100"
                    className="border-input bg-muted/40 focus:bg-card focus:border-primary mt-1.5 h-11 w-full rounded-2xl border px-4 text-sm outline-none disabled:opacity-70"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold">
                  Narasi Realisasi & Analisis Capaian *
                </label>
                <textarea
                  rows={6}
                  disabled={!canEditLed}
                  value={ledNarrative}
                  onChange={(e) => setLedNarrative(e.target.value)}
                  placeholder="Jelaskan realisasi capaian standar dan kendala yang dihadapi..."
                  className="border-input bg-muted/40 focus:bg-card focus:border-primary mt-1.5 w-full rounded-2xl border p-4 text-sm outline-none disabled:opacity-70"
                />
              </div>

              {/* Attached LED Documents */}
              <div className="border-border rounded-2xl border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold">
                    Dokumen Pendukung LED ({ledDocIds.length})
                  </p>
                  {canEditLed ? (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onPress={() =>
                          setDocModalMode({ target: "LED", mode: "PICK" })
                        }
                      >
                        Tarik Dok.
                      </Button>
                      <Button
                        size="sm"
                        className="rounded-full"
                        onPress={() =>
                          setDocModalMode({ target: "LED", mode: "UPLOAD" })
                        }
                      >
                        + Input Dok.
                      </Button>
                    </div>
                  ) : null}
                </div>

                <div className="mt-3 space-y-2">
                  {ledDocIds.length === 0 ? (
                    <p className="text-muted-foreground text-xs">
                      Belum ada dokumen pendukung dilampirkan.
                    </p>
                  ) : (
                    ledDocIds.map((id) => {
                      const d = getDocById(id)
                      return (
                        <div
                          key={id}
                          className="bg-muted/40 flex items-center justify-between rounded-xl px-3.5 py-2 text-xs"
                        >
                          <span className="font-medium">
                            {d?.title ?? "Dokumen Terlampir"}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setLedDocIds((p) => p.filter((x) => x !== id))
                            }
                            className="text-destructive font-semibold hover:underline"
                          >
                            Lepas
                          </button>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {canEditLed ? (
                <div className="flex justify-end gap-2.5 pt-2">
                  <Button
                    variant="outline"
                    className="rounded-full px-5"
                    isDisabled={busy}
                    onPress={async () => {
                      setBusy(true)
                      try {
                        await saveAmiLed(evaluation.id, {
                          target_achievement: ledTarget,
                          realization_narrative: ledNarrative,
                          realization_percent: ledPercent
                            ? Number(ledPercent)
                            : null,
                          led_status: "DRAFT",
                          document_ids: ledDocIds,
                        })
                        toast.success("Draf LED berhasil disimpan")
                        invalidate(["si-imut", "ami"])
                      } finally {
                        setBusy(false)
                      }
                    }}
                  >
                    Simpan Draf
                  </Button>
                  <Button
                    className="rounded-full px-6"
                    isDisabled={busy}
                    onPress={async () => {
                      setBusy(true)
                      try {
                        await saveAmiLed(evaluation.id, {
                          target_achievement: ledTarget,
                          realization_narrative: ledNarrative,
                          realization_percent: ledPercent
                            ? Number(ledPercent)
                            : null,
                          led_status: "SUBMITTED",
                          document_ids: ledDocIds,
                        })
                        toast.success("LED berhasil disubmit final!")
                        invalidate(["si-imut", "ami"])
                        navigate({ to: "/ami" })
                      } finally {
                        setBusy(false)
                      }
                    }}
                  >
                    Submit Final LED
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === "AUDIT" ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-bold">
                  Penilaian Auditor & Temuan (PLOR)
                </h2>
                <p className="text-muted-foreground text-xs">
                  Diisi oleh Auditor Internal berdasarkan verifikasi LED dan audit lapangan.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold">Status Temuan AMI *</label>
                <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {(
                    ["SESUAI", "OBSERVASI", "KTS_MINOR", "KTS_MAYOR"] as const
                  ).map((ft) => (
                    <button
                      key={ft}
                      type="button"
                      disabled={!isAuditor}
                      onClick={() => setAuditFinding(ft)}
                      className={`rounded-2xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                        auditFinding === ft
                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                          : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {AMI_FINDING_LABELS[ft]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold">Daftar Tilik</label>
                  <textarea
                    rows={3}
                    disabled={!isAuditor}
                    value={auditChecklist}
                    onChange={(e) => setAuditChecklist(e.target.value)}
                    className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-3.5 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Observasi Lapangan</label>
                  <textarea
                    rows={3}
                    disabled={!isAuditor}
                    value={auditObs}
                    onChange={(e) => setAuditObs(e.target.value)}
                    className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-3.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold">
                  Deskripsi Temuan (Problem, Location, Objective, Reference)
                </label>
                <textarea
                  rows={3}
                  disabled={!isAuditor}
                  value={auditDesc}
                  onChange={(e) => setAuditDesc(e.target.value)}
                  className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-3.5 text-sm outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold">Akar Masalah</label>
                  <textarea
                    rows={3}
                    disabled={!isAuditor}
                    value={auditRoot}
                    onChange={(e) => setAuditRoot(e.target.value)}
                    className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-3.5 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">
                    {auditFinding === "SESUAI"
                      ? "Peluang Peningkatan"
                      : "Rekomendasi Perbaikan"}
                  </label>
                  <textarea
                    rows={3}
                    disabled={!isAuditor}
                    value={auditFinding === "SESUAI" ? auditOpp : auditRec}
                    onChange={(e) =>
                      auditFinding === "SESUAI"
                        ? setAuditOpp(e.target.value)
                        : setAuditRec(e.target.value)
                    }
                    className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-3.5 text-sm outline-none"
                  />
                </div>
              </div>

              {isAuditor ? (
                <div className="flex justify-end pt-2">
                  <Button
                    className="rounded-full px-6"
                    isDisabled={busy}
                    onPress={async () => {
                      setBusy(true)
                      try {
                        await saveAmiAudit(evaluation.id, {
                          finding_type: auditFinding,
                          checklist_notes: auditChecklist,
                          observation_notes: auditObs,
                          finding_description: auditDesc,
                          root_cause: auditRoot,
                          recommendation: auditRec,
                          improvement_opportunity: auditOpp,
                        })
                        toast.success("Penilaian audit berhasil disimpan!")
                        invalidate(["si-imut", "ami"])
                      } finally {
                        setBusy(false)
                      }
                    }}
                  >
                    Simpan Penilaian Audit
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === "RTM_RTL" ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-bold">
                  Rencana Tindak Lanjut (RTL) & Hasil Pelaksanaan (TL)
                </h2>
                <p className="text-muted-foreground text-xs">
                  Susun rencana perbaikan, tetapkan PIC, lalu laporkan hasil pelaksanaan beserta bukti dokumennya.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold">
                  Rencana Tindak Lanjut (RTL) *
                </label>
                <textarea
                  rows={4}
                  disabled={!canEditRtl}
                  value={rtlPlan}
                  onChange={(e) => setRtlPlan(e.target.value)}
                  className="border-input bg-muted/40 focus:bg-card focus:border-primary mt-1.5 w-full rounded-2xl border p-3.5 text-sm outline-none disabled:opacity-70"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold">
                    PIC Tindak Lanjut *
                  </label>
                  <select
                    disabled={!canEditRtl}
                    value={rtlPicId}
                    onChange={(e) => setRtlPicId(e.target.value)}
                    className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-3.5 text-sm disabled:opacity-70"
                  >
                    {positions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold">
                    Target Tanggal Pelaksanaan *
                  </label>
                  <input
                    type="date"
                    disabled={!canEditRtl}
                    value={rtlPlannedDate}
                    onChange={(e) => setRtlPlannedDate(e.target.value)}
                    className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-3.5 text-sm disabled:opacity-70"
                  />
                </div>
              </div>

              <div className="border-t border-border pt-5 space-y-4">
                <h3 className="text-sm font-bold text-primary">
                  Laporan Hasil Pelaksanaan (TL)
                </h3>
                <div>
                  <label className="text-xs font-semibold">
                    Narasi Hasil Tindak Lanjut
                  </label>
                  <textarea
                    rows={4}
                    disabled={!canEditRtl}
                    value={rtlExecResult}
                    onChange={(e) => setRtlExecResult(e.target.value)}
                    placeholder="Uraikan hasil pelaksanaan RTL yang telah dilakukan..."
                    className="border-input bg-muted/40 focus:bg-card focus:border-primary mt-1.5 w-full rounded-2xl border p-3.5 text-sm outline-none disabled:opacity-70"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold">
                      Tanggal Aktual Pelaksanaan
                    </label>
                    <input
                      type="date"
                      disabled={!canEditRtl}
                      value={rtlExecDate}
                      onChange={(e) => setRtlExecDate(e.target.value)}
                      className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-3.5 text-sm disabled:opacity-70"
                    />
                  </div>
                  {canEditRtl ? (
                    <div className="flex items-end gap-2">
                      <Button
                        variant="outline"
                        className="h-11 flex-1 rounded-full"
                        onPress={() =>
                          setDocModalMode({ target: "RTL", mode: "PICK" })
                        }
                      >
                        Tarik Dok. ({rtlDocIds.length})
                      </Button>
                      <Button
                        className="h-11 flex-1 rounded-full"
                        onPress={() =>
                          setDocModalMode({ target: "RTL", mode: "UPLOAD" })
                        }
                      >
                        + Input Bukti
                      </Button>
                    </div>
                  ) : null}
                </div>

                {rtlDocIds.length > 0 ? (
                  <div className="space-y-1.5">
                    {rtlDocIds.map((id) => {
                      const d = getDocById(id)
                      return (
                        <div
                          key={id}
                          className="bg-muted/40 flex items-center justify-between rounded-xl px-3.5 py-2 text-xs"
                        >
                          <span className="font-medium">
                            {d?.title ?? "Bukti TL Terlampir"}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRtlDocIds((p) => p.filter((x) => x !== id))
                            }
                            className="text-destructive font-semibold hover:underline"
                          >
                            Lepas
                          </button>
                        </div>
                      )
                    })}
                  </div>
                ) : null}
              </div>

              {canEditRtl ? (
                <div className="flex justify-end pt-2">
                  <Button
                    className="rounded-full px-6"
                    isDisabled={busy}
                    onPress={async () => {
                      if (!rtlPlan.trim()) {
                        toast.error("Rencana Tindak Lanjut wajib diisi")
                        return
                      }
                      setBusy(true)
                      try {
                        await saveAmiRtl(evaluation.id, {
                          action_plan: rtlPlan,
                          pic_position_id: rtlPicId,
                          planned_date: rtlPlannedDate,
                          execution_result: rtlExecResult || null,
                          executed_date: rtlExecDate || null,
                          document_ids: rtlDocIds,
                        })
                        toast.success("RTL & Hasil TL berhasil disimpan!")
                        invalidate(["si-imut", "ami"])
                      } finally {
                        setBusy(false)
                      }
                    }}
                  >
                    Simpan RTL & Hasil TL
                  </Button>
                </div>
              ) : null}

              {canVerifyRtl && evaluation.rtl ? (
                <div className="bg-secondary/60 border-primary/25 space-y-3 rounded-2xl border p-4">
                  <p className="text-xs font-bold text-primary">
                    Verifikasi Auditor / LPM
                  </p>
                  <input
                    type="text"
                    value={verifierNotes}
                    onChange={(e) => setVerifierNotes(e.target.value)}
                    placeholder="Catatan verifikasi kecukupan bukti..."
                    className="border-input bg-card h-10 w-full rounded-xl border px-3.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full"
                      onPress={async () => {
                        await verifyAmiRtl(evaluation.rtl!.id, {
                          verification_status: "REVISION_REQUIRED",
                          verifier_notes: verifierNotes,
                        })
                        toast.success("Status diubah ke Perlu Revisi")
                        invalidate(["si-imut", "ami"])
                      }}
                    >
                      Minta Revisi
                    </Button>
                    <Button
                      size="sm"
                      className="rounded-full"
                      onPress={async () => {
                        await verifyAmiRtl(evaluation.rtl!.id, {
                          verification_status: "VERIFIED_CLOSED",
                          verifier_notes: verifierNotes,
                        })
                        toast.success("Temuan diverifikasi & ditutup!")
                        invalidate(["si-imut", "ami"])
                      }}
                    >
                      ✓ Verifikasi & Tutup Temuan
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === "PENINGKATAN" ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-bold">
                  Rencana Peningkatan Standar
                </h2>
                <p className="text-muted-foreground text-xs">
                  Untuk indikator berstatus Sesuai (S), susun rencana peningkatan mutu berkelanjutan.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold">
                  Rencana Peningkatan *
                </label>
                <textarea
                  rows={5}
                  disabled={!canEditRtl}
                  value={impPlan}
                  onChange={(e) => setImpPlan(e.target.value)}
                  className="border-input bg-muted/40 mt-1.5 w-full rounded-2xl border p-3.5 text-sm outline-none disabled:opacity-70"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold">PIC Peningkatan *</label>
                  <select
                    disabled={!canEditRtl}
                    value={impPicId}
                    onChange={(e) => setImpPicId(e.target.value)}
                    className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-3.5 text-sm disabled:opacity-70"
                  >
                    {positions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold">Target Tanggal *</label>
                  <input
                    type="date"
                    disabled={!canEditRtl}
                    value={impDate}
                    onChange={(e) => setImpDate(e.target.value)}
                    className="border-input bg-muted/40 mt-1.5 h-11 w-full rounded-2xl border px-3.5 text-sm disabled:opacity-70"
                  />
                </div>
              </div>

              {canEditRtl ? (
                <div className="flex justify-end">
                  <Button
                    className="rounded-full px-6"
                    isDisabled={busy}
                    onPress={async () => {
                      if (!impPlan.trim()) return
                      setBusy(true)
                      try {
                        await saveAmiImprovement(evaluation.id, {
                          improvement_plan: impPlan,
                          pic_position_id: impPicId,
                          planned_date: impDate,
                        })
                        toast.success("Rencana Peningkatan disimpan!")
                        invalidate(["si-imut", "ami"])
                      } finally {
                        setBusy(false)
                      }
                    }}
                  >
                    Simpan Rencana Peningkatan
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Right: Context & Reference Card (4 cols) */}
        <div className="space-y-4 lg:col-span-4">
          <div className="bg-card border-border rounded-[28px] border p-5 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
            <p className="text-muted-foreground text-[11px] font-bold uppercase tracking-wider">
              Pernyataan Standar
            </p>
            <p className="mt-2 text-sm font-medium leading-relaxed">
              {evaluation.statement}
            </p>
            {evaluation.strategy ? (
              <p className="text-muted-foreground mt-3 text-xs">
                <strong>Strategi:</strong> {evaluation.strategy}
              </p>
            ) : null}

            {evaluation.yearly_targets.length > 0 ? (
              <div className="mt-4 border-t border-border pt-3">
                <p className="text-muted-foreground mb-2 text-[11px] font-bold uppercase">
                  Target Multi-Tahun
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {evaluation.yearly_targets.map((yt) => (
                    <span
                      key={yt.year}
                      className="bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-xs font-semibold"
                    >
                      {yt.year}: {yt.target}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {evaluation.finding_type ? (
            <div className="bg-card border-border rounded-[28px] border p-5 shadow-[0_2px_18px_rgba(15,23,20,0.04)] space-y-2 text-xs">
              <p className="text-muted-foreground text-[11px] font-bold uppercase tracking-wider">
                Ringkasan Hasil Audit
              </p>
              <p className="text-sm font-bold text-primary">
                {AMI_FINDING_LABELS[evaluation.finding_type]}
              </p>
              {evaluation.finding_description ? (
                <p>
                  <strong>Temuan:</strong> {evaluation.finding_description}
                </p>
              ) : null}
              {evaluation.recommendation ? (
                <p>
                  <strong>Rekomendasi:</strong> {evaluation.recommendation}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Centered Small Modal for Quick Upload / Pick Document */}
      {docModalMode ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setDocModalMode(null)}
        >
          <div
            className="bg-card border-border w-full max-w-md rounded-[28px] border p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {docModalMode.mode === "UPLOAD" ? (
              <form onSubmit={handleQuickUpload} className="space-y-3.5">
                <h3 className="text-base font-bold">
                  Input Bukti Dokumen ({docModalMode.target})
                </h3>
                <div>
                  <label className="text-xs font-semibold">Judul Dokumen *</label>
                  <input
                    type="text"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="Contoh: Berita Acara & Daftar Hadir"
                    className="border-input bg-muted/40 mt-1 h-10 w-full rounded-xl border px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">
                    Upload PDF (Maks. 5 MB)
                  </label>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => setQuickPdf(e.target.files?.[0] ?? null)}
                    className="border-input bg-muted/40 mt-1 w-full rounded-xl border p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">
                    Atau Link Google Drive
                  </label>
                  <input
                    type="url"
                    value={quickUrl}
                    onChange={(e) => setQuickUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="border-input bg-muted/40 mt-1 h-10 w-full rounded-xl border px-3 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    onPress={() => setDocModalMode(null)}
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    className="rounded-full"
                    isDisabled={busy}
                  >
                    Unggah & Lampirkan
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <h3 className="text-base font-bold">
                  Tarik Dokumen dari Pusat Dokumen
                </h3>
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {allDocs.map((doc) => {
                    const list =
                      docModalMode.target === "LED" ? ledDocIds : rtlDocIds
                    const picked = list.includes(doc.id)
                    return (
                      <div
                        key={doc.id}
                        className="border-border flex items-center justify-between gap-2 rounded-xl border p-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{doc.title}</p>
                          <p className="text-muted-foreground text-[11px]">
                            {doc.doc_scope} • {doc.unit_name}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant={picked ? "default" : "outline"}
                          className="rounded-full shrink-0"
                          onPress={() => {
                            const setter =
                              docModalMode.target === "LED"
                                ? setLedDocIds
                                : setRtlDocIds
                            setter((prev) =>
                              picked
                                ? prev.filter((x) => x !== doc.id)
                                : [...prev, doc.id]
                            )
                          }}
                        >
                          {picked ? "Terpilih ✓" : "Pilih"}
                        </Button>
                      </div>
                    )
                  })}
                </div>
                <div className="flex justify-end pt-2">
                  <Button
                    className="rounded-full"
                    onPress={() => setDocModalMode(null)}
                  >
                    Selesai
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
