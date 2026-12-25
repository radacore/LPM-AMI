import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Activity01Icon,
  ArrowUpRight01Icon,
  Calendar01Icon,
  Layers01Icon,
  Shield01Icon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons"

import { apiFetch } from "@/lib/api-client"
import { useSession } from "@/lib/auth-client"

interface PublicOverviewDto {
  active_cycle: string
  stats: {
    total_units: number
    total_faculties: number
    total_prodis: number
    total_standards: number
    total_indicators: number
    total_documents: number
    total_users: number
    led_progress_pct: number
    ami_compliance_pct: number
    verified_rtls: number
    total_rtls: number
    survey_respondents: number
    survey_avg_score: number
  }
  ami_breakdown: {
    sesuai: number
    observasi: number
    kts_minor: number
    kts_mayor: number
  }
  ami_schedules: {
    id: string
    unit_name: string
    cycle_label: string
    audit_date: string
    status: string
    led_pct: number
  }[]
  accreditation_summary: {
    id: string
    unit_name: string
    category_name: string
    agency: string
    ts_year: string
    status: string
    weighted_score: number
    max_score: number
  }[]
  public_documents: {
    id: string
    title: string
    code: string | null
    doc_scope: string
    unit_name: string
    category_name: string
    external_url: string | null
    has_pdf: boolean
  }[]
  active_surveys: {
    id: string
    title: string
    unit_name: string
    cycle_label: string
    respondents_count: number
  }[]
}

const ROLE_ECOSYSTEM = [
  { name: "Admin LPM", desc: "Siklus, Standar Master, Jadwal AMI & Akreditasi" },
  { name: "UPM Fakultas", desc: "Monitoring & Review Mutu Prodi se-Fakultas" },
  { name: "GKM Prodi", desc: "Evaluasi Diri (LED), RTL, Hasil TL & Dokumen TS" },
  { name: "Kaprodi", desc: "Penanggung Jawab Mutu & PIC Tindak Lanjut Prodi" },
  { name: "Auditor Internal", desc: "Audit Lapangan, Temuan PLOR & Verifikasi TL" },
  { name: "Observer AMI", desc: "Pemantauan Kepatuhan Kode Etik & Proses Audit" },
  { name: "Asesor Akreditasi", desc: "Penilaian Rubrik 1–4 & Simulasi Skor Bobot" },
  { name: "Pimpinan / PIC", desc: "Rektor, WR, Dekan & Kepala Unit Pelaksana RTL" },
  { name: "Responden Survei", desc: "Mahasiswa, Dosen, Tendik, Alumni & Stakeholder" },
]

