import * as React from "react"
import { Link } from "@tanstack/react-router"
import {
  RESPONDENT_GROUP_LABELS,
  type RespondentGroup,
  RoleAccess,
} from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import {
  createSurveyPeriod,
  createSurveyQuestion,
  createSurveyTemplate,
} from "@/features/si-imut/api"
import { XlsxImportModal } from "@/features/si-imut/components/xlsx-import-modal"
import {
  useInvalidateSiImut,
  useMasterBootstrapQuery,
  useSurveyPeriodsQuery,
  useSurveyRecapQuery,
  useSurveyTemplatesQuery,
} from "@/features/si-imut/queries"
import { useSession } from "@/lib/auth-client"

const ALL_GROUPS: RespondentGroup[] = [
  "MAHASISWA",
  "DOSEN",
  "TENDIK",
  "ALUMNI",
  "STAKEHOLDER",
]

export function SurveysView() {
  const { data: session } = useSession()
  const roleAccess = Number(
    (session?.user as { roleAccess?: number } | undefined)?.roleAccess ?? 10
  )
  const isStaff = roleAccess !== RoleAccess.RESPONDEN
  const canManageSurvey =
    roleAccess === RoleAccess.ADMIN_LPM ||
    roleAccess === RoleAccess.UPM ||
    roleAccess === RoleAccess.GKM
  const canFillSurvey = [
    RoleAccess.RESPONDEN,
    RoleAccess.GKM,
    RoleAccess.KAPRODI,
    RoleAccess.UPM,
    RoleAccess.PIMPINAN_PIC,
  ].includes(roleAccess as any)

  const invalidate = useInvalidateSiImut()
  const periodsQuery = useSurveyPeriodsQuery()
  const templatesQuery = useSurveyTemplatesQuery()
  const bootstrapQuery = useMasterBootstrapQuery()

  const periods = periodsQuery.data ?? []
  const templates = templatesQuery.data ?? []
  const cycles = bootstrapQuery.data?.cycles ?? []

  const [tab, setTab] = React.useState<"PERIODS" | "TEMPLATES">("PERIODS")
  const [selectedPeriodId, setSelectedPeriodId] = React.useState("")
  React.useEffect(() => {
    if (!selectedPeriodId && periods.length > 0) {
      setSelectedPeriodId(periods[0].id)
    }
  }, [periods, selectedPeriodId])

  const recapQuery = useSurveyRecapQuery(
    isStaff && selectedPeriodId ? selectedPeriodId : null
  )

  // Modal: Aktifkan Survei Baru (Periode)
  const [showPeriodModal, setShowPeriodModal] = React.useState(false)
  const [periodCycleId, setPeriodCycleId] = React.useState("")
  const [periodTemplateId, setPeriodTemplateId] = React.useState("")
  const [periodTargets, setPeriodTargets] = React.useState<RespondentGroup[]>([
    "MAHASISWA",
  ])
  const [busy, setBusy] = React.useState(false)

  // Modal: Buat Master Kuesioner
  const [showTemplateModal, setShowTemplateModal] = React.useState(false)
  const [tplCode, setTplCode] = React.useState("")
  const [tplCategory, setTplCategory] = React.useState("Kepuasan Layanan")
  const [tplTitle, setTplTitle] = React.useState("")
  const [tplDesc, setTplDesc] = React.useState("")

  // Modal: Tambah Pertanyaan
  const [questionTemplateId, setQuestionTemplateId] = React.useState<
    string | null
  >(null)
  const [importSurveyTpl, setImportSurveyTpl] = React.useState<{
    id: string
    title: string
  } | null>(null)
  const [qText, setQText] = React.useState("")
  const [optA, setOptA] = React.useState("Sangat Baik")
  const [optB, setOptB] = React.useState("Baik")
  const [optC, setOptC] = React.useState("Cukup")
  const [optD, setOptD] = React.useState("Kurang")
  const [optE, setOptE] = React.useState("Sangat Kurang")

  const toggleTarget = (group: RespondentGroup) => {
    setPeriodTargets((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
    )
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Survei Kinerja SPMI
          </h1>
          <p className="text-muted-foreground text-sm">
            Kelola kuesioner, aktifkan periode survei, isi survei (NIM/NIDN), dan pantau rekapitulasi kepuasan.
          </p>
        </div>

        {canManageSurvey ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="rounded-full px-4"
              onPress={() => setShowTemplateModal(true)}
            >
              + Buat Kuesioner
            </Button>
            <Button
              className="rounded-full px-5"
              onPress={() => {
                if (!periodCycleId && cycles.length > 0) {
                  setPeriodCycleId(
                    cycles.find((c) => c.is_active)?.id ?? cycles[0].id
                  )
                }
                if (!periodTemplateId && templates.length > 0) {
                  setPeriodTemplateId(templates[0].id)
                }
                setShowPeriodModal(true)
              }}
            >
              + Aktifkan Survei Baru
            </Button>
          </div>
        ) : null}
      </div>

      {/* Tabs (shown when user can manage surveys) */}
      {canManageSurvey ? (
        <div className="bg-card border-border inline-flex rounded-full border p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setTab("PERIODS")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              tab === "PERIODS"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Survei Aktif & Rekap ({periods.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("TEMPLATES")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              tab === "TEMPLATES"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Master Kuesioner ({templates.length})
          </button>
        </div>
      ) : null}

      {tab === "PERIODS" ? (
        <>
          {/* Active Survey Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {periods.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelectedPeriodId(p.id)}
                className={`bg-card cursor-pointer rounded-[28px] border p-5 shadow-[0_2px_18px_rgba(15,23,20,0.04)] transition-all ${
                  selectedPeriodId === p.id
                    ? "border-primary ring-1 ring-primary/30"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="bg-secondary text-primary rounded-full px-3 py-0.5 text-[11px] font-bold">
                        {p.cycle_label}
                      </span>
                      <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-[10px] font-semibold">
                        {p.is_active ? "Aktif" : "Ditutup"}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-bold">
                      {p.template_title}
                    </h2>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {p.unit_name} • {p.responses_count ?? 0} responden
                    </p>
                  </div>
                  {canFillSurvey ? (
                    p.already_submitted ? (
                      <span className="bg-secondary text-primary shrink-0 rounded-full px-3 py-1 text-xs font-bold">
                        ✓ Sudah Diisi
                      </span>
                    ) : (
                      <Link
                        to="/surveys/$periodId/fill"
                        params={{ periodId: p.id }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-primary text-primary-foreground hover:bg-primary/90 shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors"
                      >
                        Isi Survei →
                      </Link>
                    )
                  ) : (
                    <span className="bg-muted text-muted-foreground shrink-0 rounded-full px-3 py-1 text-xs font-semibold">
                      Mode Rekap
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Staff Recapitulation */}
          {isStaff && recapQuery.data ? (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="bg-card border-border rounded-[24px] border p-5 shadow-xs">
                  <p className="text-muted-foreground text-xs">
                    Total Responden
                  </p>
                  <p className="font-heading mt-1 text-3xl font-bold">
                    {recapQuery.data.total_respondents}
                  </p>
                </div>
                <div className="bg-card border-border rounded-[24px] border p-5 shadow-xs">
                  <p className="text-muted-foreground text-xs">
                    Skor Rata-rata (Skala 1–5)
                  </p>
                  <p className="font-heading text-primary mt-1 text-3xl font-bold">
                    {recapQuery.data.average_score}
                  </p>
                </div>
                <div className="bg-card border-border rounded-[24px] border p-5 shadow-xs">
                  <p className="text-muted-foreground text-xs">
                    Distribusi A–E
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                    {recapQuery.data.by_choice.map((c) => (
                      <span
                        key={c.choice}
                        className="bg-secondary text-primary rounded-full px-2.5 py-0.5 font-bold"
                      >
                        {c.choice}: {c.percent}%
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
                <h3 className="text-base font-bold">
                  Rincian Kelompok Responden
                </h3>
                <div className="mt-4 space-y-3">
                  {recapQuery.data.by_group.map((g) => (
                    <div key={g.group} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold">{g.label}</span>
                        <span className="text-muted-foreground">
                          {g.count} ({g.percent}%)
                        </span>
                      </div>
                      <div className="bg-muted h-2.5 overflow-hidden rounded-full">
                        <div
                          className="bg-primary h-full rounded-full"
                          style={{ width: `${g.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        /* Master Kuesioner Tab */
        <div className="space-y-4">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="bg-secondary text-primary rounded-full px-3 py-0.5 text-[11px] font-bold">
                      {tpl.code}
                    </span>
                    <span className="bg-muted text-muted-foreground rounded-full px-3 py-0.5 text-[11px] font-medium">
                      {tpl.category_name}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {tpl.unit_name}
                    </span>
                  </div>
                  <h2 className="mt-2 text-base font-bold">{tpl.title}</h2>
                  {tpl.description ? (
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {tpl.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full px-3.5"
                    onPress={() =>
                      setImportSurveyTpl({ id: tpl.id, title: tpl.title })
                    }
                  >
                    ↑ Import .xlsx
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full px-4"
                    onPress={() => setQuestionTemplateId(tpl.id)}
                  >
                    + Tambah Pertanyaan
                  </Button>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-border pt-4">
                {(tpl.questions ?? []).length === 0 ? (
                  <p className="text-muted-foreground text-xs">
                    Belum ada butir pertanyaan. Klik "+ Tambah Pertanyaan" di atas.
                  </p>
                ) : (
                  (tpl.questions ?? []).map((q, idx) => (
                    <div
                      key={q.id}
                      className="bg-muted/40 rounded-2xl px-4 py-3 text-xs"
                    >
                      <p className="font-semibold">
                        {idx + 1}. {q.question_text}
                      </p>
                      <p className="text-muted-foreground mt-1 text-[11px]">
                        A: {q.option_a} • B: {q.option_b}
                        {q.option_c ? ` • C: ${q.option_c}` : ""}
                        {q.option_d ? ` • D: ${q.option_d}` : ""}
                        {q.option_e ? ` • E: ${q.option_e}` : ""}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Centered Modal: Aktifkan Survei Baru */}
      {showPeriodModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setShowPeriodModal(false)}
        >
          <div
            className="bg-card border-border w-full max-w-md rounded-[28px] border p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-heading text-lg font-bold">
              Aktifkan Periode Survei Baru
            </h2>
            <p className="text-muted-foreground mt-1 text-xs">
              Pilih siklus akademik, master kuesioner, dan target responden yang wajib mengisi.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Siklus Akademik
                </label>
                <select
                  value={periodCycleId}
                  onChange={(e) => setPeriodCycleId(e.target.value)}
                  className="border-input bg-muted/40 h-10 w-full rounded-xl border px-3 text-sm"
                >
                  {cycles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.year_label} ({c.semester})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Master Kuesioner
                </label>
                <select
                  value={periodTemplateId}
                  onChange={(e) => setPeriodTemplateId(e.target.value)}
                  className="border-input bg-muted/40 h-10 w-full rounded-xl border px-3 text-sm"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} — {t.title} ({t.questions_count} soal)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Target Kelompok Responden
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_GROUPS.map((g) => {
                    const active = periodTargets.includes(g)
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleTarget(g)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-muted/40 text-muted-foreground hover:border-primary/40"
                        }`}
                      >
                        {RESPONDENT_GROUP_LABELS[g]}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                onPress={() => setShowPeriodModal(false)}
              >
                Batal
              </Button>
              <Button
                className="rounded-full px-5"
                isDisabled={
                  busy ||
                  !periodCycleId ||
                  !periodTemplateId ||
                  periodTargets.length === 0
                }
                onPress={async () => {
                  setBusy(true)
                  try {
                    await createSurveyPeriod({
                      cycle_id: periodCycleId,
                      template_id: periodTemplateId,
                      target_respondents: periodTargets,
                      is_active: true,
                    })
                    toast.success("Periode survei berhasil diaktifkan!")
                    setShowPeriodModal(false)
                    invalidate(["si-imut", "surveys"])
                  } catch (e) {
                    toast.error(
                      e instanceof Error
                        ? e.message
                        : "Gagal mengaktifkan survei"
                    )
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                Aktifkan Survei
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Centered Modal: Buat Master Kuesioner */}
      {showTemplateModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setShowTemplateModal(false)}
        >
          <div
            className="bg-card border-border w-full max-w-md rounded-[28px] border p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-heading text-lg font-bold">
              Buat Master Kuesioner Baru
            </h2>
            <p className="text-muted-foreground mt-1 text-xs">
              Setelah kuesioner dibuat, tambahkan daftar pertanyaan di tab Master Kuesioner lalu aktifkan periodenya.
            </p>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Kode Kuesioner
                  </label>
                  <input
                    value={tplCode}
                    onChange={(e) => setTplCode(e.target.value)}
                    placeholder="SRV-LAB-01"
                    className="border-input bg-muted/40 h-10 w-full rounded-xl border px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Kategori
                  </label>
                  <input
                    value={tplCategory}
                    onChange={(e) => setTplCategory(e.target.value)}
                    placeholder="Kepuasan Layanan"
                    className="border-input bg-muted/40 h-10 w-full rounded-xl border px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Judul Kuesioner
                </label>
                <input
                  value={tplTitle}
                  onChange={(e) => setTplTitle(e.target.value)}
                  placeholder="Survei Kepuasan Proses Pembelajaran"
                  className="border-input bg-muted/40 h-10 w-full rounded-xl border px-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Deskripsi (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={tplDesc}
                  onChange={(e) => setTplDesc(e.target.value)}
                  placeholder="Tujuan singkat kuesioner..."
                  className="border-input bg-muted/40 w-full rounded-xl border p-3 text-sm"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                onPress={() => setShowTemplateModal(false)}
              >
                Batal
              </Button>
              <Button
                className="rounded-full px-5"
                isDisabled={busy || !tplCode.trim() || !tplTitle.trim()}
                onPress={async () => {
                  setBusy(true)
                  try {
                    await createSurveyTemplate({
                      code: tplCode.trim(),
                      category_name: tplCategory.trim() || "Umum",
                      title: tplTitle.trim(),
                      description: tplDesc.trim() || undefined,
                    })
                    toast.success(
                      "Master kuesioner dibuat! Silakan tambahkan pertanyaannya."
                    )
                    setTplCode("")
                    setTplTitle("")
                    setTplDesc("")
                    setShowTemplateModal(false)
                    setTab("TEMPLATES")
                    invalidate(["si-imut", "surveys"])
                  } catch (e) {
                    toast.error(
                      e instanceof Error ? e.message : "Gagal membuat kuesioner"
                    )
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                Simpan Kuesioner
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Centered Modal: Tambah Pertanyaan */}
      {questionTemplateId ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setQuestionTemplateId(null)}
        >
          <div
            className="bg-card border-border w-full max-w-md rounded-[28px] border p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-heading text-lg font-bold">
              Tambah Butir Pertanyaan
            </h2>
            <p className="text-muted-foreground mt-1 text-xs">
              Skala Likert A (skor 5) sampai E (skor 1).
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Teks Pertanyaan
                </label>
                <textarea
                  rows={2}
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Bagaimana kesiapan dosen dalam menyampaikan RPS?"
                  className="border-input bg-muted/40 w-full rounded-xl border p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  value={optA}
                  onChange={(e) => setOptA(e.target.value)}
                  placeholder="Opsi A (Skor 5)"
                  className="border-input bg-muted/40 h-9 rounded-xl border px-3 text-xs"
                />
                <input
                  value={optB}
                  onChange={(e) => setOptB(e.target.value)}
                  placeholder="Opsi B (Skor 4)"
                  className="border-input bg-muted/40 h-9 rounded-xl border px-3 text-xs"
                />
                <input
                  value={optC}
                  onChange={(e) => setOptC(e.target.value)}
                  placeholder="Opsi C (Skor 3)"
                  className="border-input bg-muted/40 h-9 rounded-xl border px-3 text-xs"
                />
                <input
                  value={optD}
                  onChange={(e) => setOptD(e.target.value)}
                  placeholder="Opsi D (Skor 2)"
                  className="border-input bg-muted/40 h-9 rounded-xl border px-3 text-xs"
                />
                <input
                  value={optE}
                  onChange={(e) => setOptE(e.target.value)}
                  placeholder="Opsi E (Skor 1)"
                  className="border-input bg-muted/40 col-span-2 h-9 rounded-xl border px-3 text-xs"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                onPress={() => setQuestionTemplateId(null)}
              >
                Batal
              </Button>
              <Button
                className="rounded-full px-5"
                isDisabled={busy || !qText.trim() || !optA.trim() || !optB.trim()}
                onPress={async () => {
                  const targetTpl = templates.find(
                    (t) => t.id === questionTemplateId
                  )
                  setBusy(true)
                  try {
                    await createSurveyQuestion(questionTemplateId, {
                      sort_order: (targetTpl?.questions_count ?? 0) + 1,
                      question_text: qText.trim(),
                      option_a: optA.trim(),
                      option_b: optB.trim(),
                      option_c: optC.trim() || undefined,
                      option_d: optD.trim() || undefined,
                      option_e: optE.trim() || undefined,
                    })
                    toast.success("Pertanyaan berhasil ditambahkan!")
                    setQText("")
                    setQuestionTemplateId(null)
                    invalidate(["si-imut", "surveys"])
                  } catch (e) {
                    toast.error(
                      e instanceof Error
                        ? e.message
                        : "Gagal menambah pertanyaan"
                    )
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                Simpan Pertanyaan
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <XlsxImportModal
        open={Boolean(importSurveyTpl)}
        onClose={() => setImportSurveyTpl(null)}
        title={`Import Pertanyaan — ${importSurveyTpl?.title ?? ""}`}
        description="Unggah daftar butir pertanyaan survei beserta pilihan jawaban skala A–E dari Excel."
        templateUrl="/internal/import/templates/survey-questions"
        importUrl={`/internal/import/survey-questions/${importSurveyTpl?.id ?? ""}`}
        onSuccess={() => invalidate(["si-imut", "surveys"])}
      />
    </div>
  )
}
