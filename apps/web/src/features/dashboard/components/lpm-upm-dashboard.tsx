import * as React from "react"
import { Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowUpRight01Icon,
  Calendar01Icon,
  Shield01Icon,
} from "@hugeicons/core-free-icons"
import type { DashboardSummaryDto } from "@workspace/shared"

export function LpmUpmDashboard({
  data,
  userName,
  isUpm = false,
}: {
  data: DashboardSummaryDto
  userName: string
  isUpm?: boolean
}) {
  const [chartTab, setChartTab] = React.useState<"PRODI" | "TEMUAN">("PRODI")
  const kpis = data.kpis
  const findings = data.finding_breakdown
  const units = data.unit_performance ?? []
  const rtlByPic = data.rtl_by_pic ?? []
  const surveyGroups = data.survey_by_group ?? []
  const actionItems = data.action_items ?? []

  const barItems =
    chartTab === "PRODI" && units.length > 0
      ? units.map((u) => ({
          label: u.unit_code,
          sub: u.unit_name.replace("Prodi S1 ", ""),
          value: u.led_pct,
          suffix: "%",
        }))
      : [
          { label: "Sesuai", sub: "S", value: findings.sesuai, suffix: "" },
          { label: "Observasi", sub: "OB", value: findings.observasi, suffix: "" },
          { label: "Minor", sub: "KTsMi", value: findings.kts_minor, suffix: "" },
          { label: "Mayor", sub: "KTsMa", value: findings.kts_mayor, suffix: "" },
          { label: "Verif TL", sub: "Tutup", value: kpis.ami_verified_rtls, suffix: "" },
        ]

  const maxBar = Math.max(1, ...barItems.map((b) => b.value))
  const peakIdx = barItems.reduce(
    (best, cur, idx, arr) => (cur.value > arr[best].value ? idx : best),
    0
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
            <span className="text-foreground">
              {isUpm ? "Koordinasi Mutu Fakultas, " : "Command Center LPM, "}
            </span>
            <span className="text-muted-foreground font-normal">{userName}</span>
          </h1>
          <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
            {isUpm
              ? `Monitoring ${units.length} program studi di bawah ${data.unit_name ?? "Fakultas"}`
              : `Pengawasan SPMI, AMI, Akreditasi & IKM lintas ${kpis.total_units} unit kerja universitas`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="bg-card border-border inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-semibold shadow-xs">
            <HugeiconsIcon icon={Calendar01Icon} className="text-primary size-4" />
            <span>Siklus 2025-2026 • Ganjil</span>
          </div>
          {!isUpm ? (
            <Link
              to="/spmi/cycles"
              className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold shadow-xs"
            >
              + Kelola Siklus SPMI
            </Link>
          ) : (
            <Link
              to="/documents"
              className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold shadow-xs"
            >
              Dokumen Fakultas
            </Link>
          )}
        </div>
      </div>

      {/* Top 3-Column Bento */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-3">
          <div className="bg-card border-border rounded-[28px] border p-4 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <p className="text-sm font-semibold">
                  {isUpm ? "Kesiapan Fakultas" : "Kesiapan Universitas"}
                </p>
                <p className="text-muted-foreground text-[11px]">
                  Rata-rata progres LED
                </p>
              </div>
              <Link
                to="/ami"
                className="bg-muted hover:bg-secondary hover:text-primary flex size-8 items-center justify-center rounded-full"
              >
                <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
              </Link>
            </div>
            <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#178a54] via-[#147447] to-[#0d5432] p-5 text-white shadow-md">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                  {data.role_label}
                </span>
                <HugeiconsIcon icon={Shield01Icon} className="size-5 opacity-80" />
              </div>
              <p className="mt-4 text-[11px] text-emerald-100">
                Progres LED Terkumpul
              </p>
              <p className="font-heading mt-0.5 text-3xl font-bold">
                {kpis.ami_led_progress_pct}%
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-[11px] text-emerald-100">
                <span>{kpis.total_standards} Standar</span>
                <span>{kpis.total_indicators} Indikator</span>
              </div>
            </div>
          </div>

          <div className="bg-card border-border flex items-center justify-between rounded-[24px] border p-5 shadow-xs">
            <div>
              <p className="text-muted-foreground text-xs">Indeks Survei (IKM)</p>
              <p className="font-heading mt-1 text-2xl font-bold">
                {kpis.survey_avg_score}{" "}
                <span className="text-muted-foreground text-xs font-normal">
                  / 5.00
                </span>
              </p>
            </div>
            <span className="bg-secondary text-primary rounded-full px-3 py-1 text-xs font-bold">
              {kpis.survey_respondents} Respon
            </span>
          </div>
        </div>

        {/* Center: Prodi Comparison Chart */}
        <div className="bg-card border-border flex flex-col justify-between rounded-[28px] border p-5 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">
                {chartTab === "PRODI"
                  ? "Perbandingan Progres LED per Prodi"
                  : "Sebaran Temuan AMI"}
              </h2>
              <p className="text-muted-foreground text-[11px]">
                {isUpm
                  ? "Perbandingan prodi di lingkungan fakultas"
                  : "Perbandingan seluruh prodi binaan LPM"}
              </p>
            </div>
            <div className="bg-muted inline-flex rounded-full p-1">
              {(["PRODI", "TEMUAN"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setChartTab(t)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                    chartTab === t
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground"
                  }`}
                >
                  {t === "PRODI" ? "Per Prodi" : "Temuan"}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 flex h-56 items-end justify-between gap-3 px-2 pt-8">
            {barItems.map((b, idx) => {
              const isPeak = idx === peakIdx
              const heightPct = Math.max(16, Math.round((b.value / maxBar) * 100))
              return (
                <div
                  key={b.label}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <div className="flex w-full flex-1 flex-col items-center justify-end">
                    <span
                      className={`mb-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isPeak
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      {b.value}
                      {b.suffix}
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[46px] rounded-full ${
                        isPeak ? "bg-striped-emerald" : "bg-striped-sage"
                      }`}
                    />
                  </div>
                  <span className="text-muted-foreground text-center text-[10px] font-semibold uppercase">
                    {b.sub}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right: Priority Action Items */}
        <div className="bg-card border-border flex flex-col justify-between rounded-[28px] border p-5 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Perlu Perhatian Segera</h2>
              <span className="rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                {kpis.ami_open_findings} Terbuka
              </span>
            </div>
            <div className="mt-3.5 space-y-2.5">
              {actionItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.link_url}
                  className="border-border hover:border-primary/40 block rounded-2xl border p-3 transition-colors"
                >
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.tone === "rose"
                        ? "bg-rose-500/15 text-rose-700"
                        : item.tone === "amber"
                          ? "bg-amber-500/15 text-amber-700"
                          : "bg-secondary text-primary"
                    }`}
                  >
                    {item.badge}
                  </span>
                  <p className="mt-1.5 text-xs font-bold">{item.title}</p>
                  <p className="text-muted-foreground mt-0.5 text-[11px]">
                    {item.subtitle}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <Link
              to="/ami"
              className="bg-primary text-primary-foreground inline-flex h-10 flex-1 items-center justify-center rounded-full text-xs font-semibold"
            >
              Pantau AMI ↑
            </Link>
            <Link
              to="/accreditation/audits"
              className="bg-muted inline-flex h-10 flex-1 items-center justify-center rounded-full text-xs font-semibold"
            >
              Akreditasi ↓
            </Link>
          </div>
        </div>
      </div>

      {/* Prodi Compliance Matrix */}
      <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">
              {isUpm
                ? `Matriks Progres Prodi — ${data.unit_name ?? "Fakultas"}`
                : "Matriks Kepatuhan Mutu & Akreditasi Lintas Program Studi"}
            </h2>
            <p className="text-muted-foreground text-xs">
              Progres LED, temuan AMI (S / OB / Minor / Mayor), penutupan RTL, dan skor simulasi akreditasi
            </p>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted-foreground border-b border-border text-xs">
              <tr>
                <th className="pb-3 font-medium">Program Studi</th>
                <th className="pb-3 font-medium">Progres LED</th>
                <th className="pb-3 font-medium">Temuan AMI</th>
                <th className="pb-3 font-medium">Penutupan RTL</th>
                <th className="pb-3 font-medium">Akreditasi</th>
                <th className="pb-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {units.map((u) => (
                <tr key={u.unit_id} className="hover:bg-muted/20">
                  <td className="py-3.5">
                    <p className="font-bold">{u.unit_name}</p>
                    <p className="text-muted-foreground text-xs">
                      Kode {u.unit_code} • {u.standards_count} Standar
                    </p>
                  </td>
                  <td className="py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="bg-muted h-2 w-24 overflow-hidden rounded-full">
                        <div
                          className="bg-primary h-full rounded-full"
                          style={{ width: `${u.led_pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold">{u.led_pct}%</span>
                    </div>
                  </td>
                  <td className="py-3.5">
                    <div className="flex flex-wrap gap-1 text-[11px] font-bold">
                      <span className="bg-secondary text-primary rounded-full px-2 py-0.5">
                        S:{u.sesuai}
                      </span>
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-amber-700">
                        OB:{u.observasi}
                      </span>
                      <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-orange-700">
                        Mi:{u.kts_minor}
                      </span>
                      <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-rose-700">
                        Ma:{u.kts_mayor}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 text-xs">
                    <span className="font-bold text-primary">
                      {u.rtl_verified}/{u.rtl_total}
                    </span>{" "}
                    tutup
                  </td>
                  <td className="py-3.5 text-xs">
                    {u.accred_category ? (
                      <span className="font-semibold">
                        {u.accred_score} / {u.accred_max} ({u.accred_docs} dok)
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="py-3.5 text-right">
                    <Link
                      to="/ami"
                      className="bg-secondary text-primary hover:bg-primary hover:text-primary-foreground inline-flex h-8 items-center rounded-full px-3.5 text-xs font-semibold transition-colors"
                    >
                      Tinjau →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom: PIC Bottleneck + Survey Breakdown */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="bg-card border-border rounded-[28px] border p-6 shadow-xs">
          <h2 className="text-base font-bold">Beban PIC Tindak Lanjut (RTL)</h2>
          <div className="mt-4 space-y-2.5">
            {rtlByPic.map((p) => (
              <div
                key={p.position_name}
                className="bg-muted/40 flex items-center justify-between rounded-2xl px-4 py-3 text-xs"
              >
                <span className="font-bold">{p.position_name}</span>
                <div className="flex gap-1.5 font-semibold">
                  <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-rose-700">
                    {p.open_count} Proses
                  </span>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-amber-700">
                    {p.submitted_count} Verif
                  </span>
                  <span className="bg-secondary text-primary rounded-full px-2.5 py-0.5">
                    {p.verified_count} Selesai
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-card border-border rounded-[28px] border p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Partisipasi Survei (5 Kelompok)</h2>
            <Link to="/surveys" className="text-primary text-xs font-bold hover:underline">
              Rekap →
            </Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {surveyGroups.map((g) => (
              <div key={g.group} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold">{g.label}</span>
                  <span className="text-muted-foreground">
                    {g.count} ({g.percent}%)
                  </span>
                </div>
                <div className="bg-muted h-2 overflow-hidden rounded-full">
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
    </div>
  )
}
