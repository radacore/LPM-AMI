import * as React from "react"
import { RoleAccess } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { saveAccreditationAuditScore } from "@/features/si-imut/api"
import {
  useAccreditationAuditScoresQuery,
  useAccreditationAuditsQuery,
  useInvalidateSiImut,
} from "@/features/si-imut/queries"
import { useSession } from "@/lib/auth-client"

export function AccreditationAuditsView() {
  const { data: session } = useSession()
  const roleAccess = Number(
    (session?.user as { roleAccess?: number } | undefined)?.roleAccess ?? 10
  )
  const isAsesor = roleAccess === RoleAccess.ASESOR

  const auditsQuery = useAccreditationAuditsQuery()
  const invalidate = useInvalidateSiImut()
  const audits = auditsQuery.data ?? []

  const [selectedAuditId, setSelectedAuditId] = React.useState<string>("")
  React.useEffect(() => {
    if (!selectedAuditId && audits.length > 0) {
      setSelectedAuditId(audits[0].id)
    }
  }, [audits, selectedAuditId])

  const selectedAudit = audits.find((a) => a.id === selectedAuditId)
  const scoresQuery = useAccreditationAuditScoresQuery(selectedAuditId || null)
  const [busyId, setBusyId] = React.useState<string | null>(null)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Audit Akreditasi Internal
        </h1>
        <p className="text-muted-foreground text-sm">
          Penilaian simulasi akreditasi oleh Asesor Internal (Poin 1–4) dengan perhitungan skor terbobot otomatis.
        </p>
      </div>

      {/* Audit Selector */}
      <div className="flex flex-wrap gap-3">
        {audits.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setSelectedAuditId(a.id)}
            className={`rounded-2xl border p-4 text-left transition-all ${
              selectedAuditId === a.id
                ? "border-primary bg-primary/10"
                : "border-border bg-card"
            }`}
          >
            <p className="text-sm font-bold">{a.unit_name}</p>
            <p className="text-muted-foreground text-xs">
              {a.category_name} • TS {a.ts_year} • Jadwal: {a.audit_date}
            </p>
            <p className="mt-1.5 text-xs font-semibold text-primary">
              Skor Terbobot: {a.total_weighted_score} / {a.max_weighted_score}
            </p>
          </button>
        ))}
      </div>

      {/* Scoring List */}
      {selectedAudit ? (
        <div className="bg-card border-border rounded-2xl border p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h2 className="text-base font-semibold">
                Lembar Penilaian — {selectedAudit.unit_name}
              </h2>
              <p className="text-muted-foreground text-xs">
                Asesor 1: {selectedAudit.asesor_1_name ?? "-"} • Asesor 2:{" "}
                {selectedAudit.asesor_2_name ?? "-"}
              </p>
            </div>
            <div className="bg-primary/12 text-primary rounded-xl px-3.5 py-2 text-sm font-bold">
              Total Skor: {selectedAudit.total_weighted_score} /{" "}
              {selectedAudit.max_weighted_score}
            </div>
          </div>

          <div className="space-y-3">
            {(scoresQuery.data ?? []).map((item) => (
              <div
                key={item.criteria_id}
                className="border-border flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
              >
                <div className="flex-1">
                  <span className="bg-muted rounded px-2 py-0.5 text-[11px] font-bold">
                    {item.item_code} • {item.criteria_group} (Bobot {item.weight})
                  </span>
                  <p className="mt-1 text-sm font-medium">{item.description}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  {isAsesor ? (
                    [1, 2, 3, 4].map((scoreVal) => (
                      <Button
                        key={scoreVal}
                        size="sm"
                        className="rounded-full"
                        variant={item.score === scoreVal ? "default" : "outline"}
                        isDisabled={busyId === item.criteria_id}
                        onPress={async () => {
                          setBusyId(item.criteria_id)
                          try {
                            await saveAccreditationAuditScore(selectedAudit.id, {
                              criteria_id: item.criteria_id,
                              score: scoreVal,
                            })
                            toast.success(`Skor ${item.item_code} disimpan (${scoreVal})`)
                            invalidate(["si-imut", "accred"])
                          } finally {
                            setBusyId(null)
                          }
                        }}
                      >
                        {scoreVal}
                      </Button>
                    ))
                  ) : (
                    <span className="bg-secondary text-primary rounded-full px-3.5 py-1 text-xs font-bold">
                      Skor: {item.score ?? "Belum dinilai"} ({item.weighted_score})
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
