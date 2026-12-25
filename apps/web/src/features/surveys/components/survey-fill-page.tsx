import * as React from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import {
  RESPONDENT_GROUP_LABELS,
  type RespondentGroup,
  RoleAccess,
} from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { submitSurveyResponse } from "@/features/si-imut/api"
import {
  useInvalidateSiImut,
  useSurveyPeriodsQuery,
  useSurveyTemplatesQuery,
} from "@/features/si-imut/queries"
import { useSession } from "@/lib/auth-client"

export function SurveyFillPage({ periodId }: { periodId: string }) {
  const navigate = useNavigate()
  const { data: session } = useSession()
  const roleAccess = Number(
    (session?.user as { roleAccess?: number } | undefined)?.roleAccess ?? 10
  )
  const canFillSurvey = [
    RoleAccess.RESPONDEN,
    RoleAccess.GKM,
    RoleAccess.KAPRODI,
    RoleAccess.UPM,
    RoleAccess.PIMPINAN_PIC,
  ].includes(roleAccess as any)

  if (!canFillSurvey) {
    return (
      <div className="bg-card border-border mx-auto max-w-xl rounded-[28px] border p-10 text-center">
        <p className="text-base font-bold">Akses Pengisian Survei Dibatasi</p>
        <p className="text-muted-foreground mt-1 text-xs">
          Role Anda hanya memiliki akses untuk melihat rekapitulasi hasil survei, bukan mengisi kuesioner.
        </p>
        <Link
          to="/surveys"
          className="text-primary mt-4 inline-block text-xs font-bold hover:underline"
        >
          ← Kembali ke Rekap Survei
        </Link>
      </div>
    )
  }

  const periodsQuery = useSurveyPeriodsQuery()
  const templatesQuery = useSurveyTemplatesQuery()
  const invalidate = useInvalidateSiImut()

  const period = (periodsQuery.data ?? []).find((p) => p.id === periodId)
  const template = (templatesQuery.data ?? []).find(
    (t) => t.id === period?.template_id
  )

  const [respondentGroup, setRespondentGroup] = React.useState<RespondentGroup>(
    roleAccess === RoleAccess.RESPONDEN ? "MAHASISWA" : "DOSEN"
  )
  const [answers, setAnswers] = React.useState<
    Record<string, "A" | "B" | "C" | "D" | "E">
  >({})
  const [busy, setBusy] = React.useState(false)

  const questions = template?.questions ?? []
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length

  if (!period || !template) {
    return (
      <div className="bg-card border-border rounded-[28px] border p-10 text-center text-sm text-muted-foreground">
        Memuat kuesioner...
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/surveys"
            className="text-muted-foreground hover:text-primary text-xs font-semibold"
          >
            ← Kembali ke Survei Kinerja
          </Link>
          <h1 className="font-heading mt-1 text-2xl font-bold tracking-tight">
            {template.title}
          </h1>
          <p className="text-muted-foreground text-xs">
            {period.unit_name} • Siklus {period.cycle_label}
          </p>
        </div>

        <div className="bg-card border-border rounded-full border px-4 py-2 text-xs font-semibold">
          Progres: {answeredCount} / {questions.length} terjawab
        </div>
      </div>

      {period.already_submitted ? (
        <div className="bg-card border-border rounded-[28px] border p-10 text-center">
          <p className="text-lg font-bold text-primary">
            ✓ Anda sudah mengisi survei ini
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            Terima kasih atas partisipasi Anda. Akun NIM/NIDN hanya dapat mengisi 1 kali per periode survei.
          </p>
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (answeredCount < questions.length) {
              toast.error("Harap lengkapi seluruh pertanyaan terlebih dahulu")
              return
            }
            setBusy(true)
            try {
              await submitSurveyResponse(period.id, {
                respondent_group: respondentGroup,
                answers: questions.map((q) => ({
                  question_id: q.id,
                  choice: answers[q.id],
                })),
              })
              toast.success("Jawaban survei Anda berhasil dikirim!")
              invalidate(["si-imut", "surveys"])
              navigate({ to: "/surveys" })
            } catch (err: any) {
              toast.error(err?.message || "Gagal mengirim survei")
            } finally {
              setBusy(false)
            }
          }}
          className="space-y-4"
        >
          <div className="bg-card border-border flex flex-wrap items-center justify-between gap-3 rounded-[24px] border p-5">
            <p className="text-sm font-semibold">Pilih Kelompok Responden Anda</p>
            <div className="flex flex-wrap gap-1.5">
              {period.target_respondents.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setRespondentGroup(g)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    respondentGroup === g
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {RESPONDENT_GROUP_LABELS[g]}
                </button>
              ))}
            </div>
          </div>

          {questions.map((q) => {
            const opts: ["A" | "B" | "C" | "D" | "E", string | null][] = [
              ["A", q.option_a],
              ["B", q.option_b],
              ["C", q.option_c],
              ["D", q.option_d],
              ["E", q.option_e],
            ]
            return (
              <div
                key={q.id}
                className="bg-card border-border space-y-3 rounded-[24px] border p-5 shadow-xs"
              >
                <p className="text-sm font-semibold">
                  {q.sort_order}. {q.question_text}
                </p>
                <div className="grid gap-2 sm:grid-cols-5">
                  {opts
                    .filter(([, label]) => Boolean(label))
                    .map(([choice, label]) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() =>
                          setAnswers((p) => ({ ...p, [q.id]: choice }))
                        }
                        className={`rounded-2xl border p-3 text-left text-xs transition-all ${
                          answers[q.id] === choice
                            ? "border-primary bg-secondary text-primary font-semibold shadow-xs"
                            : "border-border hover:bg-muted/50"
                        }`}
                      >
                        <span className="font-bold">{choice}.</span> {label}
                      </button>
                    ))}
                </div>
              </div>
            )
          })}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-full px-5"
              onPress={() => navigate({ to: "/surveys" })}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="lg"
              className="rounded-full px-8"
              isDisabled={busy}
            >
              {busy ? "Mengirim..." : "Kirim Jawaban Survei"}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
