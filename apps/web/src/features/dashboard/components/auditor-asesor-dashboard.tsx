import { Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import { Layers01Icon, Shield01Icon } from "@hugeicons/core-free-icons"
import { type DashboardSummaryDto, RoleAccess } from "@workspace/shared"

export function AuditorAsesorDashboard({
  data,
  userName,
}: {
  data: DashboardSummaryDto
  userName: string
}) {
  const role = data.role_access
  const isAsesor = role === RoleAccess.ASESOR
  const isObserver = role === RoleAccess.OBSERVER

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
            <span className="text-foreground">
              {isAsesor
                ? "Workbench Asesor Akreditasi, "
                : isObserver
                  ? "Panel Observer AMI, "
                  : "Workbench Auditor Internal, "}
            </span>
            <span className="text-muted-foreground font-normal">{userName}</span>
          </h1>
          <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
            {isAsesor
              ? "Daftar program studi yang ditugaskan untuk penilaian simulasi skor akreditasi internal"
              : isObserver
                ? "Pantau kepatuhan kode etik dan jalannya pelaksanaan Audit Mutu Internal"
                : "Antrean desk evaluation LED, pencatatan temuan PLOR, dan verifikasi bukti tindak lanjut (TL)"}
          </p>
        </div>

        <Link
          to={isAsesor ? "/accreditation/audits" : "/ami"}
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center rounded-full px-5 text-xs font-semibold shadow-xs"
        >
          {isAsesor
            ? "Mulai Penilaian Asesor →"
            : isObserver
              ? "Tulis Catatan Observasi →"
              : "Buka Antrean Audit AMI →"}
        </Link>
      </div>

      {/* Top Summary Strip */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="bg-card border-border rounded-[28px] border p-5 shadow-xs lg:col-span-4">
          <div className="rounded-[22px] bg-gradient-to-br from-[#178a54] to-[#0d5432] p-5 text-white">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                {data.role_label}
              </span>
              <HugeiconsIcon
                icon={isAsesor ? Layers01Icon : Shield01Icon}
                className="size-5 opacity-80"
              />
            </div>
            <p className="mt-4 text-xs text-emerald-100">
              {isAsesor
                ? "Audit Akreditasi Ditugaskan"
                : isObserver
                  ? "Siklus AMI Dipantau"
                  : "Bukti TL Menunggu Verifikasi"}
            </p>
            <p className="font-heading mt-0.5 text-3xl font-bold">
              {isAsesor
                ? `${data.upcoming_events.filter((e) => e.type === "AKREDITASI").length} Prodi`
                : isObserver
                  ? `${data.upcoming_events.filter((e) => e.type === "AMI").length} Siklus`
                  : `${data.kpis.ami_pending_verify_rtls} Bukti TL`}
            </p>
          </div>
        </div>

        <div className="bg-card border-border rounded-[28px] border p-5 shadow-xs lg:col-span-8">
          <h2 className="text-base font-bold">
            {isAsesor
              ? "Ringkasan Penilaian Prodi"
              : "Rekap Temuan pada Siklus Penugasan Anda"}
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="bg-secondary rounded-2xl p-4">
              <p className="text-primary text-xs font-medium">Sesuai (S)</p>
              <p className="font-heading text-primary mt-1 text-2xl font-bold">
                {data.finding_breakdown.sesuai}
              </p>
            </div>
            <div className="rounded-2xl bg-amber-500/10 p-4">
              <p className="text-xs font-medium text-amber-700">Observasi</p>
              <p className="font-heading mt-1 text-2xl font-bold text-amber-700">
                {data.finding_breakdown.observasi}
              </p>
            </div>
            <div className="rounded-2xl bg-orange-500/10 p-4">
              <p className="text-xs font-medium text-orange-700">KTs Minor</p>
              <p className="font-heading mt-1 text-2xl font-bold text-orange-700">
                {data.finding_breakdown.kts_minor}
              </p>
            </div>
            <div className="rounded-2xl bg-rose-500/10 p-4">
              <p className="text-xs font-medium text-rose-700">KTs Mayor</p>
              <p className="font-heading mt-1 text-2xl font-bold text-rose-700">
                {data.finding_breakdown.kts_mayor}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Assignment List */}
      <div className="bg-card border-border rounded-[28px] border p-6 shadow-xs">
        <h2 className="text-base font-bold">Daftar Penugasan Aktif</h2>
        <div className="mt-4 space-y-2.5">
          {data.upcoming_events
            .filter((e) => (isAsesor ? e.type === "AKREDITASI" : e.type === "AMI"))
            .map((ev) => (
              <div
                key={ev.id}
                className="border-border flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4"
              >
                <div>
                  <p className="text-sm font-bold">{ev.title}</p>
                  <p className="text-muted-foreground text-xs">
                    Unit: {ev.unit_name} • Jadwal: {ev.date}
                  </p>
                </div>
                <Link
                  to={isAsesor ? "/accreditation/audits" : "/ami"}
                  className="bg-secondary text-primary hover:bg-primary hover:text-primary-foreground rounded-full px-4 py-2 text-xs font-semibold transition-colors"
                >
                  {isAsesor
                    ? "Buka Lembar Skor →"
                    : isObserver
                      ? "Pantau & Catat →"
                      : "Audit / Verifikasi →"}
                </Link>
              </div>
            ))}
        </div>
      </div>
    </div>
  )
}
