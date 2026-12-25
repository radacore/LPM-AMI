import { Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowUpRight01Icon,
  Layers01Icon,
  Shield01Icon,
} from "@hugeicons/core-free-icons"
import { type DashboardSummaryDto, RoleAccess } from "@workspace/shared"

export function UnitRoleDashboard({
  data,
  userName,
}: {
  data: DashboardSummaryDto
  userName: string
}) {
  const role = data.role_access
  const isGkm = role === RoleAccess.GKM
  const isKaprodi = role === RoleAccess.KAPRODI
  const isPic = role === RoleAccess.PIMPINAN_PIC
  const myUnit = data.unit_performance[0]

  return (
    <div className="space-y-5">
      {/* Role-Specific Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
            <span className="text-foreground">
              {isGkm
                ? "Ruang Kerja GKM, "
                : isKaprodi
                  ? "Dashboard Kaprodi, "
                  : "Panel Pimpinan / PIC, "}
            </span>
            <span className="text-muted-foreground font-normal">{userName}</span>
          </h1>
          <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
            {isGkm
              ? `Fokus pengisian LED, tindak lanjut RTL, dan kelengkapan dokumen ${data.unit_name ?? "Prodi"}`
              : isKaprodi
                ? `Ringkasan kesiapan akreditasi, hasil AMI, dan kepuasan layanan ${data.unit_name ?? "Prodi"}`
                : `Daftar RTL & Rencana Peningkatan yang menunjuk jabatan Anda sebagai PIC (${data.unit_name ?? "Unit"})`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/ami"
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold shadow-xs"
          >
            {isGkm
              ? "Lanjutkan Isi LED & RTL →"
              : isKaprodi
                ? "Tinjau Hasil AMI Prodi →"
                : "Lihat Tugas PIC RTL →"}
          </Link>
        </div>
      </div>

      {/* Role-Specific Top Bento Cards */}
      {isPic ? (
        /* PIMPINAN / PIC VIEW */
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bg-card border-border rounded-[28px] border p-5 shadow-xs lg:col-span-4">
            <div className="rounded-[22px] bg-gradient-to-br from-[#178a54] to-[#0d5432] p-5 text-white">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                Pimpinan / PIC Tindak Lanjut
              </span>
              <p className="mt-4 text-xs text-emerald-100">
                Total Temuan Terbuka Unit
              </p>
              <p className="font-heading mt-0.5 text-3xl font-bold">
                {data.kpis.ami_open_findings} Temuan
              </p>
              <p className="mt-4 text-[11px] text-emerald-100">
                {data.kpis.ami_verified_rtls} RTL telah diverifikasi & ditutup
              </p>
            </div>
          </div>

          <div className="bg-card border-border rounded-[28px] border p-5 shadow-xs lg:col-span-8">
            <h2 className="text-base font-bold">
              Status Penyelesaian RTL Berdasarkan Jabatan PIC
            </h2>
            <p className="text-muted-foreground text-xs">
              Pantau penyelesaian tindak lanjut di bawah koordinasi pimpinan
            </p>
            <div className="mt-4 space-y-2.5">
              {data.rtl_by_pic.map((p) => (
                <div
                  key={p.position_name}
                  className="bg-muted/40 flex items-center justify-between rounded-2xl px-4 py-3 text-xs"
                >
                  <span className="font-bold">{p.position_name}</span>
                  <div className="flex gap-2 font-semibold">
                    <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-rose-700">
                      {p.open_count} Perlu Aksi
                    </span>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-amber-700">
                      {p.submitted_count} Menunggu Verif
                    </span>
                    <span className="bg-secondary text-primary rounded-full px-2.5 py-0.5">
                      {p.verified_count} Tutup
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : isKaprodi ? (
        /* KAPRODI EXECUTIVE PRODI VIEW */
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bg-card border-border rounded-[28px] border p-5 shadow-xs lg:col-span-4">
            <div className="rounded-[22px] bg-gradient-to-br from-[#178a54] to-[#0d5432] p-5 text-white">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                  Kesiapan Akreditasi
                </span>
                <HugeiconsIcon icon={Layers01Icon} className="size-5 opacity-80" />
              </div>
              <p className="mt-4 text-xs text-emerald-100">
                {myUnit?.accred_category ?? "Simulasi Skor Akreditasi"}
              </p>
              <p className="font-heading mt-0.5 text-3xl font-bold">
                {myUnit?.accred_score ?? 0}{" "}
                <span className="text-sm font-normal text-emerald-100">
                  / {myUnit?.accred_max ?? 0}
                </span>
              </p>
              <p className="mt-4 text-[11px] text-emerald-100">
                {myUnit?.accred_docs ?? 0} Dokumen TS terlampir
              </p>
            </div>
          </div>

          <div className="bg-card border-border rounded-[28px] border p-5 shadow-xs lg:col-span-4">
            <p className="text-sm font-bold">Kesehatan Mutu AMI Prodi</p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="bg-secondary rounded-2xl p-3">
                <p className="text-primary text-[11px]">Sesuai (S)</p>
                <p className="font-heading text-primary text-2xl font-bold">
                  {data.finding_breakdown.sesuai}
                </p>
              </div>
              <div className="rounded-2xl bg-amber-500/10 p-3">
                <p className="text-[11px] text-amber-700">Observasi</p>
                <p className="font-heading text-2xl font-bold text-amber-700">
                  {data.finding_breakdown.observasi}
                </p>
              </div>
              <div className="rounded-2xl bg-orange-500/10 p-3">
                <p className="text-[11px] text-orange-700">KTs Minor</p>
                <p className="font-heading text-2xl font-bold text-orange-700">
                  {data.finding_breakdown.kts_minor}
                </p>
              </div>
              <div className="rounded-2xl bg-rose-500/10 p-3">
                <p className="text-[11px] text-rose-700">KTs Mayor</p>
                <p className="font-heading text-2xl font-bold text-rose-700">
                  {data.finding_breakdown.kts_mayor}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-card border-border flex flex-col justify-between rounded-[28px] border p-5 shadow-xs lg:col-span-4">
            <div>
              <p className="text-sm font-bold">Kepuasan Layanan Prodi (IKM)</p>
              <p className="font-heading text-primary mt-3 text-4xl font-bold">
                {data.kpis.survey_avg_score}{" "}
                <span className="text-muted-foreground text-sm font-normal">
                  / 5.00
                </span>
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                Dari {data.kpis.survey_respondents} responden terverifikasi
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <Link
                to="/surveys"
                className="bg-primary text-primary-foreground inline-flex h-10 flex-1 items-center justify-center rounded-full text-xs font-semibold"
              >
                Rekap Survei
              </Link>
              <Link
                to="/accreditation/audits"
                className="bg-muted inline-flex h-10 flex-1 items-center justify-center rounded-full text-xs font-semibold"
              >
                Skor Asesor
              </Link>
            </div>
          </div>
        </div>
      ) : (
        /* GKM PRODI EXECUTION CHECKLIST VIEW */
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bg-card border-border rounded-[28px] border p-5 shadow-xs lg:col-span-4">
            <div className="rounded-[22px] bg-gradient-to-br from-[#178a54] to-[#0d5432] p-5 text-white">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                  GKM Prodi
                </span>
                <HugeiconsIcon icon={Shield01Icon} className="size-5 opacity-80" />
              </div>
              <p className="mt-4 text-xs text-emerald-100">
                Progres Pengisian LED
              </p>
              <p className="font-heading mt-0.5 text-3xl font-bold">
                {data.kpis.ami_led_progress_pct}%
              </p>
              <p className="mt-4 text-[11px] text-emerald-100">
                {data.kpis.total_standards} Standar • {data.kpis.total_indicators} Butir Indikator
              </p>
            </div>
          </div>

          <div className="bg-card border-border rounded-[28px] border p-5 shadow-xs lg:col-span-8">
            <h2 className="text-base font-bold">
              Checklist Eksekusi PPEPP — {data.unit_name}
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Link
                to="/ami"
                className="border-border hover:border-primary/40 rounded-2xl border p-4 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">
                    1. Evaluasi Diri
                  </span>
                  <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4 text-primary" />
                </div>
                <p className="font-heading mt-2 text-2xl font-bold">
                  {data.kpis.ami_led_progress_pct}%
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  Isi & submit langsung LED
                </p>
              </Link>

              <Link
                to="/ami"
                className="border-border hover:border-primary/40 rounded-2xl border p-4 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">
                    2. Temuan & RTL
                  </span>
                  <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4 text-primary" />
                </div>
                <p className="font-heading mt-2 text-2xl font-bold text-rose-600">
                  {data.kpis.ami_open_findings} Terbuka
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {data.kpis.ami_verified_rtls} RTL terverifikasi
                </p>
              </Link>

              <Link
                to="/documents"
                className="border-border hover:border-primary/40 rounded-2xl border p-4 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">
                    3. Pusat Dokumen
                  </span>
                  <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4 text-primary" />
                </div>
                <p className="font-heading mt-2 text-2xl font-bold">
                  {data.kpis.total_documents} Berkas
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  PDF Lokal & Google Drive
                </p>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Priority Tasks & Schedule */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="bg-card border-border rounded-[28px] border p-5 shadow-xs lg:col-span-7">
          <h2 className="text-base font-bold">Tugas Prioritas Anda</h2>
          <div className="mt-4 space-y-2.5">
            {data.action_items.map((item) => (
              <Link
                key={item.id}
                to={item.link_url}
                className="border-border hover:border-primary/40 flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition-colors"
              >
                <div>
                  <span className="bg-secondary text-primary rounded-full px-2.5 py-0.5 text-[10px] font-bold">
                    {item.badge}
                  </span>
                  <p className="mt-1 text-sm font-bold">{item.title}</p>
                  <p className="text-muted-foreground text-xs">{item.subtitle}</p>
                </div>
                <span className="text-primary shrink-0 text-xs font-bold">
                  Kerjakan →
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-card border-border rounded-[28px] border p-5 shadow-xs lg:col-span-5">
          <h2 className="text-base font-bold">Jadwal Audit Terkait</h2>
          <div className="mt-4 space-y-2.5">
            {data.upcoming_events.map((ev) => (
              <div
                key={ev.id}
                className="bg-muted/40 flex items-center justify-between rounded-2xl px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-bold">{ev.title}</p>
                  <p className="text-muted-foreground">{ev.date}</p>
                </div>
                <Link
                  to={ev.type === "AMI" ? "/ami" : "/accreditation/audits"}
                  className="text-primary font-bold hover:underline"
                >
                  Buka →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
