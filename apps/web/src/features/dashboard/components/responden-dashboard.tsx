import { Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import { Activity01Icon } from "@hugeicons/core-free-icons"
import type { DashboardSummaryDto } from "@workspace/shared"

export function RespondenDashboard({
  data,
  userName,
}: {
  data: DashboardSummaryDto
  userName: string
}) {
  const surveys = data.respondent_surveys ?? []
  const pendingCount = surveys.filter((s) => !s.already_submitted).length

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#178a54] via-[#137245] to-[#0c4f2f] p-7 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase">
            Portal Responden Survei (NIM / NIDN)
          </span>
          <HugeiconsIcon icon={Activity01Icon} className="size-6 opacity-80" />
        </div>
        <h1 className="font-heading mt-4 text-2xl font-bold sm:text-3xl">
          Halo, {userName}
        </h1>
        <p className="mt-1 text-sm text-emerald-100">
          {pendingCount > 0
            ? `Ada ${pendingCount} survei kinerja aktif yang menunggu partisipasi Anda.`
            : "Terima kasih! Seluruh survei aktif telah Anda isi."}
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-bold">Survei Kinerja Aktif untuk Anda</h2>
        {surveys.map((s) => (
          <div
            key={s.id}
            className="bg-card border-border flex flex-wrap items-center justify-between gap-4 rounded-[26px] border p-5 shadow-xs"
          >
            <div>
              <span className="bg-secondary text-primary rounded-full px-3 py-0.5 text-[11px] font-bold">
                {s.cycle_label}
              </span>
              <h3 className="mt-2 text-base font-bold">{s.title}</h3>
              <p className="text-muted-foreground text-xs">{s.unit_name}</p>
            </div>
            {s.already_submitted ? (
              <span className="bg-secondary text-primary rounded-full px-4 py-2 text-xs font-bold">
                ✓ Sudah Diisi
              </span>
            ) : (
              <Link
                to="/surveys/$periodId/fill"
                params={{ periodId: s.id }}
                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-5 py-2.5 text-xs font-semibold shadow-xs"
              >
                Isi Survei Sekarang →
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