export function HomePage() {
  const { data: session } = useSession()
  const isLoggedIn = Boolean(session?.user)

  const overviewQuery = useQuery({
    queryKey: ["public", "overview"],
    queryFn: async () => {
      const res = await apiFetch<PublicOverviewDto>("/internal/public/overview")
      return res.data!
    },
  })

  const d = overviewQuery.data
  const stats = d?.stats
  const ami = d?.ami_breakdown
  const totalAudited =
    (ami?.sesuai ?? 0) +
    (ami?.observasi ?? 0) +
    (ami?.kts_minor ?? 0) +
    (ami?.kts_mayor ?? 0)

  const chartBars = [
    { label: "Sesuai", count: ami?.sesuai ?? 0 },
    { label: "Observasi", count: ami?.observasi ?? 0 },
    { label: "KTs Minor", count: ami?.kts_minor ?? 0 },
    { label: "KTs Mayor", count: ami?.kts_mayor ?? 0 },
    { label: "RTL Tutup", count: stats?.verified_rtls ?? 0 },
  ]
  const maxBarCount = Math.max(1, ...chartBars.map((b) => b.count))

  return (
    <div className="bg-background text-foreground min-h-svh w-full">
      <div className="mx-auto max-w-[1360px] px-4 py-4 sm:px-6">
        {/* FLOATING PILL TOP NAVBAR */}
        <header className="bg-card border-border sticky top-4 z-40 flex h-16 items-center justify-between gap-4 rounded-full border px-4 shadow-[0_4px_24px_rgba(15,23,20,0.05)] sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-full shadow-xs">
              <HugeiconsIcon icon={Shield01Icon} className="size-4.5" />
            </div>
            <div className="leading-tight">
              <span className="font-heading text-base font-bold tracking-tight">
                Qalibra
              </span>
              <span className="bg-secondary text-primary ml-1.5 hidden rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline-block">
                SPMI
              </span>
            </div>
          </Link>

          <nav className="bg-muted/80 hidden items-center gap-1 rounded-full p-1 md:flex">
            <a
              href="#statistik"
              className="hover:bg-card rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
            >
              Statistik Mutu
            </a>
            <a
              href="#ami"
              className="hover:bg-card rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
            >
              Transparansi AMI
            </a>
            <a
              href="#akreditasi"
              className="hover:bg-card rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
            >
              Akreditasi & Survei
            </a>
            <a
              href="#dokumen"
              className="hover:bg-card rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
            >
              Dokumen Publik
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {isLoggedIn ? (
              <Link
                to="/dashboard"
                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold shadow-xs transition-colors"
              >
                Buka Dashboard
                <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold shadow-xs transition-colors"
              >
                Masuk Qalibra
                <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
              </Link>
            )}
          </div>
        </header>

        {/* HERO SECTION */}
        <section className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <div className="bg-card border-border inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-xs">
              <span className="bg-primary size-2 rounded-full" />
              <span>Siklus Aktif: {d?.active_cycle ?? "2025-2026 (GANJIL)"}</span>
            </div>

            <h1 className="font-heading text-4xl font-bold tracking-tight sm:text-5xl">
              <span className="text-foreground">Penjaminan Mutu Internal </span>
              <span className="text-muted-foreground font-normal">
                Terukur & Transparan
              </span>
            </h1>

            <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed sm:text-base">
              <strong className="text-foreground">Qalibra</strong> adalah platform
              Sistem Informasi Penjaminan Mutu Internal berbasis siklus{" "}
              <strong className="text-foreground">PPEPP</strong> (Penetapan,
              Pelaksanaan, Evaluasi, Pengendalian, Peningkatan) yang
              menghubungkan LPM, UPM Fakultas, GKM Prodi, Kaprodi, Auditor
              Internal, Asesor Akreditasi, dan seluruh sivitas akademika.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to={isLoggedIn ? "/dashboard" : "/login"}
                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-semibold shadow-sm transition-colors"
              >
                {isLoggedIn ? "Masuk ke Dashboard Anda" : "Masuk dengan NIM / NIDN"}
                <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
              </Link>
              <a
                href="#dokumen"
                className="bg-card border-border hover:border-primary inline-flex h-11 items-center gap-2 rounded-full border px-6 text-sm font-semibold transition-colors"
              >
                Lihat Buku SPMI & Dokumen
              </a>
            </div>
          </div>

          {/* Right Hero Emerald Showcase Card */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#178a54] via-[#137245] to-[#0c4f2f] p-7 text-white shadow-xl">
              <div className="pointer-events-none absolute -top-12 -right-12 size-44 rounded-full bg-white/10" />
              <div className="pointer-events-none absolute -bottom-16 -left-10 size-44 rounded-full bg-black/15" />

              <div className="relative flex items-center justify-between">
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-xs">
                  Data Langsung PostgreSQL
                </span>
                <HugeiconsIcon icon={Shield01Icon} className="size-6 opacity-85" />
              </div>

              <div className="relative mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
                  <p className="text-xs text-emerald-100">Progres LED AMI</p>
                  <p className="font-heading mt-1 text-3xl font-bold">
                    {stats?.led_progress_pct ?? 0}%
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
                  <p className="text-xs text-emerald-100">Indeks Survei (IKM)</p>
                  <p className="font-heading mt-1 text-3xl font-bold">
                    {stats?.survey_avg_score ?? 0}
                    <span className="text-sm font-normal text-emerald-100">/5</span>
                  </p>
                </div>
              </div>

              <div className="relative mt-5 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-emerald-100">
                <span>{stats?.total_units ?? 0} Unit Kerja Terdaftar</span>
                <span>{stats?.total_users ?? 0} Pengguna Aktif</span>
              </div>
            </div>
          </div>
        </section>

        {/* LIVE 4-CARD KPI STRIP */}
        <section id="statistik" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Struktur Organisasi",
              value: `${stats?.total_units ?? 0} Unit`,
              sub: `${stats?.total_faculties ?? 0} Fakultas • ${stats?.total_prodis ?? 0} Prodi`,
              icon: UserMultipleIcon,
            },
            {
              label: "Standar & Indikator SPMI",
              value: `${stats?.total_standards ?? 0} / ${stats?.total_indicators ?? 0}`,
              sub: "Standar aktif / Butir pernyataan",
              icon: Layers01Icon,
            },
            {
              label: "Kesesuaian Audit (AMI)",
              value: `${stats?.ami_compliance_pct ?? 0}%`,
              sub: `${totalAudited} indikator telah diaudit`,
              icon: Shield01Icon,
            },
            {
              label: "Partisipasi Survei",
              value: `${stats?.survey_respondents ?? 0} Respon`,
              sub: `Skor rata-rata ${stats?.survey_avg_score ?? 0} dari 5.00`,
              icon: Activity01Icon,
            },
          ].map((k) => (
            <div
              key={k.label}
              className="bg-card border-border rounded-[26px] border p-5 shadow-[0_2px_18px_rgba(15,23,20,0.04)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-xs font-semibold">
                  {k.label}
                </span>
                <div className="bg-secondary text-primary flex size-9 items-center justify-center rounded-full">
                  <HugeiconsIcon icon={k.icon} className="size-4" />
                </div>
              </div>
              <p className="font-heading mt-3 text-2xl font-bold tracking-tight">
                {k.value}
              </p>
              <p className="text-muted-foreground mt-1 text-xs">{k.sub}</p>
            </div>
          ))}
        </section>

        {/* TRANSPARANSI AMI SECTION */}
        <section id="ami" className="mt-8 grid gap-5 lg:grid-cols-12">
          {/* Striped Capsule Bar Chart */}
          <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-5">
            <h2 className="text-base font-bold">Rekapitulasi Temuan AMI</h2>
            <p className="text-muted-foreground text-xs">
              Distribusi status hasil Audit Mutu Internal seluruh program studi
            </p>

            <div className="mt-8 flex h-52 items-end justify-between gap-3 px-2 pt-6">
              {chartBars.map((b, idx) => {
                const pct = Math.max(18, Math.round((b.count / maxBarCount) * 100))
                const isFirst = idx === 0
                return (
                  <div
                    key={b.label}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div className="flex w-full flex-1 flex-col items-center justify-end">
                      <span
                        className={`mb-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isFirst
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-foreground"
                        }`}
                      >
                        {b.count}
                      </span>
                      <div
                        style={{ height: `${pct}%` }}
                        className={`w-full max-w-[42px] rounded-full ${
                          isFirst ? "bg-striped-emerald" : "bg-striped-sage"
                        }`}
                      />
                    </div>
                    <span className="text-muted-foreground text-center text-[10px] font-semibold uppercase">
                      {b.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* AMI Schedules Table */}
          <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">
                  Jadwal & Progres AMI Unit Kerja
                </h2>
                <p className="text-muted-foreground text-xs">
                  Status pengisian LED dan jadwal pelaksanaan audit terbaru
                </p>
              </div>
              <HugeiconsIcon
                icon={Calendar01Icon}
                className="text-muted-foreground size-5"
              />
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b border-border text-xs">
                  <tr>
                    <th className="pb-3 font-medium">Unit / Prodi</th>
                    <th className="pb-3 font-medium">Siklus & Tanggal</th>
                    <th className="pb-3 font-medium">Progres LED</th>
                    <th className="pb-3 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {(d?.ami_schedules ?? []).map((s) => (
                    <tr key={s.id}>
                      <td className="py-3.5 font-semibold">{s.unit_name}</td>
                      <td className="text-muted-foreground py-3.5 text-xs">
                        {s.cycle_label} • {s.audit_date}
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="bg-muted h-2 w-24 overflow-hidden rounded-full">
                            <div
                              className="bg-primary h-full rounded-full"
                              style={{ width: `${s.led_pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold">{s.led_pct}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 text-right">
                        <span className="bg-secondary text-primary rounded-full px-3 py-1 text-[11px] font-bold">
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* AKREDITASI & SURVEI SECTION */}
        <section id="akreditasi" className="mt-8 grid gap-5 lg:grid-cols-2">
          {/* Accreditation Summary */}
          <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
            <h2 className="text-base font-bold">
              Status Akreditasi & Simulasi Skor
            </h2>
            <p className="text-muted-foreground text-xs">
              Pemantauan dokumen TS dan hasil simulasi penilaian Asesor Internal
            </p>
            <div className="mt-4 space-y-3">
              {(d?.accreditation_summary ?? []).map((a) => {
                const pct =
                  a.max_score > 0
                    ? Math.round((a.weighted_score / a.max_score) * 100)
                    : 0
                return (
                  <div
                    key={a.id}
                    className="bg-muted/40 rounded-2xl p-4 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold">{a.unit_name}</p>
                        <p className="text-muted-foreground text-xs">
                          {a.category_name} • TS {a.ts_year}
                        </p>
                      </div>
                      <span className="bg-secondary text-primary rounded-full px-3 py-1 text-xs font-bold">
                        {a.weighted_score} / {a.max_score}
                      </span>
                    </div>
                    <div className="bg-muted mt-3 h-2 overflow-hidden rounded-full">
                      <div
                        className="bg-primary h-full rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Active Surveys */}
          <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Survei Kinerja Aktif</h2>
                <p className="text-muted-foreground text-xs">
                  Wajib login NIM/NIDN untuk mengisi kuesioner kepuasan & VMTS
                </p>
              </div>
              <Link
                to={isLoggedIn ? "/surveys" : "/login"}
                className="text-primary text-xs font-bold hover:underline"
              >
                Ikut Survei →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {(d?.active_surveys ?? []).map((s) => (
                <div
                  key={s.id}
                  className="border-border flex items-center justify-between gap-3 rounded-2xl border p-4"
                >
                  <div>
                    <p className="text-sm font-bold">{s.title}</p>
                    <p className="text-muted-foreground text-xs">
                      {s.unit_name} • {s.cycle_label}
                    </p>
                  </div>
                  <span className="bg-secondary text-primary shrink-0 rounded-full px-3 py-1 text-xs font-bold">
                    {s.respondents_count} Respon
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PUBLIC DOCUMENTS REPOSITORY */}
        <section
          id="dokumen"
          className="bg-card border-border mt-8 rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">
                Dokumen Mutu & Buku SPMI Publik
              </h2>
              <p className="text-muted-foreground text-xs">
                Kebijakan SPMI, Pedoman PPEPP, Statuta, dan Dokumen Induk terbaru
              </p>
            </div>
            <Link
              to={isLoggedIn ? "/documents" : "/login"}
              className="text-primary text-xs font-bold hover:underline"
            >
              Lihat Semua di Pusat Dokumen →
            </Link>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(d?.public_documents ?? []).map((doc) => (
              <div
                key={doc.id}
                className="border-border hover:border-primary/40 flex flex-col justify-between rounded-2xl border p-4 transition-colors"
              >
                <div>
                  <span className="bg-secondary text-primary rounded-full px-2.5 py-0.5 text-[10px] font-bold">
                    {doc.doc_scope.replace("_", " ")}
                  </span>
                  <p className="mt-2 text-sm font-bold leading-snug">
                    {doc.title}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {doc.unit_name} {doc.code ? `• ${doc.code}` : ""}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-border/60 flex justify-end">
                  {doc.external_url ? (
                    <a
                      href={doc.external_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary text-xs font-semibold hover:underline"
                    >
                      Buka Dokumen ↗
                    </a>
                  ) : (
                    <Link
                      to={isLoggedIn ? "/documents" : "/login"}
                      className="text-primary text-xs font-semibold hover:underline"
                    >
                      Unduh di Portal →
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 10-ROLE ECOSYSTEM FOOTER SECTION */}
        <section className="mt-8 pb-10">
          <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">
                  Ekosistem Multi-Role Qalibra
                </h2>
                <p className="text-muted-foreground text-xs">
                  Setiap peran memiliki ruang kerja, hak akses, dan data yang tersaring otomatis
                </p>
              </div>
              <Link
                to="/login"
                className="bg-primary text-primary-foreground rounded-full px-5 py-2 text-xs font-semibold"
              >
                Coba Login Multi-Role →
              </Link>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ROLE_ECOSYSTEM.map((r) => (
                <div key={r.name} className="bg-muted/40 rounded-2xl p-3.5">
                  <p className="text-xs font-bold text-primary">{r.name}</p>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    {r.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-muted-foreground mt-6 text-center text-xs">
            © {new Date().getFullYear()} Qalibra — Sistem Informasi Penjaminan Mutu Internal & Akreditasi
          </p>
        </section>
      </div>
    </div>
  )
}
